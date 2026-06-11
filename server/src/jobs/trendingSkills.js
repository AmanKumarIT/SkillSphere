const cron = require('node-cron');
const Gig = require('../models/Gig');
const TrendingSkill = require('../models/TrendingSkill');
const logger = require('../utils/logger');

/**
 * Trending Skills Job — runs daily at midnight
 * Aggregates skills from gigs created in the last 30 days
 */
const trendingSkillsJob = () => {
  cron.schedule('0 0 * * *', async () => {
    try {
      logger.info('Running trending skills cron job...');

      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const skillCounts = await Gig.aggregate([
        { $match: { createdAt: { $gte: thirtyDaysAgo } } },
        { $unwind: '$requiredSkills' },
        { $group: { _id: '$requiredSkills', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]);

      // Clear old and upsert new
      await TrendingSkill.deleteMany({});
      for (const skill of skillCounts) {
        await TrendingSkill.findOneAndUpdate(
          { name: skill._id },
          { name: skill._id, count: skill.count, computedAt: new Date() },
          { upsert: true }
        );
      }

      logger.info(`Trending skills updated: ${skillCounts.length} skills.`);
    } catch (error) {
      logger.error('Trending skills cron error:', error.message);
    }
  });
};

module.exports = trendingSkillsJob;
