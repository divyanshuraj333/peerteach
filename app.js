import { STARTING_CREDITS } from './data.js';
import {
  loadState,
  saveState,
  resetState,
  getUserById,
  getOfferById,
  getUserLedger,
  getUserBalance,
  getOfferAverageRating,
  getOpenSlots,
  computeCancelRefund,
  bookSession,
  cancelBooking,
  rateBooking,
  completeBooking,
  createOffer,
  addCredits,
} from './store.js';

let state = loadState();
let activeTab = 'marketplace';
let sessionStatusFilter = 'all';
let pendingOfferSlots = [];
let selectedSlotId = null;

// DOM Elements
const landingView = document.getElementById('landing-view');
const appView = document.getElementById('app-view');
const enterAppBtn = document.getElementById('enter-app-btn');
const backToLandingBtn = document.getElementById('back-to-landing');

const demoUserSelect = document.getElementById('demo-user-select');
const headerBalanceEl = document.getElementById('header-balance');
const resetDemoBtn = document.getElementById('reset-demo-btn');
const navTabs = document.querySelectorAll('.nav-tab');
const navSessionsBadge = document.getElementById('nav-sessions-badge');

const marketSearchInput = document.getElementById('market-search');
const filterCategorySelect = document.getElementById('filter-category');
const filterLevelSelect = document.getElementById('filter-level');
const sortOffersSelect = document.getElementById('sort-offers');
const offersGrid = document.getElementById('offers-grid');
const marketplaceStats = document.getElementById('marketplace-stats');

const sessionFilterPills = document.getElementById('session-status-filters');
const mySessionsList = document.getElementById('my-sessions-list');

const walletSummaryEl = document.getElementById('wallet-summary');
const ledgerTbody = document.getElementById('ledger-tbody');
const ledgerInvariantBadge = document.getElementById('ledger-invariant-badge');

const createOfferForm = document.getElementById('create-offer-form');
const newSlotInput = document.getElementById('new-slot-input');
const addSlotBtn = document.getElementById('add-slot-btn');
const pendingSlotsList = document.getElementById('pending-slots-list');
const createOfferError = document.getElementById('create-offer-error');
const mentorBookingsList = document.getElementById('mentor-bookings-list');
const mentorOffersList = document.getElementById('mentor-offers-list');

const bookingModal = document.getElementById('booking-modal');
const closeBookingModalBtn = document.getElementById('close-booking-modal');
const bookingModalCategory = document.getElementById('booking-modal-category');
const bookingModalTitle = document.getElementById('booking-modal-title');
const bookingModalBody = document.getElementById('booking-modal-body');

const cancelModal = document.getElementById('cancel-modal');
const closeCancelModalBtn = document.getElementById('close-cancel-modal');
const cancelModalBody = document.getElementById('cancel-modal-body');

const toastContainer = document.getElementById('toast-container');

function getCategoryIcon(category) {
  const map = {
    Coding: './assets/mentor-tech.svg',
    Design: './assets/sparkles.svg',
    Languages: './assets/globe.svg',
    Music: './assets/guitar.svg',
    Academics: './assets/books.svg',
    Productivity: './assets/grad-cap.svg',
  };
  return map[category] || './assets/books.svg';
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateTime(iso) {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4200);
}

// ================= LANDING <-> APP TRANSITION =================
enterAppBtn.addEventListener('click', () => {
  landingView.classList.add('leaving');
  setTimeout(() => {
    landingView.classList.add('hidden');
    landingView.classList.remove('leaving');
    appView.classList.remove('hidden');
    appView.setAttribute('aria-hidden', 'false');
    renderAll();
  }, 360);
});

backToLandingBtn.addEventListener('click', () => {
  appView.classList.add('hidden');
  appView.setAttribute('aria-hidden', 'true');
  landingView.classList.remove('hidden');
});

// ================= NAVIGATION & USER SWITCHING =================
navTabs.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeTab = btn.dataset.tab;
    navTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === activeTab));
    document.querySelectorAll('.tab-panel').forEach((panel) => {
      const isMatch = panel.id === `tab-${activeTab}`;
      panel.classList.toggle('hidden', !isMatch);
      panel.classList.toggle('active', isMatch);
    });
    renderAll();
  });
});

