import crypto from 'crypto';
import Complaint from '../models/Complaint.js';
import Handler from '../models/Handler.js';
import cloudinary from '../config/cloudinary.js';
import { analyzeComplaint, calculateSLADeadline, autoAssignHandler } from '../services/aiService.js';
import { sendHandlerAssignmentEmail } from '../services/emailService.js';

const DUPLICATE_RADIUS       = 0.005;
const DUPLICATE_TIME_WINDOW  = 24; // hours

// ── Compress image helper ─────────────────────────────────────
const uploadImage = async (base64Image, folder = 'smart-city-complaints') => {
  const base64Data = base64Image.includes(',') ? base64Image : `data:image/jpeg;base64,${base64Image}`;
  const upload = await cloudinary.uploader.upload(base64Data, {
    folder,
    resource_type: 'image',
    transformation: [{ width: 1200, height: 900, crop: 'limit' }, { quality: 'auto:good' }, { fetch_format: 'auto' }],
    timeout: 60000,
  });
  return upload.secure_url;
};

// ── POST /api/complaint/create ────────────────────────────────
export const createComplaint = async (req, res) => {
  try {
    const { city, state, address, description, image, location } = req.body;
    if (!city || !state || !address) {
      return res.status(400).json({ success: false, message: 'City, state, and address are required.' });
    }

    // 1. Upload image
    let imageUrl;
    if (image) {
      try { imageUrl = await uploadImage(image); }
      catch (err) { return res.status(400).json({ success: false, message: `Image upload failed: ${err.message}` }); }
    }

    // 2. AI analysis
    const complaintText = description || address;
    const aiResult = await analyzeComplaint(complaintText, imageUrl);
    const slaDeadline = calculateSLADeadline(aiResult.aiSeverity);

    // 3. Duplicate detection
    let isDuplicate = false, parentComplaint = null;
    if (location?.lat && location?.lng) {
      const timeWindow = new Date();
      timeWindow.setHours(timeWindow.getHours() - DUPLICATE_TIME_WINDOW);
      const nearby = await Complaint.findOne({
        department: aiResult.department, isDuplicate: false,
        createdAt: { $gte: timeWindow },
        'location.lat': { $gte: location.lat - DUPLICATE_RADIUS, $lte: location.lat + DUPLICATE_RADIUS },
        'location.lng': { $gte: location.lng - DUPLICATE_RADIUS, $lte: location.lng + DUPLICATE_RADIUS },
      });
      if (nearby) {
        isDuplicate = true; parentComplaint = nearby._id;
        await Complaint.findByIdAndUpdate(nearby._id, { $inc: { duplicateCount: 1 } });
      }
    }

    // 4. Generate unique proof token for handler
    const proofToken = crypto.randomBytes(32).toString('hex');

    // 5. Save complaint
    const newComplaint = await Complaint.create({
      user: req.user._id, city, state, address, description, imageUrl,
      location: location || {},
      department: aiResult.department, aiCategory: aiResult.aiCategory,
      aiSeverity: aiResult.aiSeverity, aiSummary: aiResult.aiSummary,
      aiConfidence: aiResult.aiConfidence, originalLanguage: aiResult.originalLanguage,
      slaDeadline, isDuplicate, parentComplaint, proofToken,
    });

    // 6. AI auto-assign handler (background — don't block response)
    (async () => {
      try {
        const handler = await autoAssignHandler(aiResult.department, city);
        if (handler) {
          newComplaint.assignedHandler = handler._id;
          newComplaint.assignedAt      = new Date();
          newComplaint.status          = 'Assigned';
          await newComplaint.save();

          await Handler.findByIdAndUpdate(handler._id, { $inc: { activeComplaints: 1, totalAssigned: 1 } });

          // Link goes to handler login page (OTP auth), not direct proof token
          const handlerPortalLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/handler-login`;
          await sendHandlerAssignmentEmail(handler, newComplaint, handlerPortalLink);
          console.log(`[Assign] Complaint assigned to ${handler.name}`);
        }
      } catch (err) {
        console.error('[Assign] Background assignment failed:', err.message);
      }
    })();

    res.status(201).json({
      success: true,
      message: isDuplicate
        ? 'Complaint submitted. A similar issue is already being tracked in your area.'
        : 'Complaint submitted and being routed to the right department.',
      complaint: newComplaint,
      ai: { department: aiResult.department, severity: aiResult.aiSeverity, summary: aiResult.aiSummary, slaDeadline },
    });
  } catch (error) {
    console.error('[createComplaint]', error.message);
    res.status(500).json({ success: false, message: error.message || 'Server error.' });
  }
};

// ── GET /api/complaint/all ────────────────────────────────────
export const getAllComplaints = async (req, res) => {
  try {
    const { department, status, severity, city, page = 1, limit = 15 } = req.query;
    const filter = {};
    if (department) filter.department = department;
    if (status)     filter.status = status;
    if (severity)   filter.aiSeverity = severity;
    if (city)       filter.city = new RegExp(city, 'i');

    const [complaints, total] = await Promise.all([
      Complaint.find(filter)
        .populate('user', 'fullName email')
        .populate('assignedHandler', 'name email phone department')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Complaint.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true, complaints,
      pagination: { total, page: Number(page), limit: Number(limit), pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
};

// ── GET /api/complaint/mine ───────────────────────────────────
export const getMyComplaints = async (req, res) => {
  try {
    const complaints = await Complaint.find({ user: req.user._id })
      .populate('assignedHandler', 'name department')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, complaints });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch complaints.' });
  }
};

// ── GET /api/complaint/:id — Single complaint (fresh data) ──
export const getComplaintById = async (req, res) => {
  try {
    const complaint = await Complaint.findById(req.params.id)
      .populate('user', 'fullName email')
      .populate('assignedHandler', 'name email phone department');
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found.' });
    res.status(200).json({ success: true, complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch complaint.' });
  }
};

// ── PUT /api/complaint/:id/status — Admin only ────────────────
export const updateComplaintStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ['New','Assigned','In Progress','Proof Submitted','Escalated','Resolved','Closed'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const complaint = await Complaint.findById(req.params.id).populate('assignedHandler');
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found.' });

    const prevStatus = complaint.status;
    complaint.status = status;

    if (status === 'Resolved' && prevStatus !== 'Resolved') {
      complaint.resolvedAt = new Date();
      if (complaint.assignedHandler) {
        const handlerDoc = await Handler.findById(complaint.assignedHandler._id);
        if (handlerDoc) {
          const newActive = Math.max(0, (handlerDoc.activeComplaints || 0) - 1);
          const onTime = complaint.slaDeadline && new Date() <= new Date(complaint.slaDeadline);
          await Handler.findByIdAndUpdate(handlerDoc._id, {
            $set: { activeComplaints: newActive },
            $inc: { totalResolved: 1, ...(onTime ? { resolvedOnTime: 1 } : {}) },
          });
        }
      }
    }
    await complaint.save();

    res.status(200).json({ success: true, message: 'Status updated.', complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to update status.' });
  }
};

// ── PUT /api/complaint/:id/assign — Admin manual assign ───────
export const manualAssignHandler = async (req, res) => {
  try {
    const { handlerId } = req.body;
    const handler = await Handler.findById(handlerId);
    if (!handler) return res.status(404).json({ success: false, message: 'Handler not found.' });

    const complaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      { assignedHandler: handlerId, assignedAt: new Date(), status: 'Assigned' },
      { new: true }
    ).populate('assignedHandler');

    await Handler.findByIdAndUpdate(handlerId, { $inc: { activeComplaints: 1, totalAssigned: 1 } });

    // Send email to handler
    const handlerPortalLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/handler-login`;
    await sendHandlerAssignmentEmail(handler, complaint, handlerPortalLink);

    res.status(200).json({ success: true, complaint });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ── GET /api/complaint/heatmap ────────────────────────────────
export const getHeatmapData = async (req, res) => {
  try {
    const { department, city } = req.query;
    const filter = { 'location.lat': { $exists: true }, isDuplicate: false };
    if (department) filter.department = department;
    if (city)       filter.city = new RegExp(city, 'i');
    const data = await Complaint.find(filter)
      .select('location department aiSeverity status city createdAt duplicateCount');
    res.status(200).json({ success: true, heatmap: data });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch heatmap.' });
  }
};

// ── GET /api/complaint/stats ──────────────────────────────────
export const getDashboardStats = async (req, res) => {
  try {
    const [total, byStatus, byDepartment, bySeverity, escalated] = await Promise.all([
      Complaint.countDocuments(),
      Complaint.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$department', count: { $sum: 1 } } }]),
      Complaint.aggregate([{ $group: { _id: '$aiSeverity', count: { $sum: 1 } } }]),
      Complaint.countDocuments({ isEscalated: true }),
    ]);
    res.status(200).json({ success: true, stats: { total, byStatus, byDepartment, bySeverity, escalated } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch stats.' });
  }
};