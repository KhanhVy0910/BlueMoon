export type Role = 'ADMIN' | 'MANAGER' | 'ACCOUNTANT' | 'TECHNICIAN' | 'SECURITY' | 'RESIDENT'

export interface User {
  id: number
  username: string
  email: string
  fullName: string
  phone?: string
  role: Role
  department?: string
  status: string
  residentId?: number | null
  createdAt?: string
  lastLoginAt?: string
  hasCompletedOnboarding?: boolean
}

export interface Building {
  id: number
  code: string
  name: string
  address?: string
  status: string
  created_at?: string
  floors?: number
  floorCount?: number
  apartmentCount?: number
  occupied?: number
  vacant?: number
  maintenance?: number
  debt?: number
  createdAt?: string
}

export interface Floor {
  id: number
  buildingId: number
  buildingCode?: string
  buildingName?: string
  floorNumber: number
  name: string
  status: string
  apartmentCount?: number
  occupied?: number
}

export interface Apartment {
  id: number
  code: string
  buildingId: number
  buildingCode?: string
  buildingName?: string
  floorId: number
  floorNumber?: number
  area: number
  type: string
  status: string
  ownerId?: number | null
  ownerName?: string
  residentCount?: number
  debt?: number
  createdAt?: string
}

export interface Resident {
  id: number
  code: string
  fullName: string
  phone?: string
  email?: string
  apartmentId?: number | null
  apartmentCode?: string
  buildingCode?: string
  buildingName?: string
  relationship?: string
  startDate?: string
  endDate?: string
  status: string
  createdAt?: string
}

export interface FeeType {
  id: number
  code: string
  name: string
  category: string
  unit: string
  formula: string
  unitPrice: number
  startDate?: string
  endDate?: string
  status: string
}

export interface BillingPeriod {
  id: number
  code: string
  name: string
  startDate: string
  endDate: string
  status: string
}

export interface MeterReading {
  id: number
  apartmentId: number
  apartmentCode?: string
  buildingId?: number
  buildingCode?: string
  periodId: number
  periodName?: string
  meterType: string
  previousValue: number
  currentValue: number
  consumption: number
  recordedBy?: string
  recordedAt?: string
  status: string
}

export interface Invoice {
  id: number
  code: string
  apartmentId: number
  apartmentCode?: string
  buildingId?: number
  periodId: number
  periodName?: string
  issuedAt: string
  dueDate: string
  status: string
  totalAmount: number
  paidAmount: number
  debt: number
  overdueDays: number
  note?: string
  items?: InvoiceItem[]
  paymentList?: Payment[]
  history?: AuditLog[]
  periodStart?: string
  periodEnd?: string
}

export interface InvoiceItem {
  id?: number
  feeTypeId?: number
  feeTypeCode?: string
  feeTypeName?: string
  description: string
  quantity: number
  unitPrice: number
  amount: number
}

export interface Payment {
  id: number
  code: string
  invoiceId: number
  invoiceCode?: string
  apartmentId: number
  apartmentCode?: string
  buildingId?: number
  amount: number
  method: string
  paidAt: string
  recordedBy?: string
  status: string
  note?: string
}

export interface MaintenanceRequest {
  id: number
  code: string
  title: string
  description?: string
  apartmentId?: number
  apartmentCode?: string
  buildingCode?: string
  createdBy?: number
  residentName?: string
  category: string
  priority: string
  status: string
  assignedTo?: string
  location?: string
  dueDate?: string
  createdAt: string
  completedAt?: string
  rating?: number
  ratingComment?: string
  overdue?: boolean
  comments?: RequestComment[]
  attachments?: RequestAttachment[]
  apartmentResidents?: Resident[]
}

export interface RentalContract {
  id: number
  apartmentId: number
  apartmentCode?: string
  buildingId?: number
  buildingCode?: string
  buildingName?: string
  residentId: number
  residentCode?: string
  residentName?: string
  phone?: string
  startDate: string
  endDate?: string
  rentAmount: number
  deposit: number
  status: string
  note?: string
  createdAt?: string
}

export interface RequestAttachment {
  id: number
  requestId: number
  fileName: string
  filePath: string
  uploadedBy?: string
  createdAt: string
}

export interface RequestComment {
  id: number
  requestId?: number
  userName: string
  content: string
  internalNote?: boolean
  createdAt: string
}

export interface Announcement {
  id: number
  title: string
  content: string
  category: string
  priority: string
  targetType: string
  targetValue?: string
  status: string
  publishedAt?: string
  endsAt?: string
  createdBy?: string
  totalRecipients: number
  readCount: number
  attachmentName?: string
  createdAt?: string
  read?: boolean
}

