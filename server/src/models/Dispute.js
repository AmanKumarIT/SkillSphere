const mongoose = require('mongoose');

const disputeSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      enum: ['Non-delivery', 'Poor quality', 'Payment issue', 'Other'],
      required: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    clientEvidence: [
      {
        type: String, // Cloudinary URLs
      },
    ],
    freelancerEvidence: [
      {
        type: String, // Cloudinary URLs
      },
    ],
    status: {
      type: String,
      enum: ['open', 'under_review', 'resolved'],
      default: 'open',
    },
    resolution: {
      decision: {
        type: String,
        enum: ['release_to_freelancer', 'refund_to_client', 'split'],
      },
      splitPercent: {
        type: Number,
        min: 0,
        max: 100,
      },
      notes: {
        type: String,
        trim: true,
      },
    },
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    resolvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

disputeSchema.index({ gigId: 1 });
disputeSchema.index({ status: 1 });
disputeSchema.index({ raisedBy: 1 });

const Dispute = mongoose.model('Dispute', disputeSchema);

module.exports = Dispute;