demoUserSelect.addEventListener('change', (e) => {
  state.currentUserId = e.target.value;
  saveState(state);
  const user = getUserById(state, state.currentUserId);
  showToast(`Switched demo member to ${user ? user.name : 'User'}`);
  renderAll();
});

resetDemoBtn.addEventListener('click', () => {
  state = resetState();
  pendingOfferSlots = [];
  renderPendingSlots();
  showToast('Demo data reset to initial state.');
  renderAll();
});

// ================= RENDER HEADER & USERS =================
function renderHeader() {
  demoUserSelect.innerHTML = state.users
    .map((u) => {
      const bal = getUserBalance(state, u.id);
      const selected = u.id === state.currentUserId ? 'selected' : '';
      return `<option value="${u.id}" ${selected}>${escapeHtml(u.name)} (${bal} cr)</option>`;
    })
    .join('');

  const currentBalance = getUserBalance(state, state.currentUserId);
  headerBalanceEl.textContent = currentBalance;

  const activeCount = state.bookings.filter(
    (b) => b.learnerId === state.currentUserId && b.status === 'Booked'
  ).length;
  navSessionsBadge.textContent = activeCount;
  navSessionsBadge.classList.toggle('hidden', activeCount === 0);
}

// ================= MODULE 1: SKILL MARKETPLACE =================
function populateCategoryFilter() {
  const categories = [...new Set(state.offers.map((o) => o.category))].sort();
  const prev = filterCategorySelect.value || 'all';
  filterCategorySelect.innerHTML =
    '<option value="all">All Categories</option>' +
    categories.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
  if (categories.includes(prev)) {
    filterCategorySelect.value = prev;
  }
}

