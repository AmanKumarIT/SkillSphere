const Availability = require('../models/Availability');
const ApiError = require('../utils/ApiError');
const sendResponse = require('../utils/sendResponse');

/**
 * GET /api/availability/me
 */
const getMyAvailability = async (req, res, next) => {
  try {
    const availability = await Availability.findOne({ freelancerId: req.user.id });
    if (!availability) {
      return sendResponse(res, 200, true, 'No availability set.', { slots: [] });
    }
    sendResponse(res, 200, true, 'Availability fetched.', { slots: availability.slots });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/availability/:freelancerId
 */
const getAvailability = async (req, res, next) => {
  try {
    const availability = await Availability.findOne({ freelancerId: req.params.freelancerId });
    if (!availability) {
      return sendResponse(res, 200, true, 'No availability set.', { slots: [] });
    }
    sendResponse(res, 200, true, 'Availability fetched.', { slots: availability.slots });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/availability/slots
 */
const addSlot = async (req, res, next) => {
  try {
    const { startDate, endDate, status } = req.body;

    const availability = await Availability.findOneAndUpdate(
      { freelancerId: req.user.id },
      {
        $push: {
          slots: { startDate, endDate, status: status || 'available' },
        },
      },
      { upsert: true, new: true }
    );

    sendResponse(res, 201, true, 'Slot added.', { slots: availability.slots });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/availability/slots/:slotId
 */
const removeSlot = async (req, res, next) => {
  try {
    const availability = await Availability.findOne({ freelancerId: req.user.id });
    if (!availability) throw new ApiError(404, 'Availability not found.');

    availability.slots = availability.slots.filter(
      (s) => s._id.toString() !== req.params.slotId
    );
    await availability.save();

    sendResponse(res, 200, true, 'Slot removed.', { slots: availability.slots });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/availability/status/:freelancerId — Get current availability status
 */
const getStatus = async (req, res, next) => {
  try {
    const availability = await Availability.findOne({ freelancerId: req.params.freelancerId });
    if (!availability || !availability.slots.length) {
      return sendResponse(res, 200, true, 'Available.', { status: 'Available now' });
    }

    const now = new Date();
    const busySlot = availability.slots.find(
      (s) => s.status === 'busy' && s.startDate <= now && s.endDate >= now
    );

    if (busySlot) {
      return sendResponse(res, 200, true, 'Currently booked.', {
        status: 'Currently booked',
        availableFrom: busySlot.endDate,
      });
    }

    const nextBusy = availability.slots
      .filter((s) => s.status === 'busy' && s.startDate > now)
      .sort((a, b) => a.startDate - b.startDate)[0];

    if (nextBusy) {
      return sendResponse(res, 200, true, 'Available now.', {
        status: `Available now (busy from ${nextBusy.startDate.toISOString().split('T')[0]})`,
      });
    }

    sendResponse(res, 200, true, 'Available now.', { status: 'Available now' });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMyAvailability, getAvailability, addSlot, removeSlot, getStatus };
