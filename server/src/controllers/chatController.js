const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Gig = require('../models/Gig');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');
const { uploadToCloudinary } = require('../services/cloudinaryService');

/**
 * GET /api/chat/conversations
 */
const getConversations = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const conversations = await Conversation.find({
      $or: [{ clientId: userId }, { freelancerId: userId }],
    })
      .populate('clientId', 'name email avatar')
      .populate('freelancerId', 'name email avatar')
      .populate('gigId', 'title status')
      .sort({ lastMessageAt: -1 });

    // Add unread count for each conversation
    const convsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversationId: conv._id,
          senderId: { $ne: userId },
          isRead: false,
        });
        return { ...conv.toObject(), unreadCount };
      })
    );

    sendResponse(res, 200, true, 'Conversations fetched.', { conversations: convsWithUnread });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/conversations
 */
const createConversation = async (req, res, next) => {
  try {
    let { gigId, freelancerId } = req.body;

    const gig = await Gig.findById(gigId);
    if (!gig) throw new ApiError(404, 'Gig not found.');

    const clientId = gig.clientId.toString();
    
    // If the requester is not the client, they must be the freelancer creating the chat.
    // Override freelancerId with the requester's Mongo ID to prevent Supabase ID mismatches.
    if (req.user.id !== clientId) {
      freelancerId = req.user.id;
    }

    // Only gig client or assigned freelancer can create conversations
    if (req.user.id !== clientId && req.user.id !== freelancerId) {
      throw new ApiError(403, 'You can only create conversations for your own gigs.');
    }

    // Check if conversation already exists
    const existing = await Conversation.findOne({ gigId, clientId, freelancerId });
    if (existing) {
      return sendResponse(res, 200, true, 'Conversation already exists.', { conversation: existing });
    }

    const conversation = await Conversation.create({
      gigId,
      clientId,
      freelancerId,
    });

    const populated = await conversation.populate([
      { path: 'clientId', select: 'name email avatar' },
      { path: 'freelancerId', select: 'name email avatar' },
      { path: 'gigId', select: 'title status' },
    ]);

    sendResponse(res, 201, true, 'Conversation created.', { conversation: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/chat/conversations/:conversationId/messages
 */
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new ApiError(404, 'Conversation not found.');

    // Verify user is part of conversation
    if (
      conversation.clientId.toString() !== req.user.id &&
      conversation.freelancerId.toString() !== req.user.id
    ) {
      throw new ApiError(403, 'You are not part of this conversation.');
    }

    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name avatar')
      .sort({ sentAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await Message.countDocuments({ conversationId });

    sendResponse(res, 200, true, 'Messages fetched.', {
      data: messages.reverse(),
      total,
      page,
      pages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/chat/conversations/:conversationId/messages
 */
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const { content, type = 'text' } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new ApiError(404, 'Conversation not found.');

    let fileUrl = null;
    if (req.file) {
      const result = await uploadToCloudinary(req.file.buffer, 'chat-files');
      fileUrl = result.url;
    }

    const message = await Message.create({
      conversationId,
      senderId: req.user.id,
      type: req.file ? 'file' : type,
      content: content || '',
      fileUrl,
    });

    // Update conversation last message
    conversation.lastMessage = content || 'File attachment';
    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populated = await message.populate('senderId', 'name avatar');

    // Emit via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(conversationId).emit('message:receive', populated);
    }

    sendResponse(res, 201, true, 'Message sent.', { message: populated });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/chat/conversations/:conversationId/read
 */
const markAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.params;

    await Message.updateMany(
      { conversationId, senderId: { $ne: req.user.id }, isRead: false },
      { isRead: true }
    );

    const io = req.app.get('io');
    if (io) {
      io.to(conversationId).emit('message:read_ack', {
        conversationId,
        readBy: req.user.id,
      });
    }

    sendResponse(res, 200, true, 'Messages marked as read.');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getConversations,
  createConversation,
  getMessages,
  sendMessage,
  markAsRead,
};
