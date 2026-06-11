const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
  text: { type: String, trim: true },
  fileUrl: { type: String },
  addedAt: { type: Date, default: Date.now },
});

const milestoneProgressSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    milestoneId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    completionPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    logs: [progressLogSchema],
    status: {
      type: String,
      enum: ['Pending', 'In Progress', 'Submitted', 'Approved', 'Rejected'],
      default: 'Pending',
    },
    submittedAt: {
      type: Date,
    },
    approvedAt: {
      type: Date,
    },
    rejectedReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

milestoneProgressSchema.index({ gigId: 1 });
milestoneProgressSchema.index({ milestoneId: 1 });

const MilestoneProgress = mongoose.model(
  'MilestoneProgress',
  milestoneProgressSchema
);

module.exports = MilestoneProgress;
