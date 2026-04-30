import crypto from 'crypto';
import Handler from '../models/Handler.js';
import Complaint from '../models/Complaint.js';
import cloudinary from '../config/cloudinary.js';
import { sendHandlerOTP, sendProofReceivedEmail } from '../services/emailService.js';
import { verifyProof } from '../services/aiService.js';

// ── Helper: generate 6-digit OTP ─────────────────────────────
const generateOTP = () => String(Math.floor(100000 + Math.random() * 900000));

// ── Helper: generate session token ───────────────────────────
const generateSessionToken = () => crypto.randomBytes(40).toString('hex');

// ── Middleware: verify handler session ────────────────────────
export const verifyHandlerSession = async (req, res, next) => {
  const sessionToken = req.headers['handler-token'];
  if (!sessionToken) return res.status(401).json({ success: false, message: 'Handler session token required.' });

  const handler = await Handler.findOne({
    sessionToken,
    sessionTokenExpiresAt: { $gt: new Date() },
    isApproved: true,
    isActive:   true,
  });
  if (!handler) return res.status(401).json({ success: false, message: 'Invalid or expired session. Please login again.' });

  req.handler = handler;
  next();
};

// ── STEP 1: Request OTP ───────────────────────────────────────
export const requestOTP = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) return res.status(400).json({ success: false, message: 'Email is required.' });

    const handler = await Handler.findOne({ email: email.toLowerCase().trim() });
    if (!handler)          return res.status(404).json({ success: false, message: 'No handler found with this email. Contact your admin.' });
    if (!handler.isApproved) return res.status(403).json({ success: false, message: 'Your account is pending admin approval.' });
    if (!handler.isActive)   return res.status(403).json({ success: false, message: 'Your account has been deactivated. Contact admin.' });

    const otp            = generateOTP();
    handler.otp          = otp;
    handler.otpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await handler.save();

    await sendHandlerOTP(handler, otp);

    res.status(200).json({ success: true, message: `OTP sent to ${email}. Valid for 10 minutes.`, handlerName: handler.name });
  } catch (err) {
    console.error('[requestOTP]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── STEP 2: Verify OTP → create session ──────────────────────
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;
    if (!email || !otp) return res.status(400).json({ success: false, message: 'Email and OTP are required.' });

    const handler = await Handler.findOne({ email: email.toLowerCase().trim() });
    if (!handler)                   return res.status(404).json({ success: false, message: 'Handler not found.' });
    if (!handler.otp || handler.otp !== otp) return res.status(400).json({ success: false, message: 'Invalid OTP. Please try again.' });
    if (handler.otpExpiresAt < new Date())   return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });

    const sessionToken            = generateSessionToken();
    handler.otp                   = undefined;
    handler.otpExpiresAt          = undefined;
    handler.sessionToken          = sessionToken;
    handler.sessionTokenExpiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await handler.save();

    res.status(200).json({
      success: true, message: 'Login successful.', sessionToken,
      handler: { _id: handler._id, name: handler.name, email: handler.email, department: handler.department, area: handler.area, city: handler.city },
    });
  } catch (err) {
    console.error('[verifyOTP]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get my complaints ─────────────────────────────────────────
export const getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ assignedHandler: req.handler._id })
      .select('aiCategory department city state address aiSeverity aiSummary status proof slaDeadline assignedAt resolvedAt createdAt proofToken imageUrl description isEscalated location')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, complaints, handler: req.handler });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Get performance stats ─────────────────────────────────────
export const getMyPerformance = async (req, res) => {
  try {
    const h = req.handler;

    const resolved = await Complaint.find({
      assignedHandler: h._id,
      status: { $in: ['Resolved', 'Closed'] },
      resolvedAt: { $exists: true },
      assignedAt: { $exists: true },
    }).select('assignedAt resolvedAt slaDeadline');

    let avgHours = null;
    if (resolved.length > 0) {
      const totalMs = resolved.reduce((sum, c) => sum + (new Date(c.resolvedAt) - new Date(c.assignedAt)), 0);
      avgHours = Math.round((totalMs / resolved.length / (1000 * 60 * 60)) * 10) / 10;
    }

    res.status(200).json({
      success: true,
      performance: {
        score:              h.performanceScore,
        totalAssigned:      h.totalAssigned,
        totalResolved:      h.totalResolved,
        resolvedOnTime:     h.resolvedOnTime,
        totalEscalated:     h.totalEscalated,
        proofRejected:      h.proofRejected,
        activeComplaints:   h.activeComplaints,
        avgResolutionHours: avgHours,
        completionRate: h.totalAssigned > 0 ? Math.round((h.totalResolved / h.totalAssigned) * 100) : 0,
        onTimeRate:     h.totalResolved  > 0 ? Math.round((h.resolvedOnTime / h.totalResolved) * 100) : 0,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Submit proof + AI verification ───────────────────────────
export const submitProofAuthenticated = async (req, res) => {
  try {
    const { complaintId }                    = req.params;
    const { note, proofImage, proofLocation } = req.body;

    const complaint = await Complaint.findOne({ _id: complaintId, assignedHandler: req.handler._id });
    if (!complaint)                    return res.status(404).json({ success: false, message: 'Complaint not found or not assigned to you.' });
    if (['Resolved','Closed'].includes(complaint.status)) return res.status(400).json({ success: false, message: 'Already resolved.' });
    if (complaint.proof?.submittedAt)  return res.status(400).json({ success: false, message: 'Proof already submitted.' });
    if (!note?.trim())                 return res.status(400).json({ success: false, message: 'Please provide a work description.' });

    // 1. Upload proof image to Cloudinary
    let proofPhotoUrl;
    if (proofImage) {
      try {
        const upload = await cloudinary.uploader.upload(proofImage, {
          folder: 'smart-city-proof',
          transformation: [{ width: 1200, height: 900, crop: 'limit' }, { quality: 'auto:good' }],
        });
        proofPhotoUrl = upload.secure_url;
      } catch (uploadErr) {
        console.error('[Proof] Image upload failed:', uploadErr.message);
      }
    }

    // 2. Save proof
    complaint.proof = {
      photoUrl:    proofPhotoUrl || null,
      note,
      submittedAt: new Date(),
      ...(proofLocation && { location: proofLocation }),
    };
    complaint.status = 'Proof Submitted';
    await complaint.save();

    // 3. Respond immediately to handler — don't make them wait for AI
    res.status(200).json({
      success: true,
      message: 'Proof submitted. AI is verifying your work...',
    });

    // 4. AI verification runs in background
    setImmediate(async () => {
      try {
        console.log('[AI Verify] Starting verification for complaint:', complaint._id);

        const verificationResult = await verifyProof(complaint, {
          photoUrl:  proofPhotoUrl,
          note,
          location:  proofLocation,
        });

        console.log('[AI Verify] Result:', verificationResult);

        if (verificationResult.action === 'resolve') {
          // ✅ Verified — auto-resolve
          complaint.status     = 'Resolved';
          complaint.resolvedAt = new Date();
          complaint.proof.aiVerification = {
            verified:   true,
            confidence: verificationResult.confidence,
            reason:     verificationResult.reason,
            checkedAt:  new Date(),
          };
          await complaint.save();

          // Update handler stats
          const handlerDoc = await Handler.findById(req.handler._id);
          if (handlerDoc) {
            const newActive = Math.max(0, (handlerDoc.activeComplaints || 0) - 1);
            const onTime    = complaint.slaDeadline && new Date() <= new Date(complaint.slaDeadline);
            await Handler.findByIdAndUpdate(handlerDoc._id, {
              $set: { activeComplaints: newActive },
              $inc: { totalResolved: 1, ...(onTime ? { resolvedOnTime: 1 } : {}) },
            });
          }
          console.log(`[AI Verify] ✅ Auto-resolved complaint ${complaint._id}`);

        } else if (verificationResult.action === 'reassign') {
          // ❌ Rejected — re-assign to same handler, reduce performance
          complaint.status = 'Assigned';
          complaint.proof  = {
            ...complaint.proof,
            aiVerification: {
              verified:   false,
              confidence: verificationResult.confidence,
              reason:     verificationResult.reason,
              checkedAt:  new Date(),
            },
          };
          // Reset proof so handler can submit again
          complaint.proof.submittedAt = undefined;
          complaint.proof.photoUrl    = undefined;
          complaint.proof.note        = undefined;
          complaint.proof.location    = undefined;
          await complaint.save();

          // Increment proofRejected for performance score penalty
          await Handler.findByIdAndUpdate(req.handler._id, {
            $inc: { proofRejected: 1 },
          });
          console.log(`[AI Verify] ❌ Proof rejected for complaint ${complaint._id} — re-assigned to same handler`);

        } else {
          // manual — keep as Proof Submitted, notify admin
          complaint.proof.aiVerification = {
            verified:   null,
            confidence: 0,
            reason:     verificationResult.reason,
            checkedAt:  new Date(),
          };
          await complaint.save();
          await sendProofReceivedEmail(complaint, req.handler);
          console.log(`[AI Verify] ⚠️ Manual review needed for complaint ${complaint._id}`);
        }

      } catch (bgErr) {
        console.error('[AI Verify] Background verification error:', bgErr.message);
        // Notify admin on error
        try { await sendProofReceivedEmail(complaint, req.handler); } catch {}
      }
    });

  } catch (err) {
    console.error('[submitProofAuthenticated]', err.message);
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Logout ────────────────────────────────────────────────────
export const logoutHandler = async (req, res) => {
  try {
    req.handler.sessionToken          = undefined;
    req.handler.sessionTokenExpiresAt = undefined;
    await req.handler.save();
    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Add handler ────────────────────────────────────────
export const addHandler = async (req, res) => {
  try {
    const { name, email, phone, department, area, city } = req.body;
    if (!name || !email || !department) return res.status(400).json({ success: false, message: 'Name, email and department are required.' });
    const existing = await Handler.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Handler with this email already exists.' });
    const handler = await Handler.create({ name, email, phone, department, area, city, isApproved: true, registeredSelf: false });
    res.status(201).json({ success: true, message: 'Handler added successfully.', handler });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Handler self-registration ─────────────────────────────────
export const registerHandler = async (req, res) => {
  try {
    const { name, email, phone, department, area, city } = req.body;
    if (!name || !email || !department) return res.status(400).json({ success: false, message: 'Name, email and department are required.' });
    const existing = await Handler.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Already registered. Await admin approval.' });
    const handler = await Handler.create({ name, email, phone, department, area, city, isApproved: false, registeredSelf: true });
    res.status(201).json({ success: true, message: 'Registration submitted. Await admin approval.', handler });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Get all handlers ───────────────────────────────────
export const getAllHandlers = async (req, res) => {
  try {
    const { department, approved } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (approved !== undefined) filter.isApproved = approved === 'true';
    const handlers = await Handler.find(filter).sort({ activeComplaints: 1, createdAt: -1 });
    res.status(200).json({ success: true, handlers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Update handler ─────────────────────────────────────
export const updateHandler = async (req, res) => {
  try {
    const { isApproved, isActive, name, phone, area, city } = req.body;
    const handler = await Handler.findByIdAndUpdate(
      req.params.id,
      {
        ...(isApproved !== undefined && { isApproved }),
        ...(isActive   !== undefined && { isActive }),
        ...(name  && { name }),
        ...(phone && { phone }),
        ...(area  && { area }),
        ...(city  && { city }),
      },
      { new: true }
    );
    if (!handler) return res.status(404).json({ success: false, message: 'Handler not found.' });
    res.status(200).json({ success: true, handler });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Admin: Delete handler ─────────────────────────────────────
export const deleteHandler = async (req, res) => {
  try {
    await Handler.findByIdAndDelete(req.params.id);
    res.status(200).json({ success: true, message: 'Handler removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Public: Get complaint by proof token ──────────────────────
export const getComplaintByToken = async (req, res) => {
  try {
    const { token } = req.params;
    const complaint = await Complaint.findOne({ proofToken: token })
      .select('aiCategory department city address aiSeverity status proof assignedHandler aiSummary')
      .populate('assignedHandler', 'name email department');
    if (!complaint) return res.status(404).json({ success: false, message: 'Invalid link.' });
    res.status(200).json({ success: true, complaint });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// ── Public: Submit proof via token (legacy) ───────────────────
export const submitProof = async (req, res) => {
  try {
    const { token } = req.params;
    const { note, proofImage, proofLocation } = req.body;
    const complaint = await Complaint.findOne({ proofToken: token }).populate('assignedHandler');
    if (!complaint)                   return res.status(404).json({ success: false, message: 'Invalid or expired proof link.' });
    if (['Resolved','Closed'].includes(complaint.status)) return res.status(400).json({ success: false, message: 'Already resolved.' });
    if (complaint.proof?.submittedAt) return res.status(400).json({ success: false, message: 'Proof already submitted.' });

    let proofPhotoUrl;
    if (proofImage) {
      try {
        const upload = await cloudinary.uploader.upload(proofImage, {
          folder: 'smart-city-proof',
          transformation: [{ width: 1200, height: 900, crop: 'limit' }, { quality: 'auto:good' }],
        });
        proofPhotoUrl = upload.secure_url;
      } catch (e) { console.error('[Proof] Upload failed:', e.message); }
    }

    complaint.proof  = { photoUrl: proofPhotoUrl || null, note: note || '', submittedAt: new Date(), ...(proofLocation && { location: proofLocation }) };
    complaint.status = 'Proof Submitted';
    await complaint.save();

    if (complaint.assignedHandler) await sendProofReceivedEmail(complaint, complaint.assignedHandler);
    res.status(200).json({ success: true, message: 'Proof submitted successfully.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};