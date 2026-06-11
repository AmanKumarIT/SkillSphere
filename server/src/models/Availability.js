const mongoose = require('mongoose');

const slotSchema = new mongoose.Schema({
  startDate: { type: Date, required: true },
  endDate: { type: Date, required: true },
  status: {
    type: String,
    enum: ['available', 'busy'],
    default: 'available',
  },
  gigId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Gig',
  },
});

const availabilitySchema = new mongoose.Schema(
  {
    freelancerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    slots: [slotSchema],
  },
  {
    timestamps: true,
  }
);

availabilitySchema.index({ freelancerId: 1 });

const Availability = mongoose.model('Availability', availabilitySchema);

module.exports = Availability;