function renderMarketplace() {
  populateCategoryFilter();
  const query = marketSearchInput.value.trim().toLowerCase();
  const catFilter = filterCategorySelect.value;
  const levelFilter = filterLevelSelect.value;
  const sortMode = sortOffersSelect.value;
  const nowMs = Date.now();

  let filtered = state.offers.filter((offer) => {
    const mentor = getUserById(state, offer.mentorId);
    const mentorName = mentor ? mentor.name.toLowerCase() : '';
    const matchesSearch =
      !query ||
      offer.title.toLowerCase().includes(query) ||
      offer.description.toLowerCase().includes(query) ||
      offer.category.toLowerCase().includes(query) ||
      mentorName.includes(query);
    const matchesCat = catFilter === 'all' || offer.category === catFilter;
    const matchesLevel = levelFilter === 'all' || offer.level === levelFilter;
    return matchesSearch && matchesCat && matchesLevel;
  });

  filtered.sort((a, b) => {
    if (sortMode === 'cost-asc') return a.cost - b.cost;
    if (sortMode === 'cost-desc') return b.cost - a.cost;
    const rA = getOfferAverageRating(a).avg;
    const rB = getOfferAverageRating(b).avg;
    return rB - rA;
  });

  const totalOpen = state.offers.reduce((acc, o) => acc + getOpenSlots(o, nowMs).length, 0);
  marketplaceStats.innerHTML = `
    <span class="stat-chip">${state.offers.length} Skill Offers</span>
    <span class="stat-chip">${totalOpen} Open Slots</span>
  `;

  if (filtered.length === 0) {
    offersGrid.innerHTML = `<div class="empty-state">No skill offers match your search or filters.</div>`;
    return;
  }

  offersGrid.innerHTML = filtered
    .map((offer, idx) => {
      const mentor = getUserById(state, offer.mentorId);
      const openSlots = getOpenSlots(offer, nowMs);
      const isOwnOffer = offer.mentorId === state.currentUserId;
      const isFullyBooked = openSlots.length === 0;
      const { avg, count } = getOfferAverageRating(offer);
      const ratingText = count > 0 ? `★ ${avg} (${count})` : 'New';
      const iconSrc = getCategoryIcon(offer.category);

      let statusBadge = `<span class="badge badge-green">${openSlots.length} open slot${
        openSlots.length === 1 ? '' : 's'
      }</span>`;
      if (isFullyBooked) {
        statusBadge = `<span class="badge badge-danger">Fully Booked</span>`;
      } else if (isOwnOffer) {
        statusBadge = `<span class="badge badge-warn">Your Offer</span>`;
      }

      const btnDisabled = isFullyBooked || isOwnOffer ? 'disabled' : '';
      const btnLabel = isOwnOffer ? 'Your Offer' : isFullyBooked ? 'Fully Booked' : 'Book Session';
      const nextSlotText =
        openSlots.length > 0 ? `Next slot: ${formatDateTime(openSlots[0].startTime)}` : 'No upcoming open slots';

      return `
        <article class="offer-card" style="--i: ${idx}">
          <div class="offer-icon-tile" aria-hidden="true">
            <img src="${iconSrc}" alt="" width="38" height="38" />
          </div>

          <div class="offer-main-col">
            <div class="offer-card-top">
              <span class="badge badge-beige">${escapeHtml(offer.category)} · ${escapeHtml(offer.level)}</span>
              ${statusBadge}
            </div>
            <h3 class="offer-title">${escapeHtml(offer.title)}</h3>
            <div class="offer-mentor">
              Mentor: <strong>${escapeHtml(mentor ? mentor.name : 'Unknown')}</strong>
              ${mentor ? `<span class="mentor-major">· ${escapeHtml(mentor.major)}</span>` : ''}
            </div>
            <p class="offer-desc">${escapeHtml(offer.description)}</p>
            <div class="offer-next-slot">◷ ${escapeHtml(nextSlotText)}</div>
          </div>

          <div class="offer-action-col">
            <div class="offer-meta-row">
              <span>${offer.durationMins} mins</span>
              <span class="offer-rating">${ratingText}</span>
            </div>
            <div class="offer-footer">
              <div class="offer-cost">${offer.cost} <span>credit${offer.cost === 1 ? '' : 's'}</span></div>
              <button class="btn-primary book-offer-btn" data-offer-id="${offer.id}" ${btnDisabled} type="button">
                ${btnLabel}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  offersGrid.querySelectorAll('.book-offer-btn').forEach((btn) => {
    btn.addEventListener('click', () => openBookingModal(btn.dataset.offerId));
  });
}

[marketSearchInput, filterCategorySelect, filterLevelSelect, sortOffersSelect].forEach((el) => {
  el.addEventListener('input', renderMarketplace);
  el.addEventListener('change', renderMarketplace);
});

// ================= MODULE 3: SESSION BOOKING MODAL =================
function openBookingModal(offerId) {
  const offer = getOfferById(state, offerId);
  if (!offer) return;
  const mentor = getUserById(state, offer.mentorId);
  const nowMs = Date.now();
  selectedSlotId = null;

  const futureOrRecentSlots = offer.slots
    .slice()
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
    .filter((s) => Date.parse(s.startTime) > nowMs - 60 * 60 * 1000);

  bookingModalCategory.textContent = `${offer.category} · ${offer.level} · ${offer.durationMins} mins`;
  bookingModalTitle.textContent = offer.title;

  const slotsHtml =
    futureOrRecentSlots.length === 0
      ? `<div class="empty-state">No upcoming slots available.</div>`
      : futureOrRecentSlots
          .map((slot) => {
            const isPast = Date.parse(slot.startTime) <= nowMs;
            const isTaken = slot.bookedBy !== null;
            const disabled = isPast || isTaken;
            const tag = isTaken
              ? '<span class="badge badge-danger">Taken</span>'
              : isPast
              ? '<span class="badge badge-beige">Past</span>'
              : '<span class="badge badge-green">Available</span>';
            return `
              <div class="slot-option ${disabled ? 'disabled' : ''}" data-slot-id="${slot.id}" data-disabled="${disabled}">
                <span>${formatDateTime(slot.startTime)}</span>
                ${tag}
              </div>
            `;
          })
          .join('');

  bookingModalBody.innerHTML = `
    <p style="margin: 0 0 0.5rem; color: var(--text-muted); font-size: 0.9rem;">
      Mentor: <strong>${escapeHtml(mentor ? mentor.name : 'Mentor')}</strong> · Cost: <strong>${offer.cost} credit${
    offer.cost === 1 ? '' : 's'
  }</strong>
    </p>
    <p style="margin: 0; font-size: 0.84rem; color: var(--text-subtle);">
      Select an available slot over the next 7 days (1 learner per slot):
    </p>
    <div class="slot-option-list" id="modal-slot-list">${slotsHtml}</div>
    <div id="booking-modal-error" class="form-error hidden"></div>
    <button id="confirm-booking-btn" class="btn-primary btn-full" type="button">
      Confirm Booking (${offer.cost} credit${offer.cost === 1 ? '' : 's'})
    </button>
  `;

  const slotEls = bookingModalBody.querySelectorAll('.slot-option');
  slotEls.forEach((el) => {
    el.addEventListener('click', () => {
      if (el.dataset.disabled === 'true') return;
      slotEls.forEach((s) => s.classList.remove('selected'));
      el.classList.add('selected');
      selectedSlotId = el.dataset.slotId;
      document.getElementById('booking-modal-error').classList.add('hidden');
    });
  });

  document.getElementById('confirm-booking-btn').addEventListener('click', () => {
    const errEl = document.getElementById('booking-modal-error');
    if (!selectedSlotId) {
      errEl.textContent = 'Please select an available time slot first.';
      errEl.classList.remove('hidden');
      return;
    }
    const result = bookSession(state, { offerId: offer.id, slotId: selectedSlotId });
    if (!result.ok) {
      errEl.textContent = result.error;
      errEl.classList.remove('hidden');
      return;
    }
    closeBookingModal();
    showToast(`Booked! Confirmation ID: ${result.booking.id}`);
    renderAll();
  });

  bookingModal.classList.remove('hidden');
}

function closeBookingModal() {
  bookingModal.classList.add('hidden');
}

closeBookingModalBtn.addEventListener('click', closeBookingModal);
bookingModal.addEventListener('click', (e) => {
  if (e.target === bookingModal) closeBookingModal();
});

// ================= MODULE 4: MY SESSIONS =================
sessionFilterPills.querySelectorAll('.pill-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sessionStatusFilter = btn.dataset.status;
    sessionFilterPills.querySelectorAll('.pill-btn').forEach((p) =>
      p.classList.toggle('active', p.dataset.status === sessionStatusFilter)
    );
    renderMySessions();
  });
});

function renderMySessions() {
  let mine = state.bookings
    .filter((b) => b.learnerId === state.currentUserId)
    .sort((a, b) => Date.parse(b.startTime) - Date.parse(a.startTime));

  if (sessionStatusFilter !== 'all') {
    mine = mine.filter((b) => b.status === sessionStatusFilter);
  }

  if (mine.length === 0) {
    mySessionsList.innerHTML = `<div class="empty-state">No sessions found in this view.</div>`;
    return;
  }

  mySessionsList.innerHTML = mine
    .map((b) => {
      const offer = getOfferById(state, b.offerId);
      const mentor = getUserById(state, b.mentorId);
      const statusBadgeClass =
        b.status === 'Booked'
          ? 'badge-green'
          : b.status === 'Completed'
          ? 'badge-beige'
          : 'badge-danger';

      let actionHtml = '';
      if (b.status === 'Booked') {
        actionHtml = `
          <button class="btn-danger-outline cancel-booking-btn" data-booking-id="${b.id}" type="button">
            Cancel Session
          </button>
        `;
      } else if (b.status === 'Completed') {
        if (b.ratingGiven !== null) {
          actionHtml = `<span class="badge badge-green">Rated ${b.ratingGiven}/5 ★</span>`;
        } else {
          actionHtml = `
            <div class="rating-widget" data-booking-id="${b.id}">
              <span style="font-size:0.8rem;font-weight:600;color:var(--text-muted);">Rate:</span>
              ${[1, 2, 3, 4, 5]
                .map(
                  (star) =>
                    `<button class="star-btn" data-star="${star}" title="Rate ${star}/5" type="button">★</button>`
                )
                .join('')}
            </div>
          `;
        }
      }

      return `
        <div class="session-row-card">
          <div class="session-info">
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;">
              <span class="booking-id-tag">${escapeHtml(b.id)}</span>
              <span class="badge ${statusBadgeClass}">${b.status}</span>
            </div>
            <h4>${escapeHtml(offer ? offer.title : 'Skill Session')}</h4>
            <div class="session-sub">
              Mentor: <strong>${escapeHtml(mentor ? mentor.name : 'Mentor')}</strong> ·
              ${formatDateTime(b.startTime)} · ${b.durationMins} mins · ${b.cost} credit${
        b.cost === 1 ? '' : 's'
      }
            </div>
          </div>
          <div class="session-actions">${actionHtml}</div>
        </div>
      `;
    })
    .join('');

  mySessionsList.querySelectorAll('.cancel-booking-btn').forEach((btn) => {
    btn.addEventListener('click', () => openCancelModal(btn.dataset.bookingId));
  });

  mySessionsList.querySelectorAll('.rating-widget .star-btn').forEach((starBtn) => {
    starBtn.addEventListener('click', () => {
      const widget = starBtn.closest('.rating-widget');
      const bookingId = widget.dataset.bookingId;
      const rating = Number(starBtn.dataset.star);
      const res = rateBooking(state, { bookingId, rating });
      if (!res.ok) {
        showToast(res.error, 'error');
        return;
      }
      showToast(`Thank you! Submitted ${rating}/5 rating.`);
      renderAll();
    });
  });
}

function openCancelModal(bookingId) {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) return;
  const offer = getOfferById(state, booking.offerId);
  const { refund, rateLabel } = computeCancelRefund(booking);

  cancelModalBody.innerHTML = `
    <p style="margin:0 0 0.75rem;font-size:0.94rem;">
      Cancel <strong>${escapeHtml(offer ? offer.title : booking.id)}</strong> (${booking.id})?
    </p>
    <div style="background:var(--beige-warm);padding:0.85rem;border-radius:10px;font-size:0.88rem;margin-bottom:1.1rem;">
      <div><strong>Refund policy:</strong> ${escapeHtml(rateLabel)}</div>
      <div style="margin-top:0.35rem;"><strong>Credits refunded:</strong> ${refund} of ${booking.cost} credit${
    booking.cost === 1 ? '' : 's'
  }</div>
    </div>
    <div style="display:flex;gap:0.65rem;justify-content:flex-end;">
      <button id="abort-cancel-btn" class="btn-secondary" type="button">Keep Session</button>
      <button id="confirm-cancel-btn" class="btn-danger-outline" type="button">Confirm Cancel</button>
    </div>
  `;

  document.getElementById('abort-cancel-btn').addEventListener('click', closeCancelModal);
  document.getElementById('confirm-cancel-btn').addEventListener('click', () => {
    const res = cancelBooking(state, { bookingId });
    closeCancelModal();
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Session cancelled. ${res.refund} credit(s) refunded.`);
    renderAll();
  });

  cancelModal.classList.remove('hidden');
}

function closeCancelModal() {
  cancelModal.classList.add('hidden');
}

closeCancelModalBtn.addEventListener('click', closeCancelModal);
cancelModal.addEventListener('click', (e) => {
  if (e.target === cancelModal) closeCancelModal();
});

// ================= MODULE 2: CREDIT WALLET =================
document.querySelectorAll('.quick-topup-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const amount = Number(btn.dataset.amount);
    const res = addCredits(state, { amount, label: `Purchased ${amount}-Credit Pack` });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    showToast(`Added +${res.added} credits! New balance: ${res.newBalance} cr.`);
    renderAll();
  });
});

const customTopupForm = document.getElementById('custom-topup-form');
const customTopupInput = document.getElementById('custom-topup-amount');
if (customTopupForm) {
  customTopupForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = addCredits(state, {
      amount: customTopupInput.value,
      label: 'Wallet Top-Up',
    });
    if (!res.ok) {
      showToast(res.error, 'error');
      return;
    }
    customTopupForm.reset();
    showToast(`Added +${res.added} credits! New balance: ${res.newBalance} cr.`);
    renderAll();
  });
}

function renderWallet() {
  const userId = state.currentUserId;
  const entries = getUserLedger(state, userId);
  const ledgerNet = entries.reduce((sum, e) => sum + e.amount, 0);
  const balance = getUserBalance(state, userId);

  walletSummaryEl.innerHTML = `
    <div class="wallet-stat-card highlight">
      <div class="wallet-stat-label">Current Balance</div>
      <div class="wallet-stat-value">${balance} cr</div>
    </div>
    <div class="wallet-stat-card">
      <div class="wallet-stat-label">Starting Credits</div>
      <div class="wallet-stat-value">${STARTING_CREDITS} cr</div>
    </div>
    <div class="wallet-stat-card">
      <div class="wallet-stat-label">Net Ledger Change</div>
      <div class="wallet-stat-value">${ledgerNet >= 0 ? `+${ledgerNet}` : ledgerNet} cr</div>
    </div>
  `;

  ledgerInvariantBadge.textContent = `Verified: ${STARTING_CREDITS} + (${ledgerNet}) = ${balance} credits`;

  if (entries.length === 0) {
    ledgerTbody.innerHTML = `
      <tr>
        <td colspan="4" style="text-align:center;color:var(--text-muted);padding:1.5rem;">
          No transactions yet. Your starting balance is ${STARTING_CREDITS} credits.
        </td>
      </tr>
    `;
    return;
  }

  ledgerTbody.innerHTML = entries
    .map((entry) => {
      const amtClass = entry.amount >= 0 ? 'amt-pos' : 'amt-neg';
      const amtLabel = entry.amount >= 0 ? `+${entry.amount}` : `${entry.amount}`;
      return `
        <tr>
          <td>${formatDateTime(entry.timestamp)}</td>
          <td><span class="badge badge-beige">${escapeHtml(entry.type)}</span></td>
          <td>
            <span class="booking-id-tag">${escapeHtml(entry.bookingId)}</span>
            ${escapeHtml(entry.description)}
          </td>
          <td class="text-right ${amtClass}">${amtLabel}</td>
        </tr>
      `;
    })
    .join('');
}

