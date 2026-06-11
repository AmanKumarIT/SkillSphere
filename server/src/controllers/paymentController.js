const crypto = require('crypto');
const razorpay = require('../config/razorpay');
const Payment = require('../models/Payment');
const Gig = require('../models/Gig');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { createNotification } = require('../services/notificationService');

/**
 * POST /api/payments/create-order
 */
const createOrder = async (req, res, next) => {
  try {
    const { gigId } = req.body;
    const gig = await Gig.findById(gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');
    if (gig.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the gig owner can create payment orders.');
    }

    const existingPayment = await Payment.findOne({ gigId, escrowStatus: { $ne: 'refunded' } });
    if (existingPayment && existingPayment.escrowStatus !== 'pending') {
      throw new ApiError(400, 'Payment already exists for this gig.');
    }

    const amount = gig.budgetMax * 100; // Razorpay expects amount in paise

    const order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `gig_${gig._id}`,
      notes: { gigId: gig._id.toString(), clientId: req.user.id },
    });

    // Create or update payment record
    let payment;
    if (existingPayment) {
      existingPayment.razorpayOrderId = order.id;
      existingPayment.totalAmount = gig.budgetMax;
      payment = await existingPayment.save();
    } else {
      payment = await Payment.create({
        gigId: gig._id,
        clientId: req.user.id,
        freelancerId: gig.assignedFreelancer,
        totalAmount: gig.budgetMax,
        razorpayOrderId: order.id,
        milestonePayments: gig.milestones.map((m) => ({
          milestoneId: m._id,
          amount: m.amount,
          status: 'pending',
        })),
      });
    }

    sendResponse(res, 200, true, 'Order created.', {
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      paymentId: payment._id,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/verify
 */
const verifyPayment = async (req, res, next) => {
  try {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = req.body;

    // Verify HMAC-SHA256 signature
    const body = razorpayOrderId + '|' + razorpayPaymentId;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== razorpaySignature) {
      throw new ApiError(400, 'Payment verification failed. Invalid signature.');
    }

    const payment = await Payment.findOne({ razorpayOrderId });
    if (!payment) throw new ApiError(404, 'Payment record not found.');

    payment.razorpayPaymentId = razorpayPaymentId;
    payment.razorpaySignature = razorpaySignature;
    payment.escrowStatus = 'funded';
    payment.transactionId = razorpayPaymentId;
    await payment.save();

    // Notify freelancer
    const io = req.app.get('io');
    const gig = await Gig.findById(payment.gigId);
    if (payment.freelancerId) {
      createNotification(io, {
        userId: payment.freelancerId,
        type: 'payment_received',
        message: `Escrow funded for gig "${gig?.title}". Amount: ₹${payment.totalAmount}`,
        referenceId: payment._id,
        referenceType: 'Payment',
        sendEmailNotification: true,
        emailData: { gigTitle: gig?.title, amount: payment.totalAmount },
      });
    }

    sendResponse(res, 200, true, 'Payment verified. Escrow funded.', { payment });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/webhook
 */
const webhookHandler = async (req, res, next) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    const body = JSON.stringify(req.body);

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
      .update(body)
      .digest('hex');

    if (expectedSignature !== signature) {
      throw new ApiError(400, 'Webhook signature verification failed.');
    }

    const event = req.body.event;
    const payload = req.body.payload;

    if (event === 'payment.captured') {
      const orderId = payload.payment.entity.order_id;
      const payment = await Payment.findOne({ razorpayOrderId: orderId });
      if (payment && payment.escrowStatus === 'pending') {
        payment.escrowStatus = 'funded';
        payment.razorpayPaymentId = payload.payment.entity.id;
        await payment.save();
      }
    }

    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/payments/:paymentId/release-milestone
 */
const releaseMilestone = async (req, res, next) => {
  try {
    const { milestoneId } = req.body;
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) throw new ApiError(404, 'Payment not found.');
    if (payment.clientId.toString() !== req.user.id) {
      throw new ApiError(403, 'Only the client can release milestone payments.');
    }
    if (payment.escrowStatus === 'frozen') {
      throw new ApiError(400, 'Payment is frozen due to an open dispute.');
    }

    const milestone = payment.milestonePayments.find(
      (m) => m.milestoneId.toString() === milestoneId
    );
    if (!milestone) throw new ApiError(404, 'Milestone payment not found.');
    if (milestone.status === 'released') {
      throw new ApiError(400, 'This milestone payment has already been released.');
    }

    milestone.status = 'released';
    milestone.paidAt = new Date();

    // Check if all milestones are released
    const allReleased = payment.milestonePayments.every((m) => m.status === 'released');
    if (allReleased) {
      payment.escrowStatus = 'fully_released';
    } else {
      payment.escrowStatus = 'partially_released';
    }

    await payment.save();

    // Notify freelancer
    const io = req.app.get('io');
    const gig = await Gig.findById(payment.gigId);
    createNotification(io, {
      userId: payment.freelancerId,
      type: 'milestone_approved',
      message: `Milestone payment of ₹${milestone.amount} released for "${gig?.title}".`,
      referenceId: payment._id,
      referenceType: 'Payment',
      sendEmailNotification: true,
      emailData: { gigTitle: gig?.title, amount: milestone.amount },
    });

    sendResponse(res, 200, true, 'Milestone payment released.', { payment });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/my-transactions
 */
const getMyTransactions = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const filter = req.user.role === 'client'
      ? { clientId: req.user.id }
      : { freelancerId: req.user.id };

    const [transactions, total] = await Promise.all([
      Payment.find(filter)
        .populate('gigId', 'title')
        .populate('clientId', 'name email')
        .populate('freelancerId', 'name email')
        .skip(skip)
        .limit(limit)
        .sort({ createdAt: -1 }),
      Payment.countDocuments(filter),
    ]);

    sendResponse(res, 200, true, 'Transactions fetched.', {
      data: transactions,
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payments/:gigId
 */
const getPaymentByGig = async (req, res, next) => {
  try {
    const payment = await Payment.findOne({ gigId: req.params.gigId })
      .populate('gigId', 'title')
      .populate('clientId', 'name email')
      .populate('freelancerId', 'name email');

    if (!payment) throw new ApiError(404, 'No payment found for this gig.');

    sendResponse(res, 200, true, 'Payment fetched.', { payment });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  webhookHandler,
  releaseMilestone,
  getMyTransactions,
  getPaymentByGig,
};
