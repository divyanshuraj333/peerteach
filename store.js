import {
  STARTING_CREDITS,
  MAX_ACTIVE_BOOKINGS,
  TWO_HOURS_MS,
  SEVEN_DAYS_MS,
  createInitialState,
} from './data.js';

const STORAGE_KEY = 'peerteach_skillswap_v1';

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createInitialState();
      saveState(fresh);
      return fresh;
    }
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.users) || !Array.isArray(parsed.offers)) {
      const fresh = createInitialState();
      saveState(fresh);
      return fresh;
    }
    return parsed;
  } catch {
    const fresh = createInitialState();
    saveState(fresh);
    return fresh;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetState() {
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

export function getUserById(state, userId) {
  return state.users.find((u) => u.id === userId) || null;
}

export function getOfferById(state, offerId) {
  return state.offers.find((o) => o.id === offerId) || null;
}

export function getUserLedger(state, userId) {
  return state.ledger
    .filter((entry) => entry.userId === userId)
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
}

export function getUserBalance(state, userId) {
  const ledgerNet = state.ledger
    .filter((entry) => entry.userId === userId)
    .reduce((sum, entry) => sum + entry.amount, 0);
  return STARTING_CREDITS + ledgerNet;
}

export function getOfferAverageRating(offer) {
  if (!offer.ratings || offer.ratings.length === 0) {
    return { avg: 0, count: 0 };
  }
  const sum = offer.ratings.reduce((a, b) => a + b, 0);
  return {
    avg: Number((sum / offer.ratings.length).toFixed(1)),
    count: offer.ratings.length,
  };
}

export function getOpenSlots(offer, nowMs = Date.now()) {
  return offer.slots
    .filter((slot) => slot.bookedBy === null && Date.parse(slot.startTime) > nowMs)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));
}

export function computeCancelRefund(booking, nowMs = Date.now()) {
  const startMs = Date.parse(booking.startTime);
  const msRemaining = startMs - nowMs;
  if (msRemaining >= TWO_HOURS_MS) {
    return { refund: booking.cost, rateLabel: '100% refund (2+ hours before start)' };
  }
  return {
    refund: Math.floor(booking.cost * 0.5),
    rateLabel: '50% refund rounded down (less than 2 hours before start)',
  };
}

export function bookSession(state, { offerId, slotId, nowMs = Date.now() }) {
  const learnerId = state.currentUserId;
  const offer = getOfferById(state, offerId);
  if (!offer) {
    return { ok: false, error: 'Skill offer not found.' };
  }

  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own skill offer.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot does not exist.' };
  }

  if (slot.bookedBy !== null) {
    return { ok: false, error: 'This time slot is already taken.' };
  }

  const slotStartMs = Date.parse(slot.startTime);
  if (slotStartMs <= nowMs) {
    return { ok: false, error: 'Cannot book a slot in the past.' };
  }

  if (slotStartMs > nowMs + SEVEN_DAYS_MS) {
    return { ok: false, error: 'Slots can only be booked within the next 7 days.' };
  }

  const balance = getUserBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Not enough credits. This session costs ${offer.cost} credits, and your balance is ${balance}.`,
    };
  }

  const activeBookings = state.bookings.filter(
    (b) => b.learnerId === learnerId && b.status === 'Booked'
  );
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `You already have ${MAX_ACTIVE_BOOKINGS} active bookings. Complete or cancel one before booking another.`,
    };
  }

  const newStart = slotStartMs;
  const newEnd = slotStartMs + offer.durationMins * 60 * 1000;

  for (const existing of activeBookings) {
    const exStart = Date.parse(existing.startTime);
    const exEnd = exStart + existing.durationMins * 60 * 1000;
    if (newStart < exEnd && exStart < newEnd) {
      const otherOffer = getOfferById(state, existing.offerId);
      const otherTitle = otherOffer ? otherOffer.title : existing.id;
      return {
        ok: false,
        error: `Overlapping session: conflicts with "${otherTitle}" (${existing.id}).`,
      };
    }
  }

  // All validations passed -> commit booking
  const bookingId = `BK-${state.nextBookingSeq}`;
  state.nextBookingSeq += 1;
  slot.bookedBy = learnerId;

  const mentor = getUserById(state, offer.mentorId);
  const booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    learnerId,
    mentorId: offer.mentorId,
    startTime: slot.startTime,
    durationMins: offer.durationMins,
    cost: offer.cost,
    status: 'Booked',
    ratingGiven: null,
    createdAt: new Date(nowMs).toISOString(),
  };

  state.bookings.push(booking);
  state.ledger.push({
    id: `LED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: learnerId,
    type: 'Booking',
    amount: -offer.cost,
    bookingId,
    description: `Booked "${offer.title}" with ${mentor ? mentor.name : 'Mentor'}`,
    timestamp: new Date(nowMs).toISOString(),
  });

  saveState(state);
  return { ok: true, booking };
}

