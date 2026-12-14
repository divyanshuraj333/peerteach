export const STARTING_CREDITS = 10;
export const MAX_ACTIVE_BOOKINGS = 3;
export const TWO_HOURS_MS = 2 * 60 * 60 * 1000;
export const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

function isoOffset(nowMs, offsetMs) {
  return new Date(nowMs + offsetMs).toISOString();
}

export function createInitialState(nowMs = Date.now()) {
  const users = [
    { id: 'u1', name: 'Divyanshu Raj', major: 'Computer Science' },
    { id: 'u2', name: 'Ananya Nair', major: 'Interaction Design' },
    { id: 'u3', name: 'Kabir Verma', major: 'Mathematics' },
    { id: 'u4', name: 'Meera Iyer', major: 'Modern Languages' },
    { id: 'u5', name: 'Rohan Das', major: 'Music & Acoustics' },
  ];

  // 14 fictional skill offers (minimum 12 required)
  const offers = [
    {
      id: 'off-1',
      title: 'Python Data Structures & Recursion',
      mentorId: 'u1',
      category: 'Coding',
      level: 'Intermediate',
      durationMins: 60,
      cost: 3,
      description: 'Master trees, recursion patterns, and clean problem-solving with live walkthroughs.',
      ratings: [5, 5, 4],
      slots: [
        { id: 'sl-101', startTime: isoOffset(nowMs, -3 * HOUR), bookedBy: 'u2' },
        { id: 'sl-102', startTime: isoOffset(nowMs, 1 * DAY + 2 * HOUR), bookedBy: null },
        { id: 'sl-103', startTime: isoOffset(nowMs, 3 * DAY + 4 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-2',
      title: 'Figma Auto-Layout & Component Systems',
      mentorId: 'u2',
      category: 'Design',
      level: 'Beginner',
      durationMins: 45,
      cost: 2,
      description: 'Build responsive UI cards and reusable design tokens without fighting constraints.',
      ratings: [5, 4, 5, 5],
      slots: [
        { id: 'sl-201', startTime: isoOffset(nowMs, 1 * HOUR), bookedBy: 'u1' },
        { id: 'sl-202', startTime: isoOffset(nowMs, 2 * DAY + 3 * HOUR), bookedBy: null },
        { id: 'sl-203', startTime: isoOffset(nowMs, 4 * DAY + 1 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-3',
      title: 'Linear Algebra Intuition for ML',
      mentorId: 'u3',
      category: 'Academics',
      level: 'Intermediate',
      durationMins: 60,
      cost: 3,
      description: 'Visualize eigenvalues, projections, and matrix decompositions geometrically.',
      ratings: [5, 5],
      slots: [
        { id: 'sl-301', startTime: isoOffset(nowMs, 26 * HOUR), bookedBy: 'u1' },
        { id: 'sl-302', startTime: isoOffset(nowMs, 5 * DAY + 2 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-4',
      title: 'Conversational Spanish for Beginners',
      mentorId: 'u4',
      category: 'Languages',
      level: 'Beginner',
      durationMins: 30,
      cost: 1,
      description: 'Practical everyday phrases, pronunciation tips, and 15 minutes of live dialogue.',
      ratings: [4, 5, 4],
      slots: [
        { id: 'sl-401', startTime: isoOffset(nowMs, -2 * DAY), bookedBy: 'u1' },
        { id: 'sl-402', startTime: isoOffset(nowMs, 1 * DAY + 5 * HOUR), bookedBy: null },
        { id: 'sl-403', startTime: isoOffset(nowMs, 2 * DAY + 6 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-5',
      title: 'Fingerstyle Acoustic Guitar Basics',
      mentorId: 'u5',
      category: 'Music',
      level: 'Beginner',
      durationMins: 45,
      cost: 2,
      description: 'Learn thumb independence, clean chord transitions, and your first folk pattern.',
      ratings: [5, 5, 5],
      slots: [
        { id: 'sl-501', startTime: isoOffset(nowMs, 2 * DAY + 4 * HOUR), bookedBy: null },
        { id: 'sl-502', startTime: isoOffset(nowMs, 6 * DAY + 1 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-6',
      title: 'Git Branching, Rebasing & Clean PRs',
      mentorId: 'u1',
      category: 'Coding',
      level: 'Beginner',
      durationMins: 30,
      cost: 1,
      description: 'Stop fearing merge conflicts. Practice interactive rebase and clean commit history.',
      ratings: [4, 5],
      slots: [
        { id: 'sl-601', startTime: isoOffset(nowMs, 2 * DAY + 1 * HOUR), bookedBy: null },
        { id: 'sl-602', startTime: isoOffset(nowMs, 4 * DAY + 5 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-7',
      title: 'Typography & Editorial Grid Layouts',
      mentorId: 'u2',
      category: 'Design',
      level: 'Advanced',
      durationMins: 60,
      cost: 4,
      description: 'Pair serif and sans-serif fonts with optical hierarchy and balanced whitespace.',
      ratings: [5, 4],
      slots: [
        // Zero open slots -> Fully Booked!
        { id: 'sl-701', startTime: isoOffset(nowMs, 3 * DAY + 2 * HOUR), bookedBy: 'u3' },
      ],
    },
    {
      id: 'off-8',
      title: 'Probability & Bayes Theorem Drills',
      mentorId: 'u3',
      category: 'Academics',
      level: 'Beginner',
      durationMins: 45,
      cost: 2,
      description: 'Solve tricky conditional probability problems step-by-step using visual trees.',
      ratings: [4, 4, 5],
      slots: [
        { id: 'sl-801', startTime: isoOffset(nowMs, 1 * DAY + 7 * HOUR), bookedBy: null },
        { id: 'sl-802', startTime: isoOffset(nowMs, 5 * DAY + 4 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-9',
      title: 'Japanese Hiragana & Travel Essentials',
      mentorId: 'u4',
      category: 'Languages',
      level: 'Beginner',
      durationMins: 45,
      cost: 2,
      description: 'Read your first 25 Hiragana characters and practice polite ordering phrases.',
      ratings: [5, 5],
      slots: [
        { id: 'sl-901', startTime: isoOffset(nowMs, 3 * DAY + 1 * HOUR), bookedBy: null },
        { id: 'sl-902', startTime: isoOffset(nowMs, 6 * DAY + 3 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-10',
      title: 'Ableton Live Beatmaking & Mixing 101',
      mentorId: 'u5',
      category: 'Music',
      level: 'Intermediate',
      durationMins: 60,
      cost: 4,
      description: 'Layer drums, EQ muddy frequencies, and arrange a crisp 16-bar lo-fi loop.',
      ratings: [4, 5, 4],
      slots: [
        { id: 'sl-1001', startTime: isoOffset(nowMs, 2 * DAY + 5 * HOUR), bookedBy: null },
        { id: 'sl-1002', startTime: isoOffset(nowMs, 4 * DAY + 3 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-11',
      title: 'Notion Second Brain for Semester Planning',
      mentorId: 'u2',
      category: 'Productivity',
      level: 'Beginner',
      durationMins: 30,
      cost: 1,
      description: 'Set up linked assignment trackers, spaced-repetition logs, and weekly reviews.',
      ratings: [5, 4, 4],
      slots: [
        { id: 'sl-1101', startTime: isoOffset(nowMs, 1 * DAY + 4 * HOUR), bookedBy: null },
        { id: 'sl-1102', startTime: isoOffset(nowMs, 5 * DAY + 1 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-12',
      title: 'Dynamic Programming Patterns Workshop',
      mentorId: 'u3',
      category: 'Coding',
      level: 'Advanced',
      durationMins: 90,
      cost: 5,
      description: 'Turn brute-force recursion into memoized and bottom-up DP tables with confidence.',
      ratings: [5, 5, 5],
      slots: [
        { id: 'sl-1201', startTime: isoOffset(nowMs, 3 * DAY + 6 * HOUR), bookedBy: null },
        { id: 'sl-1202', startTime: isoOffset(nowMs, 6 * DAY + 2 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-13',
      title: 'Technical Writing & README Polish',
      mentorId: 'u4',
      category: 'Productivity',
      level: 'Intermediate',
      durationMins: 45,
      cost: 2,
      description: 'Structure project documentation, architecture notes, and crisp portfolio case studies.',
      ratings: [4],
      slots: [
        { id: 'sl-1301', startTime: isoOffset(nowMs, 2 * DAY + 2 * HOUR), bookedBy: null },
      ],
    },
    {
      id: 'off-14',
      title: 'REST APIs & Async JavaScript Deep Dive',
      mentorId: 'u1',
      category: 'Coding',
      level: 'Intermediate',
      durationMins: 60,
      cost: 3,
      description: 'Understand Promises, fetch error handling, rate limits, and clean state updates.',
      ratings: [5, 4, 5],
      slots: [
        { id: 'sl-1401', startTime: isoOffset(nowMs, 4 * DAY + 2 * HOUR), bookedBy: null },
        { id: 'sl-1402', startTime: isoOffset(nowMs, 5 * DAY + 6 * HOUR), bookedBy: null },
      ],
    },
  ];

  // Seeded bookings matching the taken slots above
  const bookings = [
    {
      id: 'BK-1001',
      offerId: 'off-1',
      slotId: 'sl-101',
      learnerId: 'u2',
      mentorId: 'u1',
      startTime: isoOffset(nowMs, -3 * HOUR),
      durationMins: 60,
      cost: 3,
      status: 'Booked', // Past start time -> u1 (Divyanshu) can mark Completed in Mentor Desk!
      ratingGiven: null,
      createdAt: isoOffset(nowMs, -1 * DAY),
    },
    {
      id: 'BK-1002',
      offerId: 'off-2',
      slotId: 'sl-201',
      learnerId: 'u1',
      mentorId: 'u2',
      startTime: isoOffset(nowMs, 1 * HOUR), // < 2 hours away -> tests 50% refund (1 credit on 2-credit)
      durationMins: 45,
      cost: 2,
      status: 'Booked',
      ratingGiven: null,
      createdAt: isoOffset(nowMs, -12 * HOUR),
    },
    {
      id: 'BK-1003',
      offerId: 'off-3',
      slotId: 'sl-301',
      learnerId: 'u1',
      mentorId: 'u3',
      startTime: isoOffset(nowMs, 26 * HOUR), // > 2 hours away -> tests 100% refund
      durationMins: 60,
      cost: 3,
      status: 'Booked',
      ratingGiven: null,
      createdAt: isoOffset(nowMs, -10 * HOUR),
    },
    {
      id: 'BK-1004',
      offerId: 'off-4',
      slotId: 'sl-401',
      learnerId: 'u1',
      mentorId: 'u4',
      startTime: isoOffset(nowMs, -2 * DAY),
      durationMins: 30,
      cost: 1,
      status: 'Completed', // Completed & unrated -> u1 can rate 1-5 stars
      ratingGiven: null,
      createdAt: isoOffset(nowMs, -3 * DAY),
    },
    {
      id: 'BK-1005',
      offerId: 'off-7',
      slotId: 'sl-701',
      learnerId: 'u3',
      mentorId: 'u2',
      startTime: isoOffset(nowMs, 3 * DAY + 2 * HOUR),
      durationMins: 60,
      cost: 4,
      status: 'Booked',
      ratingGiven: null,
      createdAt: isoOffset(nowMs, -5 * HOUR),
    },
  ];

  // Ledger entries strictly matching every booking & completion above
  const ledger = [
    {
      id: 'LED-1',
      userId: 'u2',
      type: 'Booking',
      amount: -3,
      bookingId: 'BK-1001',
      description: 'Booked "Python Data Structures & Recursion" with Divyanshu Raj',
      timestamp: isoOffset(nowMs, -1 * DAY),
    },
    {
      id: 'LED-2',
      userId: 'u1',
      type: 'Booking',
      amount: -2,
      bookingId: 'BK-1002',
      description: 'Booked "Figma Auto-Layout & Component Systems" with Ananya Nair',
      timestamp: isoOffset(nowMs, -12 * HOUR),
    },
    {
      id: 'LED-3',
      userId: 'u1',
      type: 'Booking',
      amount: -3,
      bookingId: 'BK-1003',
      description: 'Booked "Linear Algebra Intuition for ML" with Kabir Verma',
      timestamp: isoOffset(nowMs, -10 * HOUR),
    },
    {
      id: 'LED-4',
      userId: 'u1',
      type: 'Booking',
      amount: -1,
      bookingId: 'BK-1004',
      description: 'Booked "Conversational Spanish for Beginners" with Meera Iyer',
      timestamp: isoOffset(nowMs, -3 * DAY),
    },
    {
      id: 'LED-5',
      userId: 'u4',
      type: 'Earning',
      amount: 1,
      bookingId: 'BK-1004',
      description: 'Completed "Conversational Spanish for Beginners" for Divyanshu Raj',
      timestamp: isoOffset(nowMs, -2 * DAY + HOUR),
    },
    {
      id: 'LED-6',
      userId: 'u3',
      type: 'Booking',
      amount: -4,
      bookingId: 'BK-1005',
      description: 'Booked "Typography & Editorial Grid Layouts" with Ananya Nair',
      timestamp: isoOffset(nowMs, -5 * HOUR),
    },
  ];

  return {
    currentUserId: 'u1',
    users,
    offers,
    bookings,
    ledger,
    nextBookingSeq: 1006,
  };
}