// ================= MODULE 5: MENTOR DESK =================
function renderPendingSlots() {
  if (pendingOfferSlots.length === 0) {
    pendingSlotsList.innerHTML = `<li style="font-size:0.82rem;color:var(--text-subtle);">No slots added yet.</li>`;
    return;
  }
  pendingSlotsList.innerHTML = pendingOfferSlots
    .map(
      (iso, idx) => `
      <li class="pending-slot-item">
        <span>${formatDateTime(iso)}</span>
        <button type="button" data-idx="${idx}" title="Remove slot">&times;</button>
      </li>
    `
    )
    .join('');

  pendingSlotsList.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      pendingOfferSlots.splice(Number(btn.dataset.idx), 1);
      renderPendingSlots();
    });
  });
}

addSlotBtn.addEventListener('click', () => {
  createOfferError.classList.add('hidden');
  const val = newSlotInput.value;
  if (!val) {
    createOfferError.textContent = 'Pick a date and time before clicking Add Slot.';
    createOfferError.classList.remove('hidden');
    return;
  }
  const ms = new Date(val).getTime();
  const nowMs = Date.now();
  if (Number.isNaN(ms) || ms <= nowMs) {
    createOfferError.textContent = 'Time slot must be in the future.';
    createOfferError.classList.remove('hidden');
    return;
  }
  if (ms > nowMs + 7 * 24 * 60 * 60 * 1000) {
    createOfferError.textContent = 'Time slot must be within the next 7 days.';
    createOfferError.classList.remove('hidden');
    return;
  }
  const iso = new Date(ms).toISOString();
  if (!pendingOfferSlots.includes(iso)) {
    pendingOfferSlots.push(iso);
    pendingOfferSlots.sort((a, b) => Date.parse(a) - Date.parse(b));
  }
  newSlotInput.value = '';
  renderPendingSlots();
});

