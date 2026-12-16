import dayjs from 'dayjs'

export const money = (value?: number | null) => {
  const number = Number(value ?? 0)
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(number))} đ`
}

export const number = (value?: number | null) => new Intl.NumberFormat('vi-VN').format(Number(value ?? 0))

export const compactMoney = (value?: number | null) => {
  const n = Number(value ?? 0)
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2).replace('.', ',')} tỷ đ`
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} triệu đ`
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)} nghìn đ`
  return money(n)
}

export const compactNumber = (value?: number | null) => {
  const n = Number(value ?? 0)
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace('.', ',')}B`
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')}M`
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)}K`
  return number(n)
}

export const date = (value?: string | null) => (value ? dayjs(value).format('DD/MM/YYYY') : '—')
export const dateTime = (value?: string | null) => (value ? dayjs(value).format('DD/MM/YYYY HH:mm') : '—')
export const dateInput = (value?: string | null) => (value ? dayjs(value) : undefined)
export const percent = (value?: number | null) => `${Number(value ?? 0).toFixed(1).replace('.', ',')}%`

export const fullNameInitials = (name?: string) => {
  if (!name) return 'BM'
  return name
    .split(' ')
    .filter(Boolean)
    .slice(-2)
    .map((word) => word[0])
    .join('')
    .toUpperCase()
}

export const statusLabels: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngừng hoạt động',
  OCCUPIED: 'Đang sử dụng',
  VACANT: 'Trống',
  MAINTENANCE: 'Đang bảo trì',
  DRAFT: 'Bản nháp',
  ISSUED: 'Đã phát hành',
  PARTIALLY_PAID: 'Thanh toán một phần',
  PAID: 'Đã thanh toán',
  OVERDUE: 'Quá hạn',
  CANCELLED: 'Đã hủy',
  PENDING: 'Chờ xử lý',
  APPROVED: 'Đã duyệt',
  PENDING_PHYSICAL: 'Chờ kế toán xác nhận thẻ vật lý',
  READY_FOR_PICKUP: 'Sẵn sàng nhận thẻ',
  IN_PROGRESS: 'Đang xử lý',
  COMPLETED: 'Đã hoàn thành',
  PUBLISHED: 'Đã đăng',
  ENDED: 'Đã kết thúc',
  VERIFIED: 'Đã xác minh',
  REJECTED: 'Từ chối',
  CLOSED: 'Đã đóng',
  OPEN: 'Đang mở',
  CONFIRMED: 'Đã xác nhận',
  FAILED: 'Thất bại',
  AVAILABLE: 'Sẵn sàng',
  BLOCKED: 'Tạm khóa',
  LOST: 'Báo mất',
  RETIRED: 'Ngừng sử dụng',
  CLOSED_HOUSEHOLD: 'Đã đóng',
  SUCCESS: 'Thành công',
}

export const statusColors: Record<string, string> = {
  ACTIVE: 'success',
  INACTIVE: 'default',
  OCCUPIED: 'success',
  VACANT: 'default',
  MAINTENANCE: 'warning',
  DRAFT: 'default',
  ISSUED: 'processing',
  PARTIALLY_PAID: 'warning',
  PAID: 'success',
  OVERDUE: 'error',
  CANCELLED: 'default',
  PENDING: 'warning',
  APPROVED: 'processing',
  PENDING_PHYSICAL: 'warning',
  READY_FOR_PICKUP: 'processing',
  IN_PROGRESS: 'processing',
  COMPLETED: 'success',
  PUBLISHED: 'success',
  ENDED: 'default',
  VERIFIED: 'success',
  REJECTED: 'error',
  CLOSED: 'default',
  OPEN: 'processing',
  CONFIRMED: 'success',
  FAILED: 'error',
  AVAILABLE: 'blue',
  BLOCKED: 'default',
  LOST: 'error',
  RETIRED: 'default',
  SUCCESS: 'success',
}

export const roleLabels: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  ACCOUNTANT: 'Kế toán',
  RESIDENT: 'Cư dân',
}

export const relationshipLabels: Record<string, string> = {
  OWNER: 'Chủ sở hữu',
  TENANT: 'Người thuê',
  FAMILY_MEMBER: 'Thành viên gia đình',
  HEAD: 'Chủ hộ',
  SPOUSE: 'Vợ/Chồng',
  CHILD: 'Con',
  PARENT: 'Cha/Mẹ',
  SIBLING: 'Anh/Chị/Em',
  OTHER: 'Khác',
}

export const residenceTypeLabels: Record<string, string> = {
  PERMANENT: 'Thường trú',
  TEMPORARY: 'Tạm trú',
}

export const genderLabels: Record<string, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
}

export const changeTypeLabels: Record<string, string> = {
  BIRTH: 'Sinh',
  DEATH: 'Tử',
  MOVE_IN: 'Chuyển đến',
  MOVE_OUT: 'Chuyển đi',
  HOUSEHOLD_TRANSFER: 'Chuyển hộ',
}

export const registrationTypeLabels: Record<string, string> = {
  TEMP_RESIDENCE: 'Tạm trú',
  TEMP_ABSENCE: 'Tạm vắng',
}

export const vehicleTypeLabels: Record<string, string> = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
  ELECTRIC_BICYCLE: 'Xe đạp điện',
  ELECTRIC_MOTORBIKE: 'Xe máy điện',
}

export const meterTypeLabels: Record<string, string> = {
  ELECTRICITY: 'Điện',
  WATER: 'Nước',
}

export const calculationMethodLabels: Record<string, string> = {
  PER_AREA: 'Theo diện tích',
  PER_USAGE: 'Theo chỉ số',
  PER_QUANTITY: 'Theo số lượng',
  FIXED: 'Cố định',
  FREE_AMOUNT: 'Tự nguyện',
}

export const dataSourceLabels: Record<string, string> = {
  APARTMENT: 'Căn hộ',
  METER: 'Công tơ',
  VEHICLE: 'Phương tiện',
  MANUAL: 'Thủ công',
}

export const feeCategoryLabels: Record<string, string> = {
  MANDATORY: 'Bắt buộc',
  VOLUNTARY: 'Tự nguyện',
}

export const paymentMethodLabels: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
}

export const maintenanceCategoryLabels: Record<string, string> = {
  ELECTRICAL: 'Điện',
  PLUMBING: 'Nước',
  ELEVATOR: 'Thang máy',
  AIR_CONDITIONING: 'Điều hòa',
  STRUCTURE: 'Kết cấu',
  OTHER: 'Khác',
}

export const audienceLabels: Record<string, string> = {
  ALL: 'Tất cả',
  BUILDING: 'Theo tòa nhà',
  RESIDENTS: 'Cư dân',
  CUSTOM: 'Tùy chọn',
}

export const usageTypeLabels: Record<string, string> = {
  ELEVATOR: 'Thang máy',
  PARKING: 'Gửi xe',
  MULTI_PURPOSE: 'Đa năng',
}

export const endReasonLabels: Record<string, string> = {
  RETURNED: 'Đã trả thẻ',
  LOST: 'Báo mất',
  CANCELLED: 'Hủy',
}

export const residentApartmentRole = (apartment: { isHead?: boolean; relationType?: string | null }) => {
  if (apartment.isHead) return 'Chủ hộ'
  if (apartment.relationType === 'OWNER') return 'Chủ sở hữu'
  if (apartment.relationType === 'TENANT') return 'Người thuê'
  if (apartment.relationType === 'FAMILY_MEMBER') return 'Thành viên hộ'
  return 'Thành viên hộ'
}

export const residentApartmentLiving = (apartment: { isLiving?: boolean }) =>
  apartment.isLiving ? 'Đang ở' : 'Không ở'

export type CsvColumn = { key: string; label: string; format?: (value: unknown, row: Record<string, unknown>) => string }

export const exportCsv = (filename: string, rows: Record<string, unknown>[], columns: CsvColumn[]) => {
  const header = columns.map((c) => `"${c.label.replace(/"/g, '""')}"`).join(',')
  const body = rows
    .map((row) =>
      columns
        .map((c) => {
          const raw = c.format ? c.format(row[c.key], row) : row[c.key]
          return `"${String(raw ?? '').replace(/"/g, '""')}"`
        })
        .join(','),
    )
    .join('\n')
  const blob = new Blob([`\ufeff${header}\n${body}`], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.download = filename
  link.click()
  URL.revokeObjectURL(link.href)
}

export const currentMonthLabel = () => `Tháng ${dayjs().format('MM/YYYY')}`
