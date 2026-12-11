export const PROGRAMMES = [
  'B.Tech Computer Science',
  'B.Sc. Data Science',
  'MBA Finance',
  'B.A. Economics',
];

export const SEMESTERS = [
  'Semester 1',
  'Semester 2',
  'Semester 3',
  'Semester 4',
  'Semester 5',
  'Semester 6',
  'Semester 7',
  'Semester 8',
];

export const ACADEMIC_YEARS = ['2026-27', '2025-26', '2024-25'];

export const VERIFIED_FAQ_PROMPTS = [
  {
    id: 'add-drop',
    label: 'Add/Drop deadline',
    stateHint: 'answered',
    question: 'When is the last day to drop a course without a W grade?',
    answer:
      'Students may add or drop full-semester courses without a "W" notation through Friday of Week 2 at 11:59 PM via the Registrar Portal.',
    sourceTitle: 'Academic Calendar & Registrar Policy',
    sourceCode: 'REG-2026-4.2',
    pageNumber: 14,
    version: 'v3.2',
    updatedAt: 'Verified 2h ago',
    snippet:
      'Section 4.2 (p. 14): Full-term drops submitted before 11:59 PM on Day 12 leave no transcript notation and qualify for 100% tuition adjustment.',
  },
  {
    id: 'aid-renewal',
    label: 'Scholarship GPA',
    stateHint: 'answered',
    question: 'What GPA do I need to keep my merit scholarship?',
    answer:
      'Merit scholarship renewal requires a minimum 3.00 cumulative GPA and completion of at least 24 credit hours across the academic year.',
    sourceTitle: 'Student Financial Aid Handbook',
    sourceCode: 'FIN-2026-2.1',
    pageNumber: 9,
    version: 'v2.4',
    updatedAt: 'Verified today',
    snippet:
      'Section 2.1 (p. 9): Academic standing is evaluated after Spring grades post; students below 3.00 receive a one-semester probationary appeal window.',
  },
  {
    id: 'library-hours',
    label: '24/7 Library access',
    stateHint: 'answered',
    question: 'Is the Main Science Library open 24/7 during finals week?',
    answer:
      'Yes. Main Science Library Floors 1–3 operate 24 hours a day starting Sunday of Reading Week through the final exam day with student ID tap.',
    sourceTitle: 'Campus Facilities & Library Operations',
    sourceCode: 'LIB-2026-7.4',
    pageNumber: 27,
    version: 'v1.9',
    updatedAt: 'Verified 1d ago',
    snippet:
      'Section 7.4 (p. 27): Extended finals schedule runs 24/7 with overnight security desk staffing and quiet study zones on Floors 2 and 3.',
  },
  {
    id: 'housing-checkin',
    label: 'Housing move-in',
    stateHint: 'answered',
    question: 'How do I request an early residence hall move-in slot?',
    answer:
      'Submit the Early Arrival Request inside Housing Self-Service at least 7 days prior to opening day. Approved academic or athletic groups receive fee waivers.',
    sourceTitle: 'Residential Life Move-In Guide',
    sourceCode: 'HOU-2026-1.8',
    pageNumber: 6,
    version: 'v2.0',
    updatedAt: 'Verified 4h ago',
    snippet:
      'Section 1.8 (p. 6): Standard check-in windows open 9:00 AM–5:00 PM; early arrival requests are reviewed within 48 business hours.',
  },
];

export const WORKSPACE_QUICK_PROMPTS = [
  {
    id: 'ws-add-drop',
    label: 'Add/Drop deadline',
    badge: 'Answered',
    question: 'When is the last day to drop a course without a W grade?',
  },
  {
    id: 'ws-exam-credits',
    label: 'Semester credit & exam rules',
    badge: 'Needs Context',
    question: 'What is the minimum credit requirement and end-term exam schedule for my course?',
  },
  {
    id: 'ws-fee-appeal',
    label: 'Late fee waiver appeal',
    badge: 'Escalated',
    question: 'I missed the tuition deadline due to a bank outage—can I request a late fee waiver?',
  },
  {
    id: 'ws-aid',
    label: 'Scholarship GPA renewal',
    badge: 'Answered',
    question: 'What GPA do I need to keep my merit scholarship?',
  },
];

