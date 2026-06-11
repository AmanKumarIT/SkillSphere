import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import { apiServices } from '../services/apiServices';
import PageTransition from '../components/PageTransition';
import { HiOutlineLocationMarker, HiOutlineCurrencyRupee, HiOutlineBadgeCheck, HiOutlineStar } from 'react-icons/hi';
import { motion } from 'framer-motion';

const PublicProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector(state => state.auth);
  const queryClient = useQueryClient();
  
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const { register, handleSubmit, reset, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { rating: 5, text: '' }
  });
  const ratingValue = watch('rating');

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['publicProfile', id],
    queryFn: async () => {
      const res = await apiServices.getPublicProfile(id);
      return res.data.data.profile;
    }
  });

  const { data: reputation, isLoading: repLoading } = useQuery({
    queryKey: ['reputation', id],
    queryFn: async () => {
      const res = await apiServices.getReputationScore(id);
      return res.data.data;
    },
    enabled: !!profile
  });

  const submitReviewMutation = useMutation({
    mutationFn: (data) => apiServices.api.post('/reviews', data),
    onSuccess: (res) => {
      toast.success(res.data.message || 'Review submitted!');
      setIsReviewModalOpen(false);
      reset();
      queryClient.invalidateQueries(['reputation', id]);
    },
    onError: (err) => {
      toast.error(err.response?.data?.message || 'Failed to submit review');
    }
  });

  const onSubmitReview = (data) => {
    submitReviewMutation.mutate({
      revieweeId: profile.userId._id || profile.userId,
      rating: data.rating,
      text: data.text
    });
  };

  if (profileLoading) return <div className="min-h-screen pt-24 text-center">Loading profile...</div>;
  if (!profile) return <div className="min-h-screen pt-24 text-center">Profile not found.</div>;

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50 pt-8 pb-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          
          <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8 flex flex-col md:flex-row gap-6 items-center md:items-start text-center md:text-left">
            <div className="relative inline-block flex-shrink-0">
              <div className="w-24 h-24 rounded-full gradient-primary flex items-center justify-center font-bold text-white text-3xl shadow-lg">
                {profile.userId.avatar ? <img src={profile.userId.avatar} className="w-full h-full rounded-full object-cover" alt="" /> : profile.userId.name.charAt(0)}
              </div>
              {profile.isVerified && (
                <div className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full flex items-center justify-center shadow-md">
                  <HiOutlineBadgeCheck className="w-6 h-6 text-blue-500" />
                </div>
              )}
            </div>
            
            <div className="flex-1">
              <h1 className="text-3xl font-bold text-surface-900 mb-1 flex items-center justify-center md:justify-start gap-2">
                {profile.userId.name}
              </h1>
              <p className="text-lg text-primary-600 font-medium mb-4">{profile.title}</p>
              
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-surface-600 text-sm">
                {profile.location?.city && (
                  <div className="flex items-center gap-1">
                    <HiOutlineLocationMarker className="w-5 h-5 text-surface-400" />
                    <span>{profile.location.city}, {profile.location.country}</span>
                  </div>
                )}
                {profile.hourlyRate && (
                  <div className="flex items-center gap-1">
                    <HiOutlineCurrencyRupee className="w-5 h-5 text-surface-400" />
                    <span>₹{profile.hourlyRate} / hr</span>
                  </div>
                )}
              </div>
            </div>
            
            {user && user.id !== (profile.userId._id || profile.userId) && (
              <div className="mt-4 md:mt-0 flex flex-col md:flex-row gap-4">
                {user.role === 'client' && (
                  <button 
                    onClick={() => navigate('/chat')} // In a real app we'd trigger a chat context
                    className="px-6 py-3 bg-white text-primary-600 border border-primary-200 rounded-xl font-bold hover:bg-primary-50 transition shadow-sm"
                  >
                    Message
                  </button>
                )}
                <button 
                  onClick={() => setIsReviewModalOpen(true)}
                  className="px-6 py-3 gradient-primary text-white rounded-xl font-bold hover:opacity-90 transition shadow-lg shadow-primary-500/25 flex items-center justify-center gap-2"
                >
                  <HiOutlineStar className="w-5 h-5" /> Leave a Review
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Left Column */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
                <h2 className="text-xl font-bold text-surface-900 mb-4">About</h2>
                <p className="text-surface-700 whitespace-pre-wrap leading-relaxed">{profile.bio}</p>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8">
                <h2 className="text-xl font-bold text-surface-900 mb-4">Experience</h2>
                <div className="space-y-6">
                  {profile.experience?.map((exp, idx) => (
                    <div key={idx} className="border-l-2 border-primary-200 pl-4 relative">
                      <div className="absolute w-3 h-3 bg-primary-500 rounded-full -left-[7px] top-1.5 ring-4 ring-white" />
                      <h3 className="font-bold text-surface-900">{exp.role}</h3>
                      <p className="text-sm font-medium text-primary-600 mb-2">{exp.company}</p>
                      <p className="text-sm text-surface-600">{exp.desc || exp.description}</p>
                    </div>
                  ))}
                  {(!profile.experience || profile.experience.length === 0) && <p className="text-surface-500">No experience listed.</p>}
                </div>
              </div>
            </div>

            {/* Right Column (Sidebar) */}
            <div className="space-y-6">
              
              {/* Reputation & Ratings */}
              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
                <h2 className="text-xl font-bold text-surface-900 mb-6">Reputation</h2>
                
                {repLoading ? (
                  <div className="animate-pulse space-y-4">
                    <div className="h-16 bg-surface-100 rounded-xl w-full" />
                    <div className="h-32 bg-surface-100 rounded-xl w-full" />
                  </div>
                ) : reputation ? (
                  <>
                    <div className="flex items-center gap-4 mb-6">
                      <div className="w-16 h-16 rounded-2xl bg-amber-50 flex items-center justify-center flex-shrink-0">
                        <span className="text-2xl font-bold text-amber-500">{reputation.reputationScore.toFixed(1)}</span>
                      </div>
                      <div>
                        <div className="flex items-center text-amber-400 mb-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <HiOutlineStar key={star} className={`w-4 h-4 ${star <= Math.round(reputation.averageRating) ? 'fill-amber-400' : ''}`} />
                          ))}
                        </div>
                        <p className="text-sm text-surface-600">{reputation.totalReviews} total reviews</p>
                      </div>
                    </div>

                    <div className="space-y-2 mb-6">
                      {[5, 4, 3, 2, 1].map(star => {
                        const count = reputation.ratingBreakdown[star];
                        const percentage = reputation.totalReviews > 0 ? (count / reputation.totalReviews) * 100 : 0;
                        return (
                          <div key={star} className="flex items-center gap-2 text-sm">
                            <span className="w-4 font-medium text-surface-600">{star}</span>
                            <HiOutlineStar className="w-4 h-4 text-surface-400 fill-surface-400" />
                            <div className="flex-1 h-2 bg-surface-100 rounded-full overflow-hidden">
                              <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${percentage}%` }}
                                className="h-full bg-amber-400 rounded-full"
                              />
                            </div>
                            <span className="w-8 text-right text-surface-500">{count}</span>
                          </div>
                        );
                      })}
                    </div>

                    {reputation.verifiedCount > 0 && (
                      <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-700 rounded-lg text-sm font-medium">
                        <HiOutlineBadgeCheck className="w-5 h-5" />
                        {reputation.verifiedCount} Verified Reviews
                      </div>
                    )}
                  </>
                ) : (
                  <p className="text-surface-500">No reputation data available.</p>
                )}
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
                <h2 className="text-xl font-bold text-surface-900 mb-4">Skills</h2>
                <div className="flex flex-wrap gap-2">
                  {profile.skills?.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1.5 bg-primary-50 text-primary-700 rounded-lg text-sm font-medium">
                      {skill.name} <span className="opacity-60 text-xs ml-1">({skill.level})</span>
                    </span>
                  ))}
                  {(!profile.skills || profile.skills.length === 0) && <p className="text-surface-500">No skills listed.</p>}
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {isReviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-surface-900/50 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden"
          >
            <div className="p-6">
              <h2 className="text-2xl font-bold text-surface-900 mb-2">Leave a Review</h2>
              <p className="text-surface-600 mb-6">Rate your experience with {profile.userId.name}.</p>
              
              <form onSubmit={handleSubmit(onSubmitReview)} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-2">Rating</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setValue('rating', star)}
                        className="focus:outline-none"
                      >
                        <HiOutlineStar className={`w-8 h-8 ${star <= ratingValue ? 'fill-amber-400 text-amber-400' : 'text-surface-300'}`} />
                      </button>
                    ))}
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">Feedback</label>
                  <textarea
                    {...register('text', { required: 'Please provide some feedback' })}
                    rows={4}
                    className="w-full px-4 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-shadow resize-none"
                    placeholder="Tell others what it was like working with them..."
                  />
                  {errors.text && <p className="mt-1 text-sm text-red-500">{errors.text.message}</p>}
                </div>
                
                <div className="flex gap-4 pt-4">
                  <button
                    type="button"
                    onClick={() => { setIsReviewModalOpen(false); reset(); }}
                    className="flex-1 px-4 py-2 border border-surface-200 text-surface-700 rounded-xl font-medium hover:bg-surface-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2 gradient-primary text-white rounded-xl font-bold hover:opacity-90 transition disabled:opacity-50"
                  >
                    {isSubmitting ? 'Submitting...' : 'Submit Review'}
                  </button>
                </div>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </PageTransition>
  );
};

export default PublicProfile;
