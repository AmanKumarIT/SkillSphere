import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineSearch, HiOutlineLocationMarker, HiOutlineStar, HiOutlineBriefcase, HiOutlineFilter, HiOutlineBadgeCheck } from 'react-icons/hi';
import { useQuery } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { apiServices } from '../services/apiServices';
import { Link } from 'react-router-dom';

const SKILLS_CATEGORIES = ['All', 'React', 'Node.js', 'Python', 'UI/UX', 'SEO', 'DevOps'];

const Freelancers = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedSkill, setSelectedSkill] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  // Advanced Filters
  const [city, setCity] = useState('');
  const [skills, setSkills] = useState('');
  const [minRate, setMinRate] = useState('');
  const [maxRate, setMaxRate] = useState('');
  const [minRating, setMinRating] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('');
  const [verified, setVerified] = useState(false);
  const [sortBy, setSortBy] = useState('rating_desc');

  const { data: searchData, isLoading } = useQuery({
    queryKey: ['freelancers', searchTerm, selectedSkill, city, skills, minRate, maxRate, minRating, experienceLevel, verified, sortBy],
    queryFn: async () => {
      const params = { limit: 20, sort: sortBy };
      if (searchTerm) params.q = searchTerm;
      if (selectedSkill !== 'All') params.skills = selectedSkill;
      if (city) params.city = city;
      if (skills) params.skills = (params.skills ? params.skills + ',' : '') + skills;
      if (minRate) params.minRate = minRate;
      if (maxRate) params.maxRate = maxRate;
      if (minRating) params.minRating = minRating;
      if (experienceLevel) params.experienceLevel = experienceLevel;
      if (verified) params.verified = true;
      
      const res = await apiServices.searchFreelancers(params);
      return res.data.data.data;
    }
  });

  const freelancers = searchData || [];

  const clearFilters = () => {
    setCity('');
    setSkills('');
    setMinRate('');
    setMaxRate('');
    setMinRating('');
    setExperienceLevel('');
    setVerified(false);
    setSortBy('rating_desc');
  };

  const hasActiveFilters = city || skills || minRate || maxRate || minRating || experienceLevel || verified || sortBy !== 'rating_desc';

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header & Search */}
          <div className="mb-8 text-center max-w-3xl mx-auto">
            <h1 className="text-3xl font-bold text-surface-900 mb-4">Find Top Freelance Talent</h1>
            <p className="text-surface-600 mb-8">Connect with highly-rated professionals for your next project.</p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <div className="relative flex-1 max-w-xl">
                <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                <input
                  type="text"
                  placeholder="Search by name, bio, or skills..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none shadow-sm transition"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-medium transition border ${
                  showFilters || hasActiveFilters
                    ? 'gradient-primary text-white border-transparent shadow-md'
                    : 'bg-white text-surface-600 border-surface-200 hover:border-primary-300'
                }`}
              >
                <HiOutlineFilter className="w-5 h-5" />
                Filters
                {hasActiveFilters && <span className="w-2 h-2 bg-white rounded-full" />}
              </button>
            </div>

            <div className="flex flex-wrap justify-center gap-2 mt-6">
              {SKILLS_CATEGORIES.map(skill => (
                <button
                  key={skill}
                  onClick={() => setSelectedSkill(skill)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                    selectedSkill === skill 
                      ? 'gradient-primary text-white shadow-md' 
                      : 'bg-white text-surface-600 border border-surface-200 hover:border-primary-300'
                  }`}
                >
                  {skill}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Panel */}
          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden mb-8 max-w-4xl mx-auto"
              >
                <div className="bg-white rounded-2xl border border-surface-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-surface-900">Advanced Filters</h3>
                    <button onClick={clearFilters} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                      Clear All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Location (City)</label>
                      <input
                        type="text"
                        placeholder="e.g. Mumbai"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Additional Skills</label>
                      <input
                        type="text"
                        placeholder="e.g. Django, AWS"
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        className="w-full px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Hourly Rate (₹)</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Min"
                          value={minRate}
                          onChange={(e) => setMinRate(e.target.value)}
                          className="w-1/2 px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                        />
                        <input
                          type="number"
                          placeholder="Max"
                          value={maxRate}
                          onChange={(e) => setMaxRate(e.target.value)}
                          className="w-1/2 px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Minimum Rating</label>
                      <select
                        value={minRating}
                        onChange={(e) => setMinRating(e.target.value)}
                        className="w-full px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm bg-white"
                      >
                        <option value="">Any Rating</option>
                        <option value="4.5">4.5 & up</option>
                        <option value="4.0">4.0 & up</option>
                        <option value="3.0">3.0 & up</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Experience Level</label>
                      <select
                        value={experienceLevel}
                        onChange={(e) => setExperienceLevel(e.target.value)}
                        className="w-full px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm bg-white"
                      >
                        <option value="">Any Level</option>
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Expert">Expert</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="flex items-center gap-2 cursor-pointer mb-2">
                        <input
                          type="checkbox"
                          checked={verified}
                          onChange={(e) => setVerified(e.target.checked)}
                          className="rounded text-primary-600 focus:ring-primary-500 w-4 h-4 border-surface-300"
                        />
                        <span className="text-sm font-medium text-surface-700">Verified Freelancers Only</span>
                      </label>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-surface-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-surface-700">Sort by:</label>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-3 py-1.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm bg-white"
                      >
                        <option value="rating_desc">Highest Rated</option>
                        <option value="rating_asc">Lowest Rated</option>
                        <option value="rate_asc">Rate: Low to High</option>
                        <option value="rate_desc">Rate: High to Low</option>
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Freelancers Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {isLoading ? (
              <div className="col-span-full py-20 text-center text-surface-500">Loading freelancers...</div>
            ) : freelancers.length > 0 ? (
              freelancers.map((freelancer, index) => {
                // Ensure scores are numbers before calling toFixed
                const displayScore = typeof freelancer.reputationScore === 'number' 
                  ? freelancer.reputationScore.toFixed(1) 
                  : '0.0';

                return (
                  <motion.div
                    key={freelancer._id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.05, duration: 0.2 }}
                    className="bg-white rounded-2xl p-6 border border-surface-200 shadow-sm hover:shadow-xl hover:border-primary-300 transition-all duration-300 group text-center"
                  >
                    <div className="relative inline-block mb-4">
                      <div className="w-20 h-20 rounded-full gradient-primary flex items-center justify-center text-white font-bold text-2xl mx-auto shadow-md">
                        {freelancer.userId?.avatar ? (
                          <img src={freelancer.userId.avatar} className="w-full h-full rounded-full object-cover" alt="" />
                        ) : (
                          freelancer.userId?.name?.charAt(0) || 'U'
                        )}
                      </div>
                      {freelancer.isVerified && (
                        <div className="absolute bottom-0 right-0 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow-sm">
                          <HiOutlineBadgeCheck className="w-5 h-5 text-blue-500" />
                        </div>
                      )}
                    </div>
                    
                    <h3 className="font-bold text-lg text-surface-900 group-hover:text-primary-600 transition-colors">
                      {freelancer.userId?.name}
                    </h3>
                    <p className="text-primary-600 text-sm font-medium mb-3">
                      {freelancer.title || 'Freelancer'}
                    </p>

                    <div className="flex items-center justify-center gap-4 text-sm text-surface-600 mb-4">
                      <div className="flex items-center gap-1">
                        <HiOutlineStar className="w-4 h-4 text-amber-400 fill-amber-400" />
                        <span className="font-semibold">{displayScore}</span>
                        <span className="text-surface-400 text-xs">({freelancer.totalReviews || 0})</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="font-semibold text-surface-900">₹{freelancer.hourlyRate}</span>/hr
                      </div>
                    </div>

                    <div className="flex flex-wrap justify-center gap-1 mb-6">
                      {freelancer.skills?.slice(0, 3).map(skill => (
                        <span key={skill.name} className="px-2.5 py-1 bg-surface-100 text-surface-700 rounded-lg text-xs font-medium">
                          {skill.name}
                        </span>
                      ))}
                      {freelancer.skills?.length > 3 && (
                        <span className="px-2.5 py-1 bg-surface-50 text-surface-500 rounded-lg text-xs font-medium border border-surface-200">
                          +{freelancer.skills.length - 3}
                        </span>
                      )}
                    </div>

                    <Link 
                      to={`/profile/${freelancer.userId?._id}`}
                      className="block w-full py-2.5 bg-surface-50 text-primary-600 font-semibold border border-primary-100 rounded-xl hover:bg-primary-50 hover:border-primary-200 transition shadow-sm"
                    >
                      View Profile
                    </Link>
                  </motion.div>
                );
              })
            ) : (
              <div className="col-span-full py-20 text-center">
                <HiOutlineBriefcase className="w-16 h-16 text-surface-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-surface-800 mb-2">No freelancers found</h3>
                <p className="text-surface-500">Try adjusting your search criteria or clear filters.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default Freelancers;
