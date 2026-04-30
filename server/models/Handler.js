import mongoose from 'mongoose';

const handlerSchema = new mongoose.Schema({
  name:       { type: String, required: true, trim: true },
  email:      { type: String, required: true, unique: true, trim: true, lowercase: true },
  phone:      { type: String, trim: true },
  department: {
    type: String, required: true,
    enum: [
      'Water & Sanitation', 'Electricity & Power', 'Roads & Transport',
      'Waste Management', 'Police & Safety', 'Forestry & Parks',
      'Health & Medical', 'General Administration',
    ],
  },
  area:     { type: String, trim: true },
  city:     { type: String, trim: true },
  isActive: { type: Boolean, default: true },

  // Workload tracking
  activeComplaints: { type: Number, default: 0, min: 0 },
  totalAssigned:    { type: Number, default: 0 },
  totalResolved:    { type: Number, default: 0 },
  resolvedOnTime:   { type: Number, default: 0 },
  totalEscalated:   { type: Number, default: 0 },
  proofRejected:    { type: Number, default: 0 }, // ← NEW: AI rejected their proof

  // Approval
  isApproved:     { type: Boolean, default: false },
  registeredSelf: { type: Boolean, default: false },

  // OTP
  otp:          { type: String },
  otpExpiresAt: { type: Date },

  // Session
  sessionToken:          { type: String },
  sessionTokenExpiresAt: { type: Date },

}, { timestamps: true });

// ── Performance Score 0–100 ───────────────────────────────────
// base    = (totalResolved / totalAssigned) * 55  → completion rate (max 55)
// bonus   = (resolvedOnTime / totalResolved) * 30  → on-time rate   (max 30)
// penalty1= (totalEscalated / totalAssigned) * 15  → escalation     (max -15)
// penalty2= (proofRejected  / totalAssigned) * 20  → rejected proof (max -20)
handlerSchema.virtual('performanceScore').get(function () {
  if (!this.totalAssigned) return null;

  const completionRate  = this.totalResolved  / this.totalAssigned;
  const onTimeRate      = this.totalResolved  > 0 ? this.resolvedOnTime / this.totalResolved : 0;
  const escalationRate  = this.totalEscalated / this.totalAssigned;
  const rejectionRate   = this.proofRejected  / this.totalAssigned;

  const score = (completionRate * 55) + (onTimeRate * 30) - (escalationRate * 15) - (rejectionRate * 20);
  return Math.min(100, Math.max(0, Math.round(score)));
});

handlerSchema.set('toJSON', { virtuals: true });

const Handler = mongoose.model('Handler', handlerSchema);
export default Handler;