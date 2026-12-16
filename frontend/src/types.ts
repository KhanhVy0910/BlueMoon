export type Role = 'ADMIN' | 'ACCOUNTANT' | 'RESIDENT'

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface MatchedResident {
  id: number
  residentCode: string
  fullName: string
  idNumber?: string
  phone?: string
  email?: string
  apartmentCode?: string
  alreadyLinked: boolean
  warnings: string[]
}

export interface User {
  id: number
  username: string
  email: string
  fullName: string
  phone?: string
  role: Role
  roleId?: number
  isLocked?: boolean
  approvalStatus?: ApprovalStatus
  requestedApartmentCode?: string
  requestedIdNumber?: string
  rejectionReason?: string
  approvedBy?: number
  approvedAt?: string
  residentId?: number
  residentCode?: string
  residentName?: string
  matchedResident?: MatchedResident | null
  hasCompletedOnboarding?: boolean
  createdAt?: string
  lastLoginAt?: string
}

export interface RoleInfo {
  id: number
  code: string
  name: string
  description?: string
  isActive: boolean
}

export interface Building {
  id: number
  code: string
  name: string
  status: string
  note?: string
  floorCount?: number
  apartmentCount?: number
  occupied?: number
  vacant?: number
  debt?: number
  createdAt?: string
}

export interface Floor {
  id: number
  buildingId: number
  buildingCode?: string
  buildingName?: string
  floorNumber: number
  status: string
  apartmentCount?: number
  occupied?: number
}

export interface Apartment {
  id: number
  apartmentCode: string
  code?: string
  floorId: number
  floorNumber?: number
  buildingId?: number
  buildingCode?: string
  buildingName?: string
  area: number
  apartmentType: string
  type?: string
  status: string
  note?: string
  householdId?: number | null
  householdCode?: string
  headName?: string
  residentCount?: number
  debt?: number
  relationType?: string | null
  isHead?: boolean
  isLiving?: boolean
  createdAt?: string
}

export interface ApartmentStatusHistory {
  id: number
  oldStatus?: string
  newStatus: string
  reason?: string
  changedBy?: number
  changedAt?: string
}

export interface Household {
  id: number
  householdCode: string
  apartmentId: number
  apartmentCode: string
  status: string
  headName?: string
  memberCount?: number
  createdAt?: string
}

export interface Resident {
  id: number
  residentCode: string
  code?: string
  userId?: number | null
  householdId?: number | null
  householdCode?: string
  apartmentId?: number | null
  apartmentCode?: string
  fullName: string
  dob?: string
  gender?: string
  idNumber?: string
  phone?: string
  email?: string
  relationshipToHead: string
  relationship?: string
  residenceType: string
  status: string
  relatedApartments?: string
  createdAt?: string
}

export interface ResidentRelation {
  id: number
  residentId: number
  residentName: string
  residentCode: string
  apartmentId: number
  apartmentCode: string
  relationshipType: string
  startDate: string
  endDate?: string
  status: string
}

export interface ResidentChange {
  id: number
  residentId: number
  residentName: string
  changeDate: string
  changeType: string
  fromHouseholdId?: number | null
  fromHouseholdCode?: string
  toHouseholdId?: number | null
  toHouseholdCode?: string
  note?: string
  recordedBy?: number
  createdAt?: string
}

export interface ResidenceRegistration {
  id: number
  residentId: number
  residentName: string
  registrationType: string
  startDate: string
  endDate?: string
  otherAddress: string
  reason?: string
  recordedBy?: number
  createdAt?: string
}

export interface FeeType {
  id: number
  code: string
  name: string
  category: string
  calculationMethod: string
  dataSource: string
  meterType?: string | null
  vehicleType?: string | null
  unit?: string
  defaultUnitPrice?: number | null
  isActive: boolean
  description?: string
  createdAt?: string
}

export interface BillingPeriod {
  id: number
  code: string
  name: string
  startDate: string
  endDate: string
  dueDate: string
  status: string
  note?: string
  invoiceCount?: number
  totalAmount?: number
  paidAmount?: number
  createdAt?: string
}

export interface Meter {
  id: number
  meterCode: string
  apartmentId: number
  apartmentCode: string
  meterType: string
  initialReading: number
  installedDate?: string
  status: string
  note?: string
  createdAt?: string
}

export interface MeterReading {
  id: number
  meterId: number
  meterCode: string
  meterType: string
  apartmentId?: number
  apartmentCode: string
  billingPeriodId: number
  periodName: string
  startReading: number
  endReading: number
  consumption: number
  readingDate: string
  status: string
  rejectionReason?: string
  note?: string
  verifiedAt?: string
}

export interface Invoice {
  id: number
  invoiceNumber: string
  code?: string
  apartmentId: number
  apartmentCode: string
  billingPeriodId: number
  periodId?: number
  periodName: string
  dueDate: string
  status: string
  totalAmount: number
  paidAmount: number
  debt: number
  overdueDays: number
  issuedAt?: string
  cancelledAt?: string
  cancelReason?: string
  note?: string
  createdAt?: string
  items?: InvoiceItem[]
}

