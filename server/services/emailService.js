import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
dotenv.config();

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 587,
  family: 4,
  secure: false,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  }
});

// ── Shared HTML helpers ───────────────────────────────────────
const header = (title, subtitle, accent = '#06b6d4') => `
<div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#0a0f1e;color:#fff;border-radius:12px;overflow:hidden;">
<div style="background:linear-gradient(135deg,${accent},#3b82f6);padding:24px 32px;">
  <h1 style="margin:0;font-size:20px;">🏙️ Smart City Grievance System</h1>
  <p style="margin:6px 0 0;opacity:0.85;font-size:13px;">${title}</p>
</div>
<div style="padding:28px 32px;">
  <p style="color:rgba(255,255,255,0.5);font-size:13px;margin-bottom:20px;">${subtitle}</p>`;

const footer = () => `
  <div style="margin-top:28px;padding-top:16px;border-top:1px solid rgba(255,255,255,0.08);font-size:11px;color:rgba(255,255,255,0.25);">
    This is an automated message from Smart City SCMSC. Do not reply.
  </div>
</div></div>`;

const infoRow = (label, value) => `
<tr style="border-bottom:1px solid rgba(255,255,255,0.06);">
  <td style="padding:9px 0;color:rgba(255,255,255,0.45);font-size:13px;width:38%;">${label}</td>
  <td style="padding:9px 0;color:#fff;font-size:13px;">${value}</td>
</tr>`;

// ── 1. OTP Email for handler portal login ─────────────────────
export const sendHandlerOTP = async (handler, otp) => {
  if (!process.env.EMAIL_USER) {
    console.warn('[Email] EMAIL_USER not set — skipping OTP email.');
    return;
  }

  const html = `
    ${header('Handler Portal — Login OTP', `Hello ${handler.name}, use the OTP below to access your handler dashboard.`, '#8b5cf6')}
    <div style="text-align:center;margin:28px 0;">
      <div style="display:inline-block;background:rgba(139,92,246,0.15);border:2px solid rgba(139,92,246,0.4);border-radius:16px;padding:20px 40px;">
        <p style="margin:0 0 8px;color:rgba(255,255,255,0.5);font-size:13px;letter-spacing:2px;">YOUR ONE-TIME PASSWORD</p>
        <p style="margin:0;font-size:40px;font-weight:900;letter-spacing:12px;color:#a78bfa;">${otp}</p>
      </div>
      <p style="color:rgba(255,255,255,0.3);font-size:12px;margin-top:12px;">⏱️ Valid for <strong style="color:rgba(255,255,255,0.5);">10 minutes</strong> only</p>
    </div>
    <div style="background:rgba(255,255,255,0.04);border-radius:10px;padding:14px;margin-top:8px;">
      <p style="margin:0;color:rgba(255,255,255,0.4);font-size:12px;">
        🔒 Never share this OTP with anyone. Smart City officials will never ask for your OTP.<br/>
        If you did not request this, please ignore this email.
      </p>
    </div>
    ${footer()}`;

  await transporter.sendMail({
    from: `"Smart City System" <${process.env.EMAIL_USER}>`,
    to: handler.email,
    subject: `${otp} — Your Handler Portal OTP (valid 10 mins)`,
    html,
  });
  console.log(`[Email] ✅ OTP sent to handler: ${handler.email}`);
};

// ── 2. Handler Assignment Email ───────────────────────────────
export const sendHandlerAssignmentEmail = async (handler, complaint, proofLink) => {
  if (!process.env.EMAIL_USER) return;

  const sevColors = { Critical:'#ef4444', High:'#f97316', Medium:'#eab308', Low:'#22c55e' };
  const sc = sevColors[complaint.aiSeverity] || '#eab308';

  const html = `
    ${header('New Task Assignment', `Hello ${handler.name}, a civic complaint has been assigned to you.`, '#06b6d4')}
    <div style="background:rgba(6,182,212,0.08);border:1px solid rgba(6,182,212,0.25);border-radius:8px;padding:14px;margin-bottom:20px;">
      <p style="margin:0;color:#67e8f9;font-weight:bold;font-size:14px;">📋 You have a new complaint to resolve</p>
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${infoRow('Issue', complaint.aiCategory || 'Civic Issue')}
      ${infoRow('Department', complaint.department)}
      ${infoRow('Location', `${complaint.address}, ${complaint.city}, ${complaint.state}`)}
      ${infoRow('Severity', `<span style="color:${sc};font-weight:bold;">${complaint.aiSeverity}</span>`)}
      ${infoRow('SLA Deadline', complaint.slaDeadline ? new Date(complaint.slaDeadline).toLocaleString() : 'N/A')}
      ${infoRow('AI Summary', `<em style="color:rgba(255,255,255,0.6);">"${complaint.aiSummary || 'No summary'}"</em>`)}
    </table>
    ${complaint.imageUrl ? `<div style="margin-top:16px;"><p style="color:rgba(255,255,255,0.4);font-size:12px;margin-bottom:8px;">Photo Evidence:</p><img src="${complaint.imageUrl}" style="width:100%;border-radius:8px;" /></div>` : ''}
    <div style="margin-top:24px;text-align:center;">
      <a href="${proofLink}" style="display:inline-block;background:linear-gradient(135deg,#06b6d4,#3b82f6);color:#fff;text-decoration:none;padding:14px 32px;border-radius:50px;font-weight:bold;font-size:15px;">
        ✅ Go to Handler Dashboard
      </a>
      <p style="color:rgba(255,255,255,0.3);font-size:11px;margin-top:10px;">Login with your email OTP to submit proof after resolving the issue.</p>
    </div>
    ${footer()}`;

  await transporter.sendMail({
    from: `"Smart City System" <${process.env.EMAIL_USER}>`,
    to: handler.email,
    subject: `[TASK] ${complaint.aiSeverity} — ${complaint.aiCategory || 'Civic Issue'} in ${complaint.city}`,
    html,
  });
  console.log(`[Email] ✅ Assignment email sent to: ${handler.email}`);
};

