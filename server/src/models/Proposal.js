const mongoose = require('mongoose');

const proposalSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    description: {
      type: String,
      required: [true, 'Proposal description is required'],
      trim: true,
      minlength: 100,
      maxlength: 2000,
    },
    bidAmount: {
      type: Number,
      required: [true, 'Bid amount is required'],
      min: 0,
    },
    estimatedDays: {
      type: Number,
      required: [true, 'Estimated completion days is required'],
      min: 1,
    },
    status: {
      type: String,
      enum: ['pending', 'negotiating', 'accepted', 'rejected', 'withdrawn'],
      default: 'pending',
    },
    negotiationHistory: [
      {
        fromRole: { type: String, enum: ['client', 'freelancer'], required: true },
        amount: { type: Number, required: true },
        message: { type: String, trim: true, maxlength: 500 },
        date: { type: Date, default: Date.now },
      },
    ],
    submittedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// One proposal per freelancer per gig
proposalSchema.index({ gigId: 1, freelancerId: 1 }, { unique: true });
proposalSchema.index({ gigId: 1 });
proposalSchema.index({ freelancerId: 1 });
proposalSchema.index({ status: 1 });

const Proposal = mongoose.model('Proposal', proposalSchema);

module.exports = Proposal;
