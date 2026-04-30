import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

  // Location
  city:    { type: String, required: true, trim: true },
  state:   { type: String, required: true, trim: true },
  address: { type: String, required: true, trim: true },
  location: {
    lat: { type: Number },
    lng: { type: Number },
  },

  // Content
  description: { type: String, trim: true },
  imageUrl:    { type: String },

  // AI fields
  department: {
    type: String,
    enum: [
      'Water & Sanitation', 'Electricity & Power', 'Roads & Transport',
      'Waste Management', 'Police & Safety', 'Forestry & Parks',
      'Health & Medical', 'General Administration',
    ],
    default: 'General Administration',
  },
  aiCategory:       { type: String },
  aiSeverity:       { type: String, enum: ['Low','Medium','High','Critical'], default: 'Medium' },
  aiSummary:        { type: String },
  aiConfidence:     { type: Number },
  originalLanguage: { type: String, default: 'en' },

  // Status
  status: {
    type: String,
    enum: ['New','Assigned','In Progress','Proof Submitted','Escalated','Resolved','Closed'],
    default: 'New',
  },
  resolvedAt:  { type: Date },

  // Handler assignment
  assignedHandler: { type: mongoose.Schema.Types.ObjectId, ref: 'Handler', default: null },
  assignedAt:      { type: Date },

  // Proof of work submitted by handler
  proof: {
    photoUrl:    { type: String },
    note:        { type: String },
    submittedAt: { type: Date },
    location: {
      lat:      { type: Number },
      lng:      { type: Number },
      accuracy: { type: Number },
    },
    // AI verification result
    aiVerification: {
      verified:   { type: Boolean, default: null },
      confidence: { type: Number },
      reason:     { type: String },
      checkedAt:  { type: Date },
    },
  },

  // Unique token for handler proof submission link (no login needed)
  proofToken: { type: String, unique: true, sparse: true },

  // SLA & escalation
  slaDeadline:      { type: Date },
  isEscalated:      { type: Boolean, default: false },
  escalatedAt:      { type: Date },
  escalationReason: { type: String },

  // Duplicate detection
  isDuplicate:      { type: Boolean, default: false },
  parentComplaint:  { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', default: null },
  duplicateCount:   { type: Number, default: 0 },

  // Multilingual
  originalText: { type: String },

}, { timestamps: true });

complaintSchema.index({ 'location.lat': 1, 'location.lng': 1 });
complaintSchema.index({ department: 1, status: 1 });
complaintSchema.index({ slaDeadline: 1, isEscalated: 1 });
complaintSchema.index({ proofToken: 1 });

const Complaint = mongoose.model('Complaint', complaintSchema);
export default Complaint;