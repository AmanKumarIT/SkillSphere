const supabase = require('../config/supabase');
const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const logger = require('../utils/logger');

/**
 * Setup Socket.IO event handlers
 * @param {import('socket.io').Server} io
 */
const setupSocket = (io) => {
  // Middleware: authenticate socket connections
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required.'));
      }

      const { data: { user }, error } = await supabase.auth.getUser(token);

      if (error || !user) {
        return next(new Error('Invalid or expired token.'));
      }

      socket.userId = user.id;
      socket.userRole = user.user_metadata?.role || 'freelancer';
      next();
    } catch (error) {
      next(new Error('Invalid token.'));
    }
  });

  io.on('connection', (socket) => {
    logger.info(`Socket connected: ${socket.userId}`);

    // Join user's personal room (for notifications)
    socket.join(socket.userId);

    // Join conversation room
    socket.on('join:conversation', (conversationId) => {
      socket.join(conversationId);
      logger.debug(`User ${socket.userId} joined conversation ${conversationId}`);
    });

    // Leave conversation room
    socket.on('leave:conversation', (conversationId) => {
      socket.leave(conversationId);
    });

    // Send message
    socket.on('message:send', async (data) => {
      try {
        const { conversationId, content, type = 'text', fileUrl } = data;

        const message = await Message.create({
          conversationId,
          senderId: socket.userId,
          type,
          content,
          fileUrl,
        });

        // Update conversation
        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: content || 'File attachment',
          lastMessageAt: new Date(),
        });

        const populated = await message.populate('senderId', 'name avatar');

        // Emit to room
        io.to(conversationId).emit('message:receive', populated);
      } catch (error) {
        logger.error('Socket message:send error:', error.message);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // Typing indicator
    socket.on('message:typing', (data) => {
      const { conversationId } = data;
      socket.to(conversationId).emit('message:typing', {
        userId: socket.userId,
        conversationId,
      });
    });

    // Mark messages read
    socket.on('message:read', async (data) => {
      try {
        const { conversationId } = data;
        await Message.updateMany(
          { conversationId, senderId: { $ne: socket.userId }, isRead: false },
          { isRead: true }
        );
        io.to(conversationId).emit('message:read_ack', {
          conversationId,
          readBy: socket.userId,
        });
      } catch (error) {
        logger.error('Socket message:read error:', error.message);
      }
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.userId}`);
    });
  });
};

module.exports = setupSocket;
