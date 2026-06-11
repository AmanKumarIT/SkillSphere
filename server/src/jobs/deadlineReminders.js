const cron = require('node-cron');
const Gig = require('../models/Gig');
const MilestoneProgress = require('../models/MilestoneProgress');
const { createNotification } = require('../services/notificationService');
const logger = require('../utils/logger');

/**
 * Deadline Reminders Job — runs daily at 8 AM
 * Finds milestones due in 3 days or 1 day and notifies freelancers
 */
const deadlineRemindersJob = (io) => {
  cron.schedule('0 8 * * *', async () => {
    try {
      logger.info('Running deadline reminders cron job...');

      const now = new Date();
      const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      const oneDayFromNow = new Date(now.getTime() + 1 * 24 * 60 * 60 * 1000);

      // Find gigs with milestones due in 3 days or 1 day
      const gigs = await Gig.find({
        status: 'In Progress',
        'milestones.dueDate': {
          $in: [
            { $gte: new Date(threeDaysFromNow.setHours(0, 0, 0, 0)), $lt: new Date(threeDaysFromNow.setHours(23, 59, 59, 999)) },
            { $gte: new Date(oneDayFromNow.setHours(0, 0, 0, 0)), $lt: new Date(oneDayFromNow.setHours(23, 59, 59, 999)) },
          ],
        },
      });

      // Alternative: query milestones approaching deadline
      const threeDayStart = new Date();
      threeDayStart.setDate(threeDayStart.getDate() + 3);
      threeDayStart.setHours(0, 0, 0, 0);
      const threeDayEnd = new Date(threeDayStart);
      threeDayEnd.setHours(23, 59, 59, 999);

      const oneDayStart = new Date();
      oneDayStart.setDate(oneDayStart.getDate() + 1);
      oneDayStart.setHours(0, 0, 0, 0);
      const oneDayEnd = new Date(oneDayStart);
      oneDayEnd.setHours(23, 59, 59, 999);

      const activeGigs = await Gig.find({ status: 'In Progress' });

      for (const gig of activeGigs) {
        for (const milestone of gig.milestones) {
          if (!milestone.dueDate) continue;
          if (milestone.status === 'Approved') continue;

          const dueDate = new Date(milestone.dueDate);
          const isThreeDays = dueDate >= threeDayStart && dueDate <= threeDayEnd;
          const isOneDay = dueDate >= oneDayStart && dueDate <= oneDayEnd;

          if (isThreeDays || isOneDay) {
            const daysLeft = isOneDay ? 1 : 3;

            if (gig.assignedFreelancer) {
              await createNotification(io, {
                userId: gig.assignedFreelancer,
                type: 'deadline_reminder',
                message: `Milestone "${milestone.name}" for "${gig.title}" is due in ${daysLeft} day(s).`,
                referenceId: gig._id,
                referenceType: 'Milestone',
              });
            }
          }
        }
      }

      logger.info('Deadline reminders sent.');
    } catch (error) {
      logger.error('Deadline reminders cron error:', error.message);
    }
  });
};

module.exports = deadlineRemindersJob;
