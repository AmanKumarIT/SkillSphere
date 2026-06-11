import api from './api';

export const authService = {
  syncUser: (data) => api.post('/auth/sync', data),
};

export const gigService = {
  createGig: (data) => api.post('/gigs', data),
  getMyGigs: (params) => api.get('/gigs/my-gigs', { params }),
  getGig: (id) => api.get(`/gigs/${id}`),
  updateGigStatus: (id, status) => api.patch(`/gigs/${id}/status`, { status }),
};

export const proposalService = {
  submitProposal: (data) => api.post('/proposals', data),
  updateProposalStatus: (id, status) => api.patch(`/proposals/${id}/status`, { status }),
  counterOffer: (id, data) => api.patch(`/proposals/${id}/counter-offer`, data),
  respondToCounter: (id, action) => api.patch(`/proposals/${id}/respond-counter`, { action }),
  getGigProposals: (gigId) => api.get(`/proposals/gig/${gigId}`),
  getMyProposals: (params) => api.get('/proposals/my-proposals', { params }),
};

export const paymentService = {
  createOrder: (data) => api.post('/payments/create-order', data),
  verifyPayment: (data) => api.post('/payments/verify', data),
  releaseMilestone: (paymentId, data) => api.post(`/payments/${paymentId}/release-milestone`, data),
  getPaymentByGig: (gigId) => api.get(`/payments/gig/${gigId}`),
  getMyTransactions: (params) => api.get('/payments/my-transactions', { params }),
};

export const analyticsService = {
  getFreelancerAnalytics: () => api.get('/analytics/freelancer'),
};

export const adminService = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: (params) => api.get('/admin/users', { params }),
  suspendUser: (id) => api.patch(`/admin/users/${id}/suspend`),
  reactivateUser: (id) => api.patch(`/admin/users/${id}/reactivate`),
  verifyFreelancer: (id) => api.patch(`/admin/users/${id}/verify-freelancer`),
  getGigs: (params) => api.get('/admin/gigs', { params }),
  approveGig: (id) => api.patch(`/admin/gigs/${id}/approve`),
  getPayments: (params) => api.get('/admin/payments', { params }),
  getFraudAlerts: () => api.get('/admin/fraud-detection'),
};

export const notificationService = {
  getNotifications: () => api.get('/notifications'),
  markNotificationsRead: () => api.patch('/notifications/read-all'),
};

export const searchService = {
  searchGigs: (params) => api.get('/search/gigs', { params }),
  searchFreelancers: (params) => api.get('/search/freelancers', { params }),
  getMatchScores: (gigId) => api.get(`/search/match-scores/${gigId}`),
  getTrendingSkills: () => api.get('/search/trending-skills'),
};

export const reviewService = {
  getReputationScore: (userId) => api.get(`/reviews/reputation/${userId}`),
};

export const apiServices = {
  api, // export base api instance for raw calls
  
  // --- Profile ---
  getProfile: () => api.get(`/profiles/me`),
  getPublicProfile: (userId) => api.get(`/profiles/user/${userId}`),
  createProfile: (data) => api.post(`/profiles`, data),
  updateProfile: (data) => api.patch(`/profiles/me`, data),
  
  // --- Gigs ---
  createGig: gigService.createGig,
  getMyGigs: gigService.getMyGigs,
  getGig: gigService.getGig,
  updateGigStatus: gigService.updateGigStatus,

  // --- Proposals ---
  submitProposal: proposalService.submitProposal,
  updateProposalStatus: proposalService.updateProposalStatus,
  counterOffer: proposalService.counterOffer,
  respondToCounter: proposalService.respondToCounter,
  getGigProposals: proposalService.getGigProposals,

  // --- Search ---
  searchGigs: searchService.searchGigs,
  searchFreelancers: searchService.searchFreelancers,
  getMatchScores: searchService.getMatchScores,

  // --- Payments ---
  createOrder: paymentService.createOrder,
  verifyPayment: paymentService.verifyPayment,
  releaseMilestone: paymentService.releaseMilestone,
  getPaymentByGig: paymentService.getPaymentByGig,
  getMyTransactions: paymentService.getMyTransactions,
  
  // --- Progress & Disputes ---
  getProgress: (gigId) => api.get(`/progress/${gigId}`),
  createDispute: (data) => api.post('/disputes', data),

  // --- Reviews ---
  createReview: (data) => api.post('/reviews', data),
  getReviews: (userId) => api.get(`/reviews/user/${userId}`),
  getReputationScore: reviewService.getReputationScore,

  // --- Notifications ---
  getNotifications: notificationService.getNotifications,
  markNotificationsRead: notificationService.markNotificationsRead,
};