export function cancelBooking(state, { bookingId, nowMs = Date.now() }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== state.currentUserId) {
    return { ok: false, error: 'You can only cancel your own bookings.' };
  }
  if (booking.status !== 'Booked') {
    return { ok: false, error: `Cannot cancel a session that is already ${booking.status}.` };
  }

  const { refund, rateLabel } = computeCancelRefund(booking, nowMs);
  booking.status = 'Cancelled';

  // Free up the slot
  const offer = getOfferById(state, booking.offerId);
  if (offer) {
    const slot = offer.slots.find((s) => s.id === booking.slotId);
    if (slot) {
      slot.bookedBy = null;
    }
  }

  state.ledger.push({
    id: `LED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: booking.learnerId,
    type: 'Refund',
    amount: refund,
    bookingId: booking.id,
    description: `Cancelled "${offer ? offer.title : booking.id}" (${rateLabel})`,
    timestamp: new Date(nowMs).toISOString(),
  });

  saveState(state);
  return { ok: true, refund, rateLabel };
}

export function rateBooking(state, { bookingId, rating }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.learnerId !== state.currentUserId) {
    return { ok: false, error: 'You can only rate your own sessions.' };
  }
  if (booking.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a session after it is Completed.' };
  }
  if (booking.ratingGiven !== null) {
    return { ok: false, error: 'You have already rated this session.' };
  }
  const numericRating = Number(rating);
  if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return { ok: false, error: 'Rating must be between 1 and 5.' };
  }

  const offer = getOfferById(state, booking.offerId);
  if (!offer) {
    return { ok: false, error: 'Associated skill offer not found.' };
  }

  booking.ratingGiven = numericRating;
  offer.ratings.push(numericRating);
  saveState(state);
  return { ok: true };
}

export function completeBooking(state, { bookingId, nowMs = Date.now() }) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (booking.mentorId !== state.currentUserId) {
    return { ok: false, error: 'Only the mentor of this offer can mark it Completed.' };
  }
  if (booking.status === 'Cancelled') {
    return { ok: false, error: 'Cannot complete a Cancelled session.' };
  }
  if (booking.status === 'Completed') {
    return { ok: false, error: 'This session is already Completed.' };
  }
  if (Date.parse(booking.startTime) > nowMs) {
    return {
      ok: false,
      error: 'Cannot mark Completed before the session start time has passed.',
    };
  }

  booking.status = 'Completed';
  const offer = getOfferById(state, booking.offerId);
  const learner = getUserById(state, booking.learnerId);

  state.ledger.push({
    id: `LED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: booking.mentorId,
    type: 'Earning',
    amount: booking.cost,
    bookingId: booking.id,
    description: `Completed "${offer ? offer.title : booking.id}" for ${
      learner ? learner.name : 'Learner'
    }`,
    timestamp: new Date(nowMs).toISOString(),
  });

  saveState(state);
  return { ok: true, earned: booking.cost };
}

export function createOffer(
  state,
  { title, category, level, durationMins, cost, description, slotIsoList, nowMs = Date.now() }
) {
  const cleanTitle = (title || '').trim();
  const cleanDesc = (description || '').trim();
  const validCategories = ['Coding', 'Design', 'Languages', 'Music', 'Academics', 'Productivity'];
  const validLevels = ['Beginner', 'Intermediate', 'Advanced'];
  const numDuration = Number(durationMins);
  const numCost = Number(cost);

  if (cleanTitle.length < 3) {
    return { ok: false, error: 'Skill title must be at least 3 characters.' };
  }
  if (!validCategories.includes(category)) {
    return { ok: false, error: 'Please select a valid category.' };
  }
  if (!validLevels.includes(level)) {
    return { ok: false, error: 'Please select a valid level.' };
  }
  if (![30, 45, 60, 90].includes(numDuration)) {
    return { ok: false, error: 'Duration must be 30, 45, 60, or 90 minutes.' };
  }
  if (!Number.isInteger(numCost) || numCost < 1 || numCost > 5) {
    return { ok: false, error: 'Credit cost must be a whole number from 1 to 5.' };
  }
  if (cleanDesc.length < 10) {
    return { ok: false, error: 'Description must be at least 10 characters.' };
  }
  if (!Array.isArray(slotIsoList) || slotIsoList.length === 0) {
    return { ok: false, error: 'Please add at least one future time slot.' };
  }

  const slots = [];
  for (const iso of slotIsoList) {
    const ms = Date.parse(iso);
    if (Number.isNaN(ms) || ms <= nowMs) {
      return { ok: false, error: 'All time slots must be in the future.' };
    }
    if (ms > nowMs + SEVEN_DAYS_MS) {
      return { ok: false, error: 'All time slots must be within the next 7 days.' };
    }
    slots.push({
      id: `sl-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      startTime: new Date(ms).toISOString(),
      bookedBy: null,
    });
  }

  const newOffer = {
    id: `off-${Date.now()}`,
    title: cleanTitle,
    mentorId: state.currentUserId,
    category,
    level,
    durationMins: numDuration,
    cost: numCost,
    description: cleanDesc,
    ratings: [],
    slots,
  };

  state.offers.unshift(newOffer);
  saveState(state);
  return { ok: true, offer: newOffer };
}

export function addCredits(state, { amount, label = 'Wallet Top-Up', nowMs = Date.now() }) {
  const numAmount = Number(amount);
  if (!Number.isInteger(numAmount) || numAmount < 1 || numAmount > 50) {
    return { ok: false, error: 'Please enter a whole credit amount between 1 and 50.' };
  }

  const user = getUserById(state, state.currentUserId);
  const topupId = `TOP-${Math.floor(1000 + Math.random() * 9000)}`;

  state.ledger.push({
    id: `LED-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userId: state.currentUserId,
    type: 'Top-Up',
    amount: numAmount,
    bookingId: topupId,
    description: `${label} (+${numAmount} credit${numAmount === 1 ? '' : 's'}) for ${
      user ? user.name : 'Member'
    }`,
    timestamp: new Date(nowMs).toISOString(),
  });

  saveState(state);
  return { ok: true, added: numAmount, newBalance: getUserBalance(state, state.currentUserId) };
}