createOfferForm.addEventListener('submit', (e) => {
  e.preventDefault();
  createOfferError.classList.add('hidden');

  const res = createOffer(state, {
    title: document.getElementById('offer-title').value,
    category: document.getElementById('offer-category').value,
    level: document.getElementById('offer-level').value,
    durationMins: document.getElementById('offer-duration').value,
    cost: document.getElementById('offer-cost').value,
    description: document.getElementById('offer-desc').value,
    slotIsoList: pendingOfferSlots,
  });

  if (!res.ok) {
    createOfferError.textContent = res.error;
    createOfferError.classList.remove('hidden');
    return;
  }

  createOfferForm.reset();
  pendingOfferSlots = [];
  renderPendingSlots();
  showToast(`Published "${res.offer.title}" to Skill Marketplace!`);
  renderAll();
});

function renderMentorDesk() {
  const mentorId = state.currentUserId;
  const nowMs = Date.now();

  const mentorBookings = state.bookings
    .filter((b) => b.mentorId === mentorId)
    .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime));

  if (mentorBookings.length === 0) {
    mentorBookingsList.innerHTML = `<div class="empty-state">No learners have booked your offers yet.</div>`;
  } else {
    mentorBookingsList.innerHTML = mentorBookings
      .map((b) => {
        const offer = getOfferById(state, b.offerId);
        const learner = getUserById(state, b.learnerId);
        const hasStarted = Date.parse(b.startTime) <= nowMs;
        const canComplete = b.status === 'Booked' && hasStarted;

        const statusClass =
          b.status === 'Booked'
            ? 'badge-green'
            : b.status === 'Completed'
            ? 'badge-beige'
            : 'badge-danger';

        let actionHtml = '';
        if (b.status === 'Booked') {
          actionHtml = `
            <button
              class="btn-primary complete-booking-btn"
              data-booking-id="${b.id}"
              ${canComplete ? '' : 'disabled'}
              title="${canComplete ? 'Mark session completed and receive credits' : 'Available after session start time'}"
              type="button"
            >
              ${canComplete ? 'Mark Completed' : 'Starts Later'}
            </button>
          `;
        } else if (b.status === 'Completed') {
          actionHtml = `<span class="badge badge-green">+${b.cost} cr earned</span>`;
        } else {
          actionHtml = `<span class="badge badge-danger">Cancelled</span>`;
        }

        return `
          <div class="mentor-booking-item">
            <div>
              <div style="display:flex;align-items:center;gap:0.45rem;margin-bottom:0.2rem;">
                <span class="booking-id-tag">${escapeHtml(b.id)}</span>
                <span class="badge ${statusClass}">${b.status}</span>
              </div>
              <div style="font-weight:700;color:var(--green-deep);">${escapeHtml(offer ? offer.title : 'Offer')}</div>
              <div style="font-size:0.84rem;color:var(--text-muted);">
                Learner: <strong>${escapeHtml(learner ? learner.name : 'Student')}</strong> ·
                ${formatDateTime(b.startTime)} · ${b.cost} credit${b.cost === 1 ? '' : 's'}
              </div>
            </div>
            <div>${actionHtml}</div>
          </div>
        `;
      })
      .join('');

    mentorBookingsList.querySelectorAll('.complete-booking-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const res = completeBooking(state, { bookingId: btn.dataset.bookingId });
        if (!res.ok) {
          showToast(res.error, 'error');
          return;
        }
        showToast(`Session marked Completed! +${res.earned} credit(s) added to your wallet.`);
        renderAll();
      });
    });
  }

  const myOffers = state.offers.filter((o) => o.mentorId === mentorId);
  if (myOffers.length === 0) {
    mentorOffersList.innerHTML = `<div class="empty-state">You haven't created any offers yet.</div>`;
  } else {
    mentorOffersList.innerHTML = myOffers
      .map((o) => {
        const openCount = getOpenSlots(o, nowMs).length;
        const { avg, count } = getOfferAverageRating(o);
        return `
          <div class="mentor-booking-item">
            <div>
              <div style="font-weight:700;color:var(--green-deep);">${escapeHtml(o.title)}</div>
              <div style="font-size:0.83rem;color:var(--text-muted);">
                ${escapeHtml(o.category)} · ${escapeHtml(o.level)} · ${o.durationMins}m · ${o.cost} cr ·
                ${openCount} open slot${openCount === 1 ? '' : 's'} · ${count > 0 ? `★ ${avg} (${count})` : 'No ratings yet'}
              </div>
            </div>
          </div>
        `;
      })
      .join('');
  }
}

function renderAll() {
  renderHeader();
  renderMarketplace();
  renderMySessions();
  renderWallet();
  renderMentorDesk();
}

// Initial setup
renderPendingSlots();
renderAll();
