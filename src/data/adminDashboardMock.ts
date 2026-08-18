export interface LocalizedText {
  en: string
  ar: string
}

export interface DashboardKpi {
  id: string
  label: LocalizedText
  value: string
  note: LocalizedText
  icon: string
  tone: 'teal' | 'cyan' | 'gold' | 'orange' | 'pink'
}

export interface ComplaintRow {
  id: string
  complainant: LocalizedText
  subject: LocalizedText
  service: LocalizedText
  submitted: LocalizedText
  status: 'new' | 'pending'
}

export const dashboardCopy = {
  complaints: { en: 'Complaints', ar: 'الشكاوى' },
  complaintsDescription: {
    en: 'New and pending complaints that need administrative review.',
    ar: 'الشكاوى الجديدة والمعلقة التي تحتاج إلى مراجعة إدارية.',
  },
  newComplaints: { en: 'New Complaints', ar: 'الشكاوى الجديدة' },
  pendingComplaints: { en: 'Pending Complaints', ar: 'الشكاوى المعلقة' },
  complaintId: { en: 'Complaint ID', ar: 'رقم الشكوى' },
  complainant: { en: 'Complainant', ar: 'مقدم الشكوى' },
  subject: { en: 'Subject', ar: 'الموضوع' },
  service: { en: 'Service', ar: 'الخدمة' },
  submitted: { en: 'Submitted', ar: 'تاريخ التقديم' },
  status: { en: 'Status', ar: 'الحالة' },
  new: { en: 'New', ar: 'جديدة' },
  pending: { en: 'Pending', ar: 'معلقة' },
  topPerformers: { en: 'Top Performers', ar: 'الأفضل أداءً' },
  topPerformersDescription: {
    en: 'Leading service providers for the selected service type and month.',
    ar: 'أفضل مقدمي الخدمات حسب نوع الخدمة والشهر المحددين.',
  },
  serviceType: { en: 'Service Type', ar: 'نوع الخدمة' },
  month: { en: 'Month', ar: 'الشهر' },
  selectServiceType: { en: 'Select a service type', ar: 'اختر نوع الخدمة' },
  loadingPerformers: { en: 'Loading top performers…', ar: 'جارٍ تحميل الأفضل أداءً…' },
  emptyPerformers: {
    en: 'No performers were found for the selected filters.',
    ar: 'لم يتم العثور على نتائج للفلاتر المحددة.',
  },
  servingTypesError: { en: 'Could not load service types.', ar: 'تعذر تحميل أنواع الخدمات.' },
  performersError: { en: 'Could not load top performers.', ar: 'تعذر تحميل قائمة الأفضل أداءً.' },
  retry: { en: 'Try again', ar: 'إعادة المحاولة' },
  completedOn: { en: 'Completed on', ar: 'اكتمل في' },
}

export const dashboardKpis: DashboardKpi[] = [
  {
    id: 'total-users',
    label: { en: 'Total Users', ar: 'إجمالي المستخدمين' },
    value: '12,486',
    note: { en: '+8.4% this month', ar: '+8.4% هذا الشهر' },
    icon: 'mdi-account-group-outline',
    tone: 'teal',
  },
  {
    id: 'active-users',
    label: { en: 'Active Users', ar: 'المستخدمون النشطون' },
    value: '9,842',
    note: { en: '78.8% of all users', ar: '78.8% من المستخدمين' },
    icon: 'mdi-account-check-outline',
    tone: 'cyan',
  },
  {
    id: 'total-services',
    label: { en: 'Total Services', ar: 'إجمالي الخدمات' },
    value: '1,276',
    note: { en: '1,048 currently active', ar: '1,048 خدمة نشطة' },
    icon: 'mdi-briefcase-outline',
    tone: 'gold',
  },
  {
    id: 'pending-volunteer-services',
    label: { en: 'Pending Volunteer Services', ar: 'الخدمات التطوعية المعلقة' },
    value: '28',
    note: { en: '6 added today', ar: 'أُضيفت 6 اليوم' },
    icon: 'mdi-hand-heart-outline',
    tone: 'orange',
  },
  {
    id: 'open-complaints',
    label: { en: 'Open Complaints', ar: 'الشكاوى المفتوحة' },
    value: '27',
    note: { en: '8 new · 19 pending', ar: '8 جديدة · 19 معلقة' },
    icon: 'mdi-message-alert-outline',
    tone: 'pink',
  },
]

export const complaintSummaryMock = {
  new: 8,
  pending: 19,
}

