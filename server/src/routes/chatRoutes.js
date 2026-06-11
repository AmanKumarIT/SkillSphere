const router = require('express').Router();
const chatController = require('../controllers/chatController');
const authenticate = require('../middleware/authenticate');
const upload = require('../middleware/upload');

// All chat routes are protected
router.use(authenticate);

// Get all conversations for the current user
router.get('/conversations', chatController.getConversations);

// Create a conversation
router.post('/conversations', chatController.createConversation);

// Get messages for a conversation
router.get('/conversations/:conversationId/messages', chatController.getMessages);

// Send a message (supports file upload)
router.post(
  '/conversations/:conversationId/messages',
  upload.single('file'),
  chatController.sendMessage
);

// Mark messages as read
router.patch('/conversations/:conversationId/read', chatController.markAsRead);

module.exports = router;