// ── 3. Escalation Email to Commissioner ──────────────────────
export const sendEscalationEmail = async (complaint) => {
  if (!process.env.EMAIL_USER || !process.env.COMMISSIONER_EMAIL) return;

  const html = `
    ${header('SLA Breach — Escalation Alert', 'A complaint has breached its SLA deadline and requires immediate action.', '#ef4444')}
    <div style="background:rgba(239,68,68,0.1);border:1px solid rgba(239,68,68,0.3);border-radius:8px;padding:14px;margin-bottom:20px;">
      <p style="margin:0;color:#f87171;font-weight:bold;">⚠️ SLA BREACHED — Immediate action required</p>
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${infoRow('Complaint ID', complaint._id.toString())}
      ${infoRow('Category', complaint.aiCategory || 'General Issue')}
      ${infoRow('Department', complaint.department)}
      ${infoRow('Location', `${complaint.address}, ${complaint.city}`)}
      ${infoRow('Severity', `<span style="color:#f87171;font-weight:bold;">${complaint.aiSeverity}</span>`)}
      ${infoRow('SLA Deadline', new Date(complaint.slaDeadline).toLocaleString())}
      ${infoRow('AI Summary', `<em>"${complaint.aiSummary || 'N/A'}"</em>`)}
    </table>
    ${footer()}`;

  await transporter.sendMail({
    from: `"Smart City System" <${process.env.EMAIL_USER}>`,
    to: process.env.COMMISSIONER_EMAIL,
    subject: `🚨 SLA BREACH — ${complaint.aiSeverity} Complaint Escalated`,
    html,
  });
  console.log(`[Email] ✅ Escalation email sent to commissioner`);
};

// ── 4. Proof Received — notify admin ─────────────────────────
export const sendProofReceivedEmail = async (complaint, handler) => {
  if (!process.env.EMAIL_USER || !process.env.COMMISSIONER_EMAIL) return;

  const adminLink = `${process.env.CLIENT_URL || 'http://localhost:5173'}/admin`;

  const html = `
    ${header('Proof of Work Submitted', `Handler ${handler.name} has submitted proof for a complaint.`, '#22c55e')}
    <div style="background:rgba(34,197,94,0.08);border:1px solid rgba(34,197,94,0.25);border-radius:8px;padding:14px;margin-bottom:20px;">
      <p style="margin:0;color:#86efac;font-weight:bold;">✅ Proof received — please review and update status</p>
    </div>
    <table style="width:100%;border-collapse:collapse;">
      ${infoRow('Handler', `${handler.name} (${handler.email})`)}
      ${infoRow('Issue', complaint.aiCategory || 'Civic Issue')}
      ${infoRow('Department', complaint.department)}
      ${infoRow('Location', `${complaint.address}, ${complaint.city}`)}
      ${infoRow('Note', `<em>"${complaint.proof?.note || 'No note'}"</em>`)}
    </table>
    ${complaint.proof?.photoUrl ? `<div style="margin-top:16px;"><p style="color:rgba(255,255,255,0.4);font-size:12px;margin-bottom:8px;">Proof Photo:</p><img src="${complaint.proof.photoUrl}" style="width:100%;border-radius:8px;" /></div>` : ''}
    <div style="margin-top:24px;text-align:center;">
      <a href="${adminLink}" style="display:inline-block;background:linear-gradient(135deg,#22c55e,#16a34a);color:#fff;text-decoration:none;padding:14px 32px;border-radius:50px;font-weight:bold;font-size:15px;">
        🔍 Review & Update Status
      </a>
    </div>
    ${footer()}`;

  await transporter.sendMail({
    from: `"Smart City System" <${process.env.EMAIL_USER}>`,
    to: process.env.COMMISSIONER_EMAIL,
    subject: `✅ Proof Submitted — ${complaint.aiCategory || 'Civic Issue'} in ${complaint.city}`,
    html,
  });
  console.log(`[Email] ✅ Proof notification sent to admin`);
};