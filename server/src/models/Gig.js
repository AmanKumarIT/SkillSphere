const mongoose = require('mongoose');

const milestoneSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  desc: { type: String, trim: true },
  dueDate: { type: Date },
  amount: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['Pending', 'In Progress', 'Submitted', 'Approved', 'Rejected'],
    default: 'Pending',
  },
});

const gigSchema = new mongoose.Schema(
  {
    clientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    title: {
      type: String,
      required: [true, 'Gig title is required'],
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: [true, 'Gig description is required'],
      trim: true,
      maxlength: 5000,
    },
    requiredSkills: [
      {
        type: String,
        trim: true,
      },
    ],
    budgetMin: {
      type: Number,
      required: true,
      min: 0,
    },
    budgetMax: {
      type: Number,
      required: true,
      min: 0,
    },
    deadline: {
      type: Date,
    },
    location: {
      city: { type: String, trim: true },
      pincode: { type: String, trim: true },
    },
    projectType: {
      type: String,
      enum: ['fixed', 'hourly'],
      required: true,
    },
    milestones: [milestoneSchema],
    attachments: [
      {
        type: String, // Cloudinary URLs
      },
    ],
    invitedFreelancers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    assignedFreelancer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    status: {
      type: String,
      enum: ['Draft', 'Open', 'In Progress', 'Completed', 'Cancelled', 'Disputed'],
      default: 'Draft',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
gigSchema.index({ clientId: 1 });
gigSchema.index({ status: 1 });
gigSchema.index({ requiredSkills: 1 });
gigSchema.index({ 'location.city': 1 });
gigSchema.index({ title: 'text', description: 'text' });

const Gig = mongoose.model('Gig', gigSchema);

module.exports = Gig;
