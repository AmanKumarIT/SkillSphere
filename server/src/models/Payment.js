const mongoose = require('mongoose');

const milestonePaymentSchema = new mongoose.Schema({
  milestoneId: { type: mongoose.Schema.Types.ObjectId },
  amount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'released', 'refunded'],
    default: 'pending',
  },
  paidAt: { type: Date },
});

const paymentSchema = new mongoose.Schema(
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
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    escrowStatus: {
      type: String,
      enum: ['pending', 'funded', 'partially_released', 'fully_released', 'refunded', 'frozen'],
      default: 'pending',
    },
    milestonePayments: [milestonePaymentSchema],
    refundAmount: {
      type: Number,
      default: 0,
    },
    razorpayOrderId: {
      type: String,
    },
    razorpayPaymentId: {
      type: String,
    },
    razorpaySignature: {
      type: String,
    },
    transactionId: {
      type: String,
    },
    gateway: {
      type: String,
      default: 'razorpay',
    },
  },
  {
    timestamps: true,
  }
);

paymentSchema.index({ gigId: 1 });
paymentSchema.index({ clientId: 1 });
paymentSchema.index({ freelancerId: 1 });
paymentSchema.index({ escrowStatus: 1 });

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;
