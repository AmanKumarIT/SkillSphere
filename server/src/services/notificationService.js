const Notification = require('../models/Notification');
const { sendEmail, proposalAcceptedEmail, proposalRejectedEmail, paymentReceivedEmail, reviewAddedEmail } = require('./emailService');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Create a notification and emit via Socket.IO
 * @param {object} io - Socket.IO instance
 * @param {object} params
 * @param {string} params.userId - Recipient user ID
 * @param {string} params.type - Notification type
 * @param {string} params.message - Notification message
 * @param {string} [params.referenceId] - Related document ID
 * @param {string} [params.referenceType] - Related document type
 * @param {boolean} [params.sendEmailNotification] - Whether to send email too
 * @param {object} [params.emailData] - Data for email template
 */
const createNotification = async (io, params) => {
  try {
    const {
      userId,
      type,
      message,
      referenceId,
      referenceType,
      sendEmailNotification = false,
      emailData = {},
    } = params;

    // Save to DB
    const notification = await Notification.create({
      userId,
      type,
      message,
      referenceId,
      referenceType,
    });

    // Emit via Socket.IO to user's room
    if (io) {
      io.to(userId.toString()).emit('notification:new', notification);
    }

    // Send email if required (fire-and-forget)
    if (sendEmailNotification) {
      const user = await User.findById(userId);
      if (user && user.email) {
        let emailContent = null;

        switch (type) {
          case 'proposal_accepted':
            emailContent = proposalAcceptedEmail(user.name, emailData.gigTitle);
            break;
          case 'proposal_rejected':
            emailContent = proposalRejectedEmail(user.name, emailData.gigTitle);
            break;
          case 'payment_received':
          case 'milestone_approved':
            emailContent = paymentReceivedEmail(user.name, emailData.amount, emailData.gigTitle);
            break;
          case 'review_added':
            emailContent = reviewAddedEmail(user.name, emailData.gigTitle);
            break;
          default:
            break;
        }

        if (emailContent) {
          sendEmail(user.email, emailContent.subject, emailContent.html).catch(
            (err) => logger.error('Notification email failed:', err)
          );
        }
      }
    }

    return notification;
  } catch (error) {
    logger.error('Failed to create notification:', error.message);
  }
};

module.exports = { createNotification };
