require('dotenv').config({ path: require('path').resolve(__dirname, '../../../.env') });
const mongoose = require('mongoose');
const User = require('../models/User');
const logger = require('../utils/logger');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    logger.info('Connected to MongoDB for admin seeding.');

    const existing = await User.findOne({ email: process.env.ADMIN_EMAIL });
    if (existing) {
      logger.info('Admin user already exists. Skipping seed.');
      process.exit(0);
    }

    const admin = await User.create({
      name: process.env.ADMIN_NAME || 'Admin',
      email: process.env.ADMIN_EMAIL || 'admin@skillsphere.com',
      passwordHash: process.env.ADMIN_PASSWORD || 'Admin@12345',
      role: 'admin',
      isVerified: true,
    });

    logger.info(`Admin created: ${admin.email}`);
    process.exit(0);
  } catch (error) {
    logger.error('Admin seed error:', error.message);
    process.exit(1);
  }
};

seedAdmin();
