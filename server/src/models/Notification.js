const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    type: {
      type: String,
      enum: [
        'gig_match',
        'proposal_submitted',
        'proposal_accepted',
        'proposal_rejected',
        'payment_received',
        'milestone_approved',
        'review_added',
        'message_received',
        'gig_status_changed',
        'deadline_reminder',
        'dispute_opened',
        'dispute_resolved',
      ],
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
    },
    referenceType: {
      type: String,
      enum: ['Gig', 'Proposal', 'Payment', 'Review', 'Message', 'Dispute', 'Milestone'],
    },
    isRead: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
