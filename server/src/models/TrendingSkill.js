const mongoose = require('mongoose');

const trendingSkillSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
    },
    count: {
      type: Number,
      default: 0,
    },
    computedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

const TrendingSkill = mongoose.model('TrendingSkill', trendingSkillSchema);

module.exports = TrendingSkill;
