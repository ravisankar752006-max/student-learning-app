// Static content from the approved Stitch prototype.
// Nothing here is connected to a backend yet.

export const navItems = [
  { id: 'home', label: 'Home', icon: 'home', href: '#home' },
  { id: 'library', label: 'My Library', icon: 'library_books', href: '#library' },
  { id: 'summarizer', label: 'Notes Summarizer', icon: 'summarize', href: '#tools' },
  { id: 'quiz', label: 'Quiz & Practice', icon: 'quiz', href: '#tools' },
  { id: 'concepts', label: 'Concept Explorer', icon: 'hub', href: '#tools' },
  { id: 'planner', label: 'Study Planner', icon: 'calendar_today', href: '#tools' },
  { id: 'companion', label: 'AI Learning Companion', icon: 'auto_awesome', href: '#companion' },
]

export const settingsItem = { id: 'settings', label: 'Settings', icon: 'tune', href: '#settings' }

export const student = {
  initials: 'ML',
  name: 'Maya Lin',
  program: 'B.S. Computer Science',
}

export const focusTasks = [
  { id: 'f1', label: 'Read Ch. 7 functional dependencies', done: true },
  { id: 'f2', label: 'Summarize 1NF–3NF key rules', done: true },
  { id: 'f3', label: 'Solve 5 BCNF decomposition problems', done: false },
]

export const materials = [
  {
    id: 'dbms',
    title: 'Database Management Systems',
    kind: 'Lecture Notes',
    description: 'Chapter 7 · Normal forms, B+ tree indexing, and ACID transactions.',
    progress: 72,
    progressColor: 'green',
  },
  {
    id: 'networks',
    title: 'Computer Networks',
    kind: 'Study Guide',
    badge: 'tertiary',
    date: 'Yesterday',
    description: 'Unit 4 · TCP congestion control, subnetting, and DNS resolution.',
    progress: 54,
    progressColor: 'amber',
  },
  {
    id: 'os',
    title: 'Operating Systems',
    kind: 'Concept Sheet',
    badge: 'secondary',
    date: 'Dec 7',
    description: 'Module 5 · Process scheduling, deadlocks, and virtual memory paging.',
    progress: 86,
    progressColor: 'green',
  },
]

export const weeklyActivity = [
  { day: 'M', label: 'Monday: 1.4h', height: 48, tone: 'green-70' },
  { day: 'T', label: 'Tuesday (Today): 2.2h', height: 78, tone: 'amber', today: true },
  { day: 'W', label: 'Wednesday: 1.8h', height: 64, tone: 'green' },
  { day: 'T', label: 'Thursday: 1.1h', height: 40, tone: 'green-70' },
  { day: 'F', label: 'Friday: 2.5h', height: 88, tone: 'green' },
  { day: 'S', label: 'Saturday: 1.5h', height: 52, tone: 'green-50' },
  { day: 'S', label: 'Sunday: 1.0h', height: 34, tone: 'muted' },
]

export const recentTopics = ['BCNF Decomposition', 'TCP Congestion', "Banker's Algorithm", 'Virtual Memory']

export const upcomingTasks = [
  { id: 'u1', label: 'Revise OS Deadlock conditions', time: 'Today 19:00' },
  { id: 'u2', label: 'Complete TCP/IP Subnet Lab', time: 'Today 20:30' },
  { id: 'u3', label: 'Take DBMS Ch. 7 practice quiz', time: 'Tomorrow', soon: true },
]

export const companionPrompts = [
  'Explain database normalization.',
  'Help me revise computer networks.',
  'Give me an example of deadlock.',
]

// Canned prototype answers only. No AI or backend service is called.
export const companionAnswers = {
  'Explain database normalization.':
    'Database normalization organizes tables to reduce redundancy and prevent update anomalies. Start with 1NF (atomic columns), move to 2NF (no partial dependencies on composite keys), and reach 3NF by removing transitive dependencies between non-key attributes.',
  'Help me revise computer networks.':
    'Let us break it into three core layers: Transport (TCP 3-way handshake and congestion control), Network (IPv4 subnetting and routing), and Application (DNS lookup and HTTP caching). Which layer would you like to quiz first?',
  'Give me an example of deadlock.':
    'Imagine two processes, P1 and P2: P1 holds the Printer and waits for the Scanner, while P2 holds the Scanner and waits for the Printer. Neither can proceed—this circular wait is a classic deadlock.',
}

export function getCompanionAnswer(question) {
  return (
    companionAnswers[question] ||
    `Great question. Let us break "${question}" down into core definitions, a concrete example from your notes, and one quick check-in question.`
  )
}
