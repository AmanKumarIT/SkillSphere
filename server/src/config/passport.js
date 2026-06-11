/**
 * Passport configuration — DISABLED
 * Google OAuth is now handled via Supabase Auth.
 * This file kept as a stub so server/src/index.js import doesn't break.
 */
const passport = require('passport');

// No strategies configured — Supabase handles OAuth

passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((user, done) => {
  done(null, user);
});

module.exports = passport;
