const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    lastMessage: {
      type: String,
      trim: true,
    },
    lastMessageAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// One conversation per gig per client-freelancer pair
conversationSchema.index(
  { gigId: 1, clientId: 1, freelancerId: 1 },
  { unique: true }
);
conversationSchema.index({ clientId: 1 });
conversationSchema.index({ freelancerId: 1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;
