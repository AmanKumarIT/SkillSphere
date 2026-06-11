const mongoose = require('mongoose');

const freelancerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    skills: [
      {
        name: { type: String, required: true, trim: true },
        level: {
          type: String,
          enum: ['Beginner', 'Intermediate', 'Expert'],
          required: true,
        },
      },
    ],
    portfolio: [
      {
        title: { type: String, trim: true },
        desc: { type: String, trim: true },
        imageUrl: { type: String },
        tags: [{ type: String, trim: true }],
      },
    ],
    resumeUrl: {
      type: String,
    },
    certifications: [
      {
        name: { type: String, trim: true },
        org: { type: String, trim: true },
        year: { type: Number },
        url: { type: String },
      },
    ],
    experience: [
      {
        company: { type: String, trim: true },
        role: { type: String, trim: true },
        startDate: { type: Date },
        endDate: { type: Date }, // null means 'present'
        desc: { type: String, trim: true },
      },
    ],
    availability: {
      status: {
        type: String,
        enum: ['Available', 'Busy', 'On a Project'],
        default: 'Available',
      },
      availableFrom: { type: Date },
    },
    hourlyRate: {
      type: Number,
      min: 0,
    },
    milestoneRate: {
      type: Number,
      min: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    location: {
      city: { type: String, trim: true },
      pincode: { type: String, trim: true },
    },
    profileViews: {
      type: Number,
      default: 0,
    },
    reputationScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    averageRating: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for search/filter
freelancerProfileSchema.index({ userId: 1 });
freelancerProfileSchema.index({ 'skills.name': 1 });
freelancerProfileSchema.index({ 'location.city': 1 });
freelancerProfileSchema.index({ hourlyRate: 1 });

// Virtual: profile completion percentage
freelancerProfileSchema.virtual('completionPercent').get(function () {
  let score = 0;
  const total = 5;

  if (this.skills && this.skills.length > 0) score++;
  if (this.hourlyRate || this.milestoneRate) score++;
  if (this.portfolio && this.portfolio.length > 0) score++;
  if (this.bio) score++;
  if (this.experience && this.experience.length > 0) score++;

  return Math.round((score / total) * 100);
});

freelancerProfileSchema.set('toJSON', { virtuals: true });
freelancerProfileSchema.set('toObject', { virtuals: true });

const FreelancerProfile = mongoose.model(
  'FreelancerProfile',
  freelancerProfileSchema
);

module.exports = FreelancerProfile;
