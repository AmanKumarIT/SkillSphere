const mongoose = require('mongoose');

const matchScoreSchema = new mongoose.Schema(
  {
    gigId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Gig',
      required: true,
    },
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    skillScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    ratingScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    locationScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
    },
    totalScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 1,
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

matchScoreSchema.index({ gigId: 1, totalScore: -1 });
matchScoreSchema.index({ gigId: 1, freelancerId: 1 }, { unique: true });

const MatchScore = mongoose.model('MatchScore', matchScoreSchema);

module.exports = MatchScore;