export const complaintsMock: ComplaintRow[] = [
  {
    id: 'CMP-1058',
    complainant: { en: 'Lina Hassan', ar: 'لينا حسن' },
    subject: { en: 'Service provider did not attend', ar: 'مقدم الخدمة لم يحضر' },
    service: { en: 'Home Plumbing Repair', ar: 'إصلاح السباكة المنزلية' },
    submitted: { en: 'Today, 10:24 AM', ar: 'اليوم، 10:24 ص' },
    status: 'new',
  },
  {
    id: 'CMP-1057',
    complainant: { en: 'Omar Darwish', ar: 'عمر درويش' },
    subject: { en: 'Incorrect service charge', ar: 'رسوم خدمة غير صحيحة' },
    service: { en: 'Laptop Maintenance', ar: 'صيانة الحاسوب المحمول' },
    submitted: { en: 'Today, 9:05 AM', ar: 'اليوم، 9:05 ص' },
    status: 'new',
  },
  {
    id: 'CMP-1054',
    complainant: { en: 'Salma Khaled', ar: 'سلمى خالد' },
    subject: { en: 'Work was not completed', ar: 'لم يتم إكمال العمل' },
    service: { en: 'Interior Painting', ar: 'طلاء داخلي' },
    submitted: { en: 'Yesterday, 4:42 PM', ar: 'الأمس، 4:42 م' },
    status: 'pending',
  },
  {
    id: 'CMP-1051',
    complainant: { en: 'Yousef Mansour', ar: 'يوسف منصور' },
    subject: { en: 'Repeated appointment delays', ar: 'تأخير متكرر في المواعيد' },
    service: { en: 'Private Tutoring', ar: 'دروس خصوصية' },
    submitted: { en: '16 Aug, 1:18 PM', ar: '16 آب، 1:18 م' },
    status: 'pending',
  },
  {
    id: 'CMP-1049',
    complainant: { en: 'Rana Al Ali', ar: 'رنا العلي' },
    subject: { en: 'Service quality below agreement', ar: 'جودة الخدمة أقل من المتفق عليه' },
    service: { en: 'Event Photography', ar: 'تصوير الفعاليات' },
    submitted: { en: '15 Aug, 11:36 AM', ar: '15 آب، 11:36 ص' },
    status: 'pending',
  },
]

export const reportsCopy = {
  title: { en: 'Administrative Summary Report', ar: 'تقرير الملخص الإداري' },
  subtitle: {
    en: 'A concise overview of the platform’s core operational statistics.',
    ar: 'نظرة موجزة على الإحصائيات التشغيلية الأساسية للمنصة.',
  },
  period: { en: 'Reporting period', ar: 'فترة التقرير' },
  periodValue: { en: '1 July – 18 August 2026', ar: '1 تموز – 18 آب 2026' },
  preparedFor: { en: 'Prepared for Administration', ar: 'أُعد للإدارة' },
  mockNotice: { en: 'Static mock data · Ready for future PDF export', ar: 'بيانات تجريبية ثابتة · جاهز للتصدير مستقبلاً كـ PDF' },
  users: { en: 'Users', ar: 'المستخدمون' },
  services: { en: 'Services', ar: 'الخدمات' },
  complaints: { en: 'Complaints', ar: 'الشكاوى' },
  totalUsers: { en: 'Total Users', ar: 'إجمالي المستخدمين' },
  activeUsers: { en: 'Active Users', ar: 'المستخدمون النشطون' },
  blockedUsers: { en: 'Blocked Users', ar: 'المستخدمون المحظورون' },
  totalServices: { en: 'Total Services', ar: 'إجمالي الخدمات' },
  totalComplaints: { en: 'Total Complaints', ar: 'إجمالي الشكاوى' },
  resolvedComplaints: { en: 'Resolved Complaints', ar: 'الشكاوى المحلولة' },
  rejectedComplaints: { en: 'Rejected Complaints', ar: 'الشكاوى المرفوضة' },
  pendingComplaints: { en: 'Pending Complaints', ar: 'الشكاوى المعلقة' },
}

export const reportsMock = [
  {
    id: 'users',
    title: reportsCopy.users,
    icon: 'mdi-account-group-outline',
    metrics: [
      { label: reportsCopy.totalUsers, value: '12,486' },
      { label: reportsCopy.activeUsers, value: '9,842' },
      { label: reportsCopy.blockedUsers, value: '164' },
    ],
  },
  {
    id: 'services',
    title: reportsCopy.services,
    icon: 'mdi-briefcase-outline',
    metrics: [
      { label: reportsCopy.totalServices, value: '1,276' },
    ],
  },
  {
    id: 'complaints',
    title: reportsCopy.complaints,
    icon: 'mdi-message-alert-outline',
    metrics: [
      { label: reportsCopy.totalComplaints, value: '462' },
      { label: reportsCopy.resolvedComplaints, value: '398' },
      { label: reportsCopy.rejectedComplaints, value: '37' },
      { label: reportsCopy.pendingComplaints, value: '27' },
    ],
  },
]
