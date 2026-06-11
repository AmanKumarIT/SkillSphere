import { useState, useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlinePaperClip, HiOutlinePaperAirplane, HiOutlineChatAlt2, HiCheck, HiCheckCircle } from 'react-icons/hi';
import PageTransition from '../components/PageTransition';
import api from '../services/api';
import { getSocket } from '../socket/socket';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

const fetchConversations = async () => {
  const res = await api.get('/chat/conversations');
  return res.data.data.conversations;
};

const fetchMessages = async (conversationId) => {
  if (!conversationId) return [];
  const res = await api.get(`/chat/conversations/${conversationId}/messages`);
  return res.data.data.data;
};

const Chat = () => {
  const { user } = useSelector((state) => state.auth);
  const queryClient = useQueryClient();
  const socket = getSocket();
  const messagesEndRef = useRef(null);
  const location = useLocation();

  const [activeConvId, setActiveConvId] = useState(location.state?.activeConvId || null);
  const [newMessage, setNewMessage] = useState('');
  const [file, setFile] = useState(null);

  // Queries
  const { data: conversations = [], isLoading: convLoading } = useQuery({
    queryKey: ['conversations'],
    queryFn: fetchConversations,
  });

  const { data: messages = [], isLoading: msgLoading } = useQuery({
    queryKey: ['messages', activeConvId],
    queryFn: () => fetchMessages(activeConvId),
    enabled: !!activeConvId,
  });

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Socket listeners
  useEffect(() => {
    if (!socket || !activeConvId) return;

    socket.emit('join:conversation', activeConvId);
    
    // Mark as read immediately when joining
    socket.emit('message:read', { conversationId: activeConvId });

    const handleReceiveMessage = (msg) => {
      if (msg.conversationId === activeConvId) {
        queryClient.setQueryData(['messages', activeConvId], (old) => [...(old || []), msg]);
        if (msg.senderId._id !== user.id) {
          socket.emit('message:read', { conversationId: activeConvId });
        }
      }
      // Update last message in conv list
      queryClient.setQueryData(['conversations'], (oldConvs) => {
        return oldConvs?.map(c => 
          c._id === msg.conversationId 
            ? { ...c, lastMessage: msg.content || 'File attachment', lastMessageAt: new Date().toISOString() } 
            : c
        ).sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt)) || [];
      });
    };

    const handleReadAck = ({ conversationId, readBy }) => {
      if (conversationId === activeConvId && readBy !== user.id) {
        queryClient.setQueryData(['messages', activeConvId], (old) => 
          old?.map(m => ({ ...m, isRead: true }))
        );
      }
    };

    socket.on('message:receive', handleReceiveMessage);
    socket.on('message:read_ack', handleReadAck);

    return () => {
      socket.emit('leave:conversation', activeConvId);
      socket.off('message:receive', handleReceiveMessage);
      socket.off('message:read_ack', handleReadAck);
    };
  }, [socket, activeConvId, queryClient, user.id]);

  // Mutations
  const sendMutation = useMutation({
    mutationFn: async (formData) => {
      const res = await api.post(`/chat/conversations/${activeConvId}/messages`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return res.data.data.message;
    },
    onSuccess: (newMsg) => {
      setNewMessage('');
      setFile(null);
      // Socket will broadcast it back to us, but we can optimistically update if we want
    },
    onError: (err) => {
      toast.error('Failed to send message');
    }
  });

  const handleSend = (e) => {
    e.preventDefault();
    if (!newMessage.trim() && !file) return;

    const formData = new FormData();
    if (newMessage) formData.append('content', newMessage);
    if (file) formData.append('file', file);

    sendMutation.mutate(formData);
  };

  const activeConv = conversations.find(c => c._id === activeConvId);
  const otherUser = activeConv 
    ? (user.role === 'client' ? activeConv.freelancerId : activeConv.clientId)
    : null;

  return (
    <PageTransition variant="fade">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 h-[calc(100vh-80px)]">
        <div className="bg-white rounded-2xl shadow-sm border border-surface-200 h-full flex overflow-hidden">
          
          {/* Sidebar */}
          <div className="w-1/3 border-r border-surface-200 flex flex-col bg-surface-50">
            <div className="p-4 border-b border-surface-200 bg-white">
              <h2 className="text-xl font-bold text-surface-900">Messages</h2>
            </div>
            <div className="flex-1 overflow-y-auto hide-scrollbar">
              {convLoading ? (
                <div className="p-4 text-center text-surface-500">Loading...</div>
              ) : conversations.length === 0 ? (
                <div className="p-8 text-center text-surface-500 flex flex-col items-center">
                  <HiOutlineChatAlt2 className="w-12 h-12 mb-3 text-surface-300" />
                  <p>No conversations yet.</p>
                </div>
              ) : (
                conversations.map(conv => {
                  const peer = user.role === 'client' ? conv.freelancerId : conv.clientId;
                  const isActive = conv._id === activeConvId;
                  return (
                    <div 
                      key={conv._id}
                      onClick={() => setActiveConvId(conv._id)}
                      className={`p-4 border-b border-surface-100 cursor-pointer transition-colors flex items-center gap-3 ${
                        isActive ? 'bg-red-50 border-l-4 border-l-primary-500' : 'hover:bg-surface-100 bg-white'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full gradient-primary flex items-center justify-center text-white font-bold flex-shrink-0">
                        {peer?.avatar ? <img src={peer.avatar} className="w-full h-full rounded-full object-cover" /> : peer?.name?.charAt(0) || 'U'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-baseline mb-1">
                          <h4 className="font-semibold text-surface-900 truncate">{peer?.name}</h4>
                          <span className="text-xs text-surface-500">{conv.lastMessageAt ? format(new Date(conv.lastMessageAt), 'MMM d') : ''}</span>
                        </div>
                        <p className={`text-sm truncate ${conv.unreadCount > 0 && !isActive ? 'font-bold text-surface-900' : 'text-surface-500'}`}>
                          {conv.lastMessage || 'Start a conversation...'}
                        </p>
                      </div>
                      {conv.unreadCount > 0 && !isActive && (
                        <div className="w-5 h-5 rounded-full bg-primary-500 text-white text-xs font-bold flex items-center justify-center">
                          {conv.unreadCount}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Chat Window */}
          <div className="flex-1 flex flex-col bg-white relative">
            {activeConvId ? (
              <>
                {/* Chat Header */}
                <div className="p-4 border-b border-surface-200 flex items-center gap-3 shadow-sm z-10">
                  <div className="w-10 h-10 rounded-full gradient-primary flex items-center justify-center text-white font-bold">
                    {otherUser?.avatar ? <img src={otherUser.avatar} className="w-full h-full rounded-full object-cover" /> : otherUser?.name?.charAt(0) || 'U'}
                  </div>
                  <div>
                    <h3 className="font-bold text-surface-900">{otherUser?.name}</h3>
                    <p className="text-xs text-surface-500">{activeConv?.gigId?.title}</p>
                  </div>
                </div>

                {/* Messages Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-surface-50/50">
                  {msgLoading ? (
                    <div className="text-center text-surface-500 mt-4">Loading messages...</div>
                  ) : messages.map((msg, idx) => {
                    const isMe = msg.senderId._id === user.id;
                    const showAvatar = idx === 0 || messages[idx - 1].senderId._id !== msg.senderId._id;
                    
                    return (
                      <div key={msg._id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                        {showAvatar ? (
                          <div className="w-8 h-8 rounded-full bg-surface-200 flex items-center justify-center flex-shrink-0 text-sm font-bold text-surface-600 mt-auto">
                            {msg.senderId.avatar ? <img src={msg.senderId.avatar} className="w-full h-full rounded-full object-cover" /> : msg.senderId.name.charAt(0)}
                          </div>
                        ) : (
                          <div className="w-8 flex-shrink-0" />
                        )}
                        <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                          <div className={`px-4 py-2 rounded-2xl shadow-sm ${
                            isMe ? 'bg-primary-600 text-white rounded-br-none' : 'bg-white border border-surface-200 text-surface-800 rounded-bl-none'
                          }`}>
                            {msg.type === 'file' ? (
                              <a href={msg.fileUrl} target="_blank" rel="noopener noreferrer" className="underline font-medium break-all">
                                📎 View Attachment
                              </a>
                            ) : (
                              <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 mt-1 text-xs text-surface-400">
                            {format(new Date(msg.sentAt), 'h:mm a')}
                            {isMe && (
                              msg.isRead ? <HiCheckCircle className="w-3.5 h-3.5 text-primary-500" /> : <HiCheck className="w-3.5 h-3.5" />
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-surface-200 bg-white">
                  {file && (
                    <div className="mb-2 p-2 bg-primary-50 text-primary-700 text-sm rounded-lg flex items-center justify-between border border-primary-100">
                      <span className="truncate">📎 {file.name}</span>
                      <button onClick={() => setFile(null)} className="text-primary-400 hover:text-primary-700 font-bold px-2">×</button>
                    </div>
                  )}
                  <form onSubmit={handleSend} className="flex gap-2 items-end">
                    <label className="p-3 text-surface-500 hover:text-primary-600 hover:bg-primary-50 rounded-xl cursor-pointer transition flex-shrink-0 mb-1">
                      <HiOutlinePaperClip className="w-6 h-6" />
                      <input type="file" className="hidden" onChange={e => setFile(e.target.files[0])} />
                    </label>
                    <textarea
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder="Type a message..."
                      className="flex-1 max-h-32 min-h-[48px] py-3 px-4 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none resize-none hide-scrollbar"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSend(e);
                        }
                      }}
                    />
                    <button
                      type="submit"
                      disabled={sendMutation.isPending || (!newMessage.trim() && !file)}
                      className="p-3 bg-primary-600 text-white rounded-xl hover:bg-primary-700 disabled:opacity-50 transition shadow-sm mb-1 flex-shrink-0"
                    >
                      <HiOutlinePaperAirplane className="w-6 h-6 rotate-90" />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-surface-400 p-8 text-center">
                <div className="w-20 h-20 bg-surface-100 rounded-full flex items-center justify-center mb-4">
                  <HiOutlineChatAlt2 className="w-10 h-10 text-surface-300" />
                </div>
                <h3 className="text-xl font-bold text-surface-800 mb-2">Your Messages</h3>
                <p>Select a conversation from the sidebar to start chatting.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default Chat;