export interface Vehicle {
  id: number
  plateNumber: string
  vehicleType: string
  apartmentId: number
  apartmentCode?: string
  buildingCode?: string
  ownerName?: string
  cardCode?: string
  slot?: string
  registeredAt: string
  status: string
}

export interface Visitor {
  id: number
  confirmationCode?: string
  visitorName: string
  apartmentId: number
  apartmentCode?: string
  buildingCode?: string
  registrantName?: string
  expectedAt: string
  checkedInAt?: string
  checkedOutAt?: string
  confirmedBy?: string
  status: string
  note?: string
  createdAt?: string
}

export interface Facility {
  id: number
  code: string
  name: string
  buildingId: number
  buildingCode?: string
  location?: string
  installedAt?: string
  lastCheckAt?: string
  nextMaintenanceAt?: string
  status: string
  manufacturer?: string
  scheduleList?: MaintenanceSchedule[]
  costTotal?: number
}

export interface MaintenanceSchedule {
  id: number
  facilityId: number
  facilityName?: string
  facilityCode?: string
  buildingCode?: string
  title: string
  scheduledAt: string
  assignedTo?: string
  status: string
  priority: string
  result?: string
  cost: number
  materials?: string
  completedAt?: string
}

export interface Feedback {
  id: number
  residentId?: number
  residentName: string
  apartmentCode?: string
  service: string
  rating: number
  content?: string
  reply?: string
  replyStatus: string
  createdAt: string
}

export interface AuditLog {
  id: number
  username: string
  action: string
  entityType: string
  entityId?: string
  result: string
  details?: string
  createdAt: string
}

export interface Setting {
  id: number
  settingKey: string
  settingValue?: string
  description?: string
}

export interface RoleInfo {
  id: number
  code: string
  name: string
  description?: string
}

export interface Permission {
  module: string
  view: boolean
  create: boolean
  edit: boolean
  delete: boolean
  approve: boolean
}

export interface DashboardData {
  totalApartments: number
  occupiedApartments: number
  vacantApartments: number
  maintenanceApartments: number
  occupancyRate: number
  totalResidents: number
  collectedThisMonth: number
  previousCollected: number
  totalDebt: number
  openRequests: number
  urgentRequests: number
  newRequests: number
  overdueMaintenance: number
  dueSoonMaintenance: number
  monthly: { label: string; revenue: number; cost: number }[]
  labels: string[]
  revenueSeries: number[]
  costSeries: number[]
  debtByBuilding: { id: number; code: string; name: string; debt: number; apartments: number; percent: number }[]
  recentRequests: MaintenanceRequest[]
  announcements: Announcement[]
  tasks: { priority: string; title: string; subject: string; due: string; link: string }[]
  apartmentStatus: { occupied: number; vacant: number; maintenance: number }
  currentPeriod?: BillingPeriod
}

export interface FinanceOverview {
  totalInvoiced: number
  totalPaid: number
  totalDebt: number
  overdueCount: number
  invoiceCount: number
  monthly: { periodId: number; label: string; required: number; collected: number }[]
  statusBreakdown: { status: string; count: number; amount: number }[]
  upcoming: Invoice[]
}

export interface DebtData {
  totalDebt: number
  apartmentCount: number
  overdueDebt: number
  overdue30Count: number
  rows: {
    apartmentId: number
    apartmentCode: string
    buildingCode: string
    buildingName: string
    total: number
    paid: number
    debt: number
    overdueDays: number
    overdueDebt: number
    oldestInvoice: string
    invoiceCount: number
  }[]
}

export interface ReportColumn {
  key: string
  label: string
  type: 'text' | 'number' | 'currency' | 'percent' | 'date' | 'datetime'
}

export interface ReportData {
  title: string
  kpis: { label: string; value: number; type: string }[]
  chart: { labels: string[]; series: { name: string; data: number[] }[] }
  columns: ReportColumn[]
  rows: Record<string, unknown>[]
}

export interface ResidentHome {
  resident: Resident
  apartment?: Apartment
  totalDue: number
  unpaidInvoices: number
  processingRequests: number
  unreadAnnouncements: number
  latestInvoice?: Invoice | null
  invoiceList: Invoice[]
  paymentList: Payment[]
  requestList: MaintenanceRequest[]
  announcementList: Announcement[]
  visitorList: Visitor[]
  vehicleList: Vehicle[]
}
