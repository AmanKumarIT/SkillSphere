const router = require('express').Router();
const authController = require('../controllers/authController');
const authenticate = require('../middleware/authenticate');

/**
 * Auth routes — Supabase-backed
 * Registration, login, email verification, password reset, 2FA, and OAuth
 * are all handled by Supabase on the client side.
 * The server only syncs users to MongoDB and provides /me.
 */

// --- Sync Supabase user to MongoDB ---
router.post('/sync', authenticate, authController.syncUser);

// --- Get Current User ---
router.get('/me', authenticate, authController.getMe);

// --- Logout ---
router.post('/logout', authenticate, authController.logout);

// --- Admin Login ---
router.post('/admin-login', authController.adminLogin);

module.exports = router;
