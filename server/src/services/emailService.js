const logger = require('../utils/logger');

/**
 * Email service — DISABLED
 * Email sending has been replaced by Supabase Auth.
 * All functions are kept as no-op stubs to avoid breaking imports.
 */
const sendEmail = async (to, subject, html) => {
  logger.info(`[EMAIL DISABLED] Would have sent to ${to}: ${subject}`);
};

/** Email Templates (stubs — no longer sent) */

const verificationEmail = (name, link) => ({
  subject: 'Verify your SkillSphere account',
  html: '',
});

const passwordResetEmail = (name, link) => ({
  subject: 'Reset your SkillSphere password',
  html: '',
});

const proposalAcceptedEmail = (name, gigTitle) => ({
  subject: 'Your proposal has been accepted!',
  html: '',
});

const proposalRejectedEmail = (name, gigTitle) => ({
  subject: 'Proposal update on SkillSphere',
  html: '',
});

const paymentReceivedEmail = (name, amount, gigTitle) => ({
  subject: 'Payment received on SkillSphere',
  html: '',
});

const reviewAddedEmail = (name, gigTitle) => ({
  subject: 'New review on SkillSphere',
  html: '',
});

module.exports = {
  sendEmail,
  verificationEmail,
  passwordResetEmail,
  proposalAcceptedEmail,
  proposalRejectedEmail,
  paymentReceivedEmail,
  reviewAddedEmail,
};