export const INITIAL_NOTICES = [
  {
    id: 'not-101',
    title: 'End-Semester Examination Seating & Admit Card Release',
    category: 'Exams',
    department: 'Controller of Examinations',
    publishedAt: 'Today, 09:30 AM',
    pinned: true,
    status: 'Published',
    version: 'v2.1',
    summary:
      'Digital admit cards for Fall 2026 theory examinations are now live. Verify your course codes and lab batch slots before Friday 5:00 PM.',
    documentRef: 'EXAM-CIR-2026-11',
  },
  {
    id: 'not-102',
    title: 'Merit-cum-Means Scholarship Renewal Window Open',
    category: 'Scholarships',
    department: 'Office of Financial Aid',
    publishedAt: 'Yesterday, 04:15 PM',
    pinned: true,
    status: 'Published',
    version: 'v1.5',
    summary:
      'Students maintaining a 3.00+ cumulative GPA can submit income verification and enrollment transcripts for the 2026–27 cycle until Dec 22.',
    documentRef: 'FIN-NOT-2026-08',
  },
  {
    id: 'not-103',
    title: 'Main Science Library 24/7 Finals Access Protocol',
    category: 'Campus',
    department: 'University Libraries',
    publishedAt: 'Dec 09, 2026',
    pinned: false,
    status: 'Published',
    version: 'v1.2',
    summary:
      'Floors 1–3 remain open round-the-clock through final examinations. Physical student ID tap is mandatory after 10:00 PM.',
    documentRef: 'LIB-OPS-2026-04',
  },
  {
    id: 'not-104',
    title: 'Winter Break Residence Hall Retention & Early Departure Form',
    category: 'Hostel',
    department: 'Residential Life',
    publishedAt: 'Dec 08, 2026',
    pinned: false,
    status: 'Published',
    version: 'v1.0',
    summary:
      'Residents staying on campus between Dec 20 and Jan 04 must submit the Winter Retention form to keep keycard access active.',
    documentRef: 'HOU-RES-2026-19',
  },
];

export const INITIAL_TICKETS = [
  {
    id: 'CM-2026-4108',
    subject: 'Elective prerequisite override for CS-304',
    studentEmail: 'arivera@university.edu',
    department: 'Academic Advising',
    status: 'In Review',
    priority: 'Medium',
    createdAt: 'Dec 09, 2026 · 02:18 PM',
    lastUpdate: 'Advisor reviewing prior Data Structures grade transcript.',
    courseContext: 'B.Tech Computer Science · Semester 5 · 2026-27',
    replies: [
      {
        id: 'rep-1',
        author: 'Dr. Meera Nair (Academic Advising)',
        timestamp: 'Dec 09, 2026 · 04:05 PM',
        body: 'Received your transcript. Checking equivalent credit transfer for Data Structures before approving the override.',
      },
    ],
  },
  {
    id: 'CM-2026-3984',
    subject: 'Hostel keycard reactivation after room transfer',
    studentEmail: 'kpatel@university.edu',
    department: 'Residential Life',
    status: 'Resolved',
    priority: 'High',
    createdAt: 'Dec 05, 2026 · 10:05 AM',
    lastUpdate: 'Access synced to North Hall Room 412; verified at front desk.',
    courseContext: 'B.Tech Computer Science · Semester 5 · 2026-27',
    replies: [
      {
        id: 'rep-2',
        author: 'Residential Life Desk',
        timestamp: 'Dec 05, 2026 · 11:20 AM',
        body: 'Your keycard access has been updated to North Hall Room 412. Please tap once at the main lobby reader.',
      },
    ],
  },
];

export const INITIAL_LIVE_TIMETABLE = [
  {
    id: 'exam-live-1',
    subjectName: 'Database Management Systems',
    aliases: 'DBMS, CS-302, Databases',
    date: '2026-12-16',
    time: '09:30 AM – 12:30 PM',
    venue: 'Academic Block A · Hall 204',
  },
  {
    id: 'exam-live-2',
    subjectName: 'Operating Systems',
    aliases: 'OS, CS-301, Systems',
    date: '2026-12-18',
    time: '09:30 AM – 12:30 PM',
    venue: 'Main Auditorium · Wing B',
  },
  {
    id: 'exam-live-3',
    subjectName: 'Statistical Inference',
    aliases: 'STAT-204, Stats, Probability',
    date: '2026-12-21',
    time: '02:00 PM – 05:00 PM',
    venue: 'Science Complex · Room 108',
  },
];

export const INITIAL_DEMO_TIMETABLE = [
  {
    id: 'exam-demo-1',
    subjectName: 'Sample Algorithms & Complexity',
    aliases: 'DSA, CS-999-DEMO, Algos',
    date: '2026-12-28',
    time: '10:00 AM – 01:00 PM',
    venue: 'Sandbox Hall · Demo Room 01',
  },
  {
    id: 'exam-demo-2',
    subjectName: 'Sample Financial Modeling Lab',
    aliases: 'FIN-DEMO, Valuation',
    date: '2026-12-30',
    time: '02:00 PM – 04:30 PM',
    venue: 'Sandbox Lab · Demo Room 04',
  },
];

