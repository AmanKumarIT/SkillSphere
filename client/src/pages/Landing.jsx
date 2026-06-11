import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { searchService } from '../services/apiServices';
import { HiOutlineLightningBolt, HiOutlineShieldCheck, HiOutlineCash, HiOutlineChatAlt2, HiOutlineChartBar, HiOutlineStar } from 'react-icons/hi';
import PageTransition from '../components/PageTransition';
import { motion } from 'framer-motion';

const features = [
  { icon: HiOutlineLightningBolt, title: 'AI-Powered Matching', desc: 'Our AI matches you with the perfect freelancers using semantic skill analysis.' },
  { icon: HiOutlineShieldCheck, title: 'Secure Escrow', desc: 'Payments held safely in escrow until milestones are approved.' },
  { icon: HiOutlineChatAlt2, title: 'Real-Time Chat', desc: 'Collaborate seamlessly with built-in messaging and file sharing.' },
  { icon: HiOutlineCash, title: 'Milestone Payments', desc: 'Pay per milestone, not upfront. Fair for everyone.' },
  { icon: HiOutlineChartBar, title: 'Analytics Dashboard', desc: 'Track your performance, earnings, and growth over time.' },
  { icon: HiOutlineStar, title: 'Smart Reputation', desc: 'Weighted review system that rewards consistency and quality.' },
];

const Landing = () => {
  const { data: trendingData } = useQuery({
    queryKey: ['trending-skills'],
    queryFn: () => searchService.getTrendingSkills(),
  });

  const trendingSkills = trendingData?.data?.data?.skills || [];

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900" />
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4wNSkiLz48L3N2Zz4=')] opacity-50" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 md:py-36">
          <PageTransition variant="slideUp" className="text-center">
            <div className="inline-flex items-center gap-2 bg-white/10 text-white/90 px-4 py-2 rounded-full text-sm font-medium mb-6 backdrop-blur-sm">
              <HiOutlineLightningBolt className="w-4 h-4" />
              AI-Powered Freelance Marketplace
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight">
              Find the Perfect
              <span className="block bg-gradient-to-r from-accent-400 to-emerald-300 bg-clip-text text-transparent">
                Local Talent
              </span>
            </h1>
            <p className="mt-6 text-lg md:text-xl text-white/80 max-w-2xl mx-auto">
              SkillSphere connects clients with verified local freelancers. AI matching,
              secure payments, and real-time collaboration — all in one platform.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link to="/register" className="w-full sm:w-auto gradient-accent text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:opacity-90 transition shadow-xl shadow-accent-500/25">
                Get Started Free
              </Link>
              <Link to="/gigs" className="w-full sm:w-auto bg-white/10 backdrop-blur-sm text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:bg-white/20 transition border border-white/20">
                Browse Gigs
              </Link>
            </div>
          </PageTransition>
        </div>
        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 right-0">
          <svg viewBox="0 0 1440 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M0 120L60 105C120 90 240 60 360 52.5C480 45 600 60 720 67.5C840 75 960 75 1080 67.5C1200 60 1320 45 1380 37.5L1440 30V120H1380C1320 120 1200 120 1080 120C960 120 840 120 720 120C600 120 480 120 360 120C240 120 120 120 60 120H0Z" fill="#f8fafc"/>
          </svg>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-20 bg-surface-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageTransition variant="fade">
            <div className="text-center mb-16">
              <h2 className="text-3xl md:text-4xl font-bold text-surface-900">
                Everything you need to succeed
              </h2>
              <p className="mt-4 text-lg text-surface-600 max-w-2xl mx-auto">
                From posting gigs to getting paid — we've built every tool you need.
              </p>
            </div>
          </PageTransition>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <motion.div 
                key={i} 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.4, delay: i * 0.1 }}
                className="group bg-white rounded-2xl p-6 shadow-sm border border-surface-100 hover:shadow-xl hover:border-primary-200 hover:-translate-y-1 transition-all duration-300"
              >
                <div className="w-12 h-12 rounded-xl gradient-primary flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <f.icon className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-surface-900 mb-2">{f.title}</h3>
                <p className="text-surface-600">{f.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Skills */}
      {trendingSkills.length > 0 && (
        <section className="py-16 bg-white">
          <PageTransition variant="slideUp">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <h2 className="text-2xl font-bold text-surface-900 mb-6 text-center">🔥 Trending Skills</h2>
              <div className="flex flex-wrap justify-center gap-3">
                {trendingSkills.map((s, i) => (
                  <span key={i} className="px-4 py-2 bg-primary-50 text-primary-700 rounded-full text-sm font-medium hover:bg-primary-100 transition cursor-pointer">
                    {s.name} <span className="text-primary-400 ml-1">({s.count})</span>
                  </span>
                ))}
              </div>
            </div>
          </PageTransition>
        </section>
      )}

      {/* CTA */}
      <section className="py-20 bg-surface-900">
        <PageTransition variant="scale">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              Ready to start your journey?
            </h2>
            <p className="text-surface-400 text-lg mb-8">
              Join thousands of freelancers and clients already using SkillSphere.
            </p>
            <Link to="/register" className="inline-block gradient-primary text-white px-8 py-3.5 rounded-xl font-semibold text-lg hover:opacity-90 transition shadow-xl shadow-primary-500/25">
              Create Free Account
            </Link>
          </div>
        </PageTransition>
      </section>

      {/* Footer */}
      <footer className="bg-surface-950 text-surface-400 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 gradient-primary rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">SS</span>
              </div>
              <span className="text-lg font-bold text-white">SkillSphere</span>
            </div>
            <p className="text-sm">© 2026 SkillSphere. Built for the Nayoda Full Stack Internship.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