export interface InvoiceItem {
  id: number
  invoiceId: number
  feeTypeId: number
  feeTypeName?: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  amount: number
  meterReadingId?: number | null
}

export interface PaymentAllocationItem {
  feeTypeName?: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
  amount: number
}

export interface PaymentAllocation {
  invoiceId: number
  invoiceNumber: string
  amount: number
  apartmentId?: number
  apartmentCode?: string
  periodName?: string
  invoiceTotal?: number
  invoiceStatus?: string
  items?: PaymentAllocationItem[]
}

export interface Payment {
  id: number
  paymentNumber: string
  code?: string
  paymentMethod: string
  method?: string
  amount: number
  status: string
  transactionRef?: string
  paidAt?: string
  confirmedAt?: string
  note?: string
  allocations?: PaymentAllocation[]
  createdAt?: string
}

export interface Vehicle {
  id: number
  licensePlate: string
  vehicleType: string
  brand?: string
  color?: string
  createdAt?: string
  registrationId?: number | null
  registrationStatus?: string | null
  apartmentId?: number | null
  apartmentCode?: string
  residentId?: number | null
  residentName?: string
  cardCode?: string
  cardUsageType?: string
}

export interface VehicleRegistration {
  id: number
  vehicleId: number
  licensePlate: string
  vehicleType: string
  brand?: string
  color?: string
  residentId: number
  residentName: string
  apartmentId: number
  apartmentCode: string
  startDate: string
  endDate?: string
  status: string
  approvedAt?: string
  note?: string
  rejectionReason?: string
  createdAt?: string
  cardCode?: string
}

export interface AccessCard {
  id: number
  cardCode: string
  status: string
  cardType?: string
  note?: string
  currentResidentId?: number | null
  currentResidentName?: string
  currentAssignmentId?: number | null
  currentFulfillmentStatus?: string | null
  currentUsageType?: string | null
  currentApartmentId?: number | null
  currentApartmentCode?: string
  currentLicensePlate?: string
  createdAt?: string
}

export interface CardRequest {
  id: number
  residentId: number
  residentName: string
  apartmentId: number
  apartmentCode: string
  usageType: string
  vehicleRegistrationId: number
  licensePlate: string
  vehicleType?: string
  status: string
  note?: string
  rejectionReason?: string
  assignmentId?: number | null
  cardCode?: string
  approvedBy?: number | null
  approvedAt?: string
  createdAt?: string
}

export interface UserNotification {
  id: number
  title: string
  content: string
  type: string
  link?: string | null
  readAt?: string | null
  createdAt?: string
}

export interface CardAssignment {
  id: number
  cardId: number
  cardCode: string
  residentId: number
  residentName: string
  apartmentId: number
  apartmentCode: string
  usageType: string
  vehicleRegistrationId?: number | null
  licensePlate?: string
  issuedAt?: string
  endedAt?: string
  endReason?: string
  fulfillmentStatus?: string
  physicalConfirmedAt?: string
  deliveredAt?: string
  note?: string
}

export interface Announcement {
  id: number
  title: string
  content: string
  isImportant: boolean
  status: string
  audience: string
  targetValue?: string
  publishedAt?: string
  createdBy?: number
  recipientCount?: number
  readCount?: number
  readAt?: string
  isRead?: boolean
  createdAt?: string
}

export interface MaintenanceRequest {
  id: number
  title: string
  description?: string
  category: string
  apartmentId?: number | null
  apartmentCode?: string
  locationText: string
  location?: string
  status: string
  reportedBy?: number
  handledBy?: number
  resolutionNote?: string
  createdAt?: string
  completedAt?: string
}

export interface AuditLog {
  id: number
  userId?: number
  username: string
  fullName: string
  action: string
  entityType: string
  entityId?: number
  status: string
  details?: string
  ipAddress?: string
  createdAt?: string
}

export interface DashboardSummary {
  apartments: number
  occupied: number
  vacant: number
  maintenanceApartments: number
  residents: number
  invoiceTotal: number
  invoicePaid: number
  debt: number
  unpaidInvoices: number
  overdueInvoices: number
  pendingPayments: number
  pendingMaintenance: number
  inProgressMaintenance: number
  pendingReadings: number
  debtApartmentCount: number
  recentInvoices: Invoice[]
}

export interface FinanceOverview {
  apartmentCount: number
  occupied: number
  vacant: number
  invoiceCount: number
  totalAmount: number
  paidAmount: number
  debt: number
  unpaidInvoices: number
  overdueInvoices: number
  pendingPayments: number
  pendingReadings: number
}

export interface ResidentHome {
  resident: Resident
  apartments: Apartment[]
  debt: number
  openInvoices: number
  openRequests: number
  unreadAnnouncements: number
  vehicles: number
}