export function evaluateWorkspaceQuery(query, courseContext) {
  const lower = query.toLowerCase();
  const missingFields = [];
  if (!courseContext?.programme) missingFields.push('programme');
  if (!courseContext?.semester) missingFields.push('semester');
  if (!courseContext?.academicYear) missingFields.push('academicYear');

  // State 3: Escalated cases (exceptions, waivers, appeals, account-specific disputes)
  if (
    lower.includes('waiver') ||
    lower.includes('appeal') ||
    lower.includes('dispute') ||
    lower.includes('refund') ||
    lower.includes('medical') ||
    lower.includes('override') ||
    lower.includes('outage') ||
    lower.includes('missed') ||
    lower.includes('complaint') ||
    lower.includes('escalate')
  ) {
    return {
      status: 'escalated',
      department: lower.includes('tuition') || lower.includes('fee') || lower.includes('waiver')
        ? 'Student Accounts & Bursar'
        : 'Academic Appeals & Student Services',
      text:
        'This request involves an individual policy exception or fee/record review that cannot be auto-approved by policy lookup alone. Raise a verified helpdesk ticket so a staff officer can review your case.',
      reason: 'Requires staff authorization & student record verification',
      suggestedSubject: query.length > 72 ? `${query.slice(0, 69)}...` : query,
    };
  }

  // State 2: Needs course context (programme, semester, academicYear)
  if (
    lower.includes('credit') ||
    lower.includes('exam') ||
    lower.includes('schedule') ||
    lower.includes('syllabus') ||
    lower.includes('curriculum') ||
    lower.includes('prerequisite') ||
    lower.includes('internship') ||
    lower.includes('my course')
  ) {
    if (missingFields.length > 0) {
      return {
        status: 'needs_context',
        text:
          'Exam schedules, minimum credit loads, and curriculum rules vary by programme, semester, and academic year. Please select the missing course details below so I can verify the exact regulation.',
        missingFields,
        originalQuery: query,
      };
    }

    return {
      status: 'answered',
      text: `For ${courseContext.programme} (${courseContext.semester}, AY ${courseContext.academicYear}), students must maintain at least 18 registered credits (max 24) and achieve 75% attendance to sit for end-term examinations starting Dec 14.`,
      source: {
        title: `${courseContext.programme} Curriculum & Exam Regulations`,
        code: 'CURR-2026-3.4',
        pageNumber: 18,
        version: 'v4.1',
        updatedAt: 'Verified live',
        snippet: `AY ${courseContext.academicYear} · ${courseContext.semester} (p. 18): Standard load is 18–24 credits; admit cards unlock automatically upon clearing 75% attendance threshold.`,
      },
    };
  }

  // State 1: Standard answered policy queries
  const matched = matchCampusResponse(query);
  return {
    status: 'answered',
    text: matched.answer,
    source: {
      title: matched.sourceTitle,
      code: matched.sourceCode,
      pageNumber: matched.pageNumber || 11,
      version: matched.version || 'v2.1',
      updatedAt: matched.updatedAt,
      snippet: matched.snippet,
    },
  };
}

export function matchCampusResponse(query) {
  const lower = query.toLowerCase();
  if (lower.includes('drop') || lower.includes('add') || lower.includes('course') || lower.includes('withdraw')) {
    return VERIFIED_FAQ_PROMPTS[0];
  }
  if (lower.includes('gpa') || lower.includes('scholarship') || lower.includes('aid') || lower.includes('tuition')) {
    return VERIFIED_FAQ_PROMPTS[1];
  }
  if (lower.includes('library') || lower.includes('study') || lower.includes('open') || lower.includes('finals')) {
    return VERIFIED_FAQ_PROMPTS[2];
  }
  if (lower.includes('housing') || lower.includes('dorm') || lower.includes('move') || lower.includes('room')) {
    return VERIFIED_FAQ_PROMPTS[3];
  }
  return {
    id: 'general',
    label: 'Verified Directory',
    question: query,
    answer:
      'CampusMate searched 142 official university handbooks for your question. Based on current general regulations, standard student service requests are processed within 2 business days through your department office.',
    sourceTitle: 'University Student Handbook & Helpdesk Index',
    sourceCode: 'GEN-2026-1.0',
    pageNumber: 4,
    version: 'v1.4',
    updatedAt: 'Verified live',
    snippet:
      'Helpdesk Directory (p. 4): General inquiries route to Academic Advising, Financial Aid, Registrar, or Residential Life with live policy citations.',
  };
}
