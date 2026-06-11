/**
 * Nodemailer transport — DISABLED
 * Email is no longer sent via nodemailer. Supabase handles auth emails.
 * This file kept as a stub so other imports don't break.
 */
const transporter = {
  sendMail: async () => {
    return { messageId: 'disabled' };
  },
};

module.exports = transporter;
