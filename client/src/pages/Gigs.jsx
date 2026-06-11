import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { HiOutlineSearch, HiOutlineBriefcase, HiOutlineClock, HiOutlineLocationMarker, HiOutlineCurrencyRupee, HiOutlineFilter, HiOutlineX } from 'react-icons/hi';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import PageTransition from '../components/PageTransition';
import { apiServices } from '../services/apiServices';
import { Link } from 'react-router-dom';
import { useSocket } from '../hooks/useSocket';

const CATEGORIES = ['All', 'Web Development', 'Mobile App', 'Design', 'Data Science', 'Content Writing', 'DevOps'];

const Gigs = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showFilters, setShowFilters] = useState(false);
  
  // Filter state
  const [city, setCity] = useState('');
  const [skills, setSkills] = useState('');
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [projectType, setProjectType] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  
  const queryClient = useQueryClient();
  const socket = useSocket();

  useEffect(() => {
    if (socket) {
      socket.on('new_gig', () => {
        queryClient.invalidateQueries({ queryKey: ['gigs'] });
      });
      return () => {
        socket.off('new_gig');
      };
    }
  }, [socket, queryClient]);

  const { data: searchData, isLoading } = useQuery({
    queryKey: ['gigs', searchTerm, selectedCategory, city, skills, budgetMin, budgetMax, projectType, sortBy],
    queryFn: async () => {
      const params = { limit: 20, sort: sortBy };
      if (searchTerm) params.q = searchTerm;
      if (selectedCategory !== 'All') params.skills = selectedCategory;
      if (city) params.city = city;
      if (skills) params.skills = skills;
      if (budgetMin) params.budgetMin = budgetMin;
      if (budgetMax) params.budgetMax = budgetMax;
      if (projectType) params.projectType = projectType;
      const res = await apiServices.searchGigs(params);
      return res.data.data.data;
    }
  });

  const gigs = searchData || [];

  const clearFilters = () => {
    setCity('');
    setSkills('');
    setBudgetMin('');
    setBudgetMax('');
    setProjectType('');
    setSortBy('newest');
  };

  const hasActiveFilters = city || skills || budgetMin || budgetMax || projectType || sortBy !== 'newest';

  return (
    <PageTransition variant="fade">
      <div className="min-h-screen bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Header & Search */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-surface-900 mb-2">Find Freelance Jobs</h1>
            <p className="text-surface-600 mb-6">Browse the latest gigs and projects matching your skills.</p>
            
            <div className="flex flex-col md:flex-row gap-4">
              <div className="relative flex-1">
                <HiOutlineSearch className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-surface-400" />
                <input
                  type="text"
                  placeholder="Search by title or skill..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none shadow-sm transition"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl font-medium transition border ${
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

            {/* Category pills */}
            <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 hide-scrollbar mt-4">
              {CATEGORIES.map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`whitespace-nowrap px-4 py-2.5 rounded-xl text-sm font-medium transition ${
                    selectedCategory === cat 
                      ? 'gradient-primary text-white shadow-md' 
                      : 'bg-white text-surface-600 border border-surface-200 hover:border-primary-300'
                  }`}
                >
                  {cat}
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
                className="overflow-hidden mb-6"
              >
                <div className="bg-white rounded-2xl border border-surface-200 shadow-sm p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-bold text-surface-900">Search Filters</h3>
                    <button onClick={clearFilters} className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                      Clear All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Location</label>
                      <div className="relative">
                        <HiOutlineLocationMarker className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400" />
                        <input
                          type="text"
                          placeholder="City name..."
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full pl-9 pr-3 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Skills</label>
                      <input
                        type="text"
                        placeholder="React, Node.js..."
                        value={skills}
                        onChange={(e) => setSkills(e.target.value)}
                        className="w-full px-3 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Budget Range (₹)</label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          placeholder="Min"
                          value={budgetMin}
                          onChange={(e) => setBudgetMin(e.target.value)}
                          className="w-1/2 px-3 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                        />
                        <input
                          type="number"
                          placeholder="Max"
                          value={budgetMax}
                          onChange={(e) => setBudgetMax(e.target.value)}
                          className="w-1/2 px-3 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-surface-700 mb-1">Project Type</label>
                      <select
                        value={projectType}
                        onChange={(e) => setProjectType(e.target.value)}
                        className="w-full px-3 py-2.5 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm transition bg-white"
                      >
                        <option value="">All Types</option>
                        <option value="fixed">Fixed Price</option>
                        <option value="hourly">Hourly</option>
                      </select>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-surface-100 flex items-center gap-4">
                    <label className="text-sm font-medium text-surface-700">Sort by:</label>
                    <select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      className="px-3 py-2 border border-surface-200 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none text-sm bg-white"
                    >
                      <option value="newest">Newest First</option>
                      <option value="budget_asc">Budget: Low to High</option>
                      <option value="budget_desc">Budget: High to Low</option>
                    </select>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Gigs Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {isLoading ? (
              <div className="col-span-full py-20 text-center text-surface-500">Loading gigs...</div>
            ) : gigs.length > 0 ? (
              gigs.map((gig, index) => (
                <motion.div
                  key={gig._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1, duration: 0.3 }}
                  className="bg-white rounded-2xl p-6 border border-surface-200 shadow-sm hover:shadow-xl hover:border-primary-300 transition-all duration-300 group flex flex-col"
                >
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-surface-900 group-hover:text-primary-600 transition-colors mb-1">
                        {gig.title}
                      </h3>
                      <p className="text-sm font-medium text-surface-500">
                        {gig.clientId?.name}
                      </p>
                    </div>
                    <span className="px-3 py-1 bg-surface-100 text-surface-600 rounded-full text-xs font-semibold whitespace-nowrap">
                      {new Date(gig.createdAt).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="text-surface-600 text-sm mb-6 flex-grow line-clamp-2">
                    {gig.description}
                  </p>

                  <div className="flex flex-wrap gap-2 mb-6">
                    {gig.requiredSkills?.map(skill => (
                      <span key={skill} className="px-3 py-1 bg-primary-50 text-primary-700 rounded-lg text-xs font-medium">
                        {skill}
                      </span>
                    ))}
                  </div>

                  <div className="pt-4 border-t border-surface-100 flex flex-wrap gap-4 items-center justify-between mt-auto">
                    <div className="flex items-center gap-4 text-sm text-surface-600">
                      <div className="flex items-center gap-1">
                        <HiOutlineCurrencyRupee className="w-5 h-5 text-primary-500" />
                        <span className="font-semibold text-surface-900">₹{gig.budgetMin} - ₹{gig.budgetMax}</span>
                      </div>
                      {gig.location?.city && (
                        <div className="flex items-center gap-1">
                          <HiOutlineLocationMarker className="w-4 h-4" />
                          {gig.location.city}
                        </div>
                      )}
                    </div>
                    
                    <Link to={`/gigs/${gig._id}`} className="px-5 py-2 bg-white text-primary-600 font-semibold border border-primary-200 rounded-xl hover:bg-primary-50 transition shadow-sm">
                      Apply Now
                    </Link>
                  </div>
                </motion.div>
              ))
            ) : (
              <div className="col-span-full py-20 text-center">
                <HiOutlineBriefcase className="w-16 h-16 text-surface-300 mx-auto mb-4" />
                <h3 className="text-xl font-semibold text-surface-800 mb-2">No gigs found</h3>
                <p className="text-surface-500">Try adjusting your search or category filter.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
};

export default Gigs;
