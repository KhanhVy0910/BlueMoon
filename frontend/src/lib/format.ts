import dayjs from 'dayjs'

export const money = (value?: number | null) => {
  const number = Number(value ?? 0)
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(number))} ₫`
}

export const number = (value?: number | null) => new Intl.NumberFormat('vi-VN').format(Number(value ?? 0))

export const compactMoney = (value?: number | null) => {
  const n = Number(value ?? 0)
  if (Math.abs(n) >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(2).replace('.', ',')} tỷ ₫`
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.', ',')} triệu ₫`
  if (Math.abs(n) >= 1_000) return `${Math.round(n / 1_000)} nghìn ₫`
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
  NEW: 'Mới tạo',
  RECEIVED: 'Đã tiếp nhận',
  PROCESSING: 'Đang xử lý',
  COMPLETED: 'Đã hoàn thành',
  PAUSED: 'Tạm hoãn',
  REJECTED: 'Từ chối',
  PENDING: 'Chờ phản hồi',
  REPLIED: 'Đã phản hồi',
  PUBLISHED: 'Đã đăng',
  SCHEDULED: 'Đã lên lịch',
  ENDED: 'Đã kết thúc',
  REGISTERED: 'Đã đăng ký',
  CHECKED_IN: 'Đang ở trong',
  CHECKED_OUT: 'Đã rời đi',
  EXPIRED: 'Hết hạn',
  TERMINATED: 'Đã thanh lý',
  VERIFIED: 'Đã xác minh',
  WARNING: 'Cần kiểm tra',
  CLOSED: 'Đã đóng',
  OPEN: 'Đang mở',
  CONFIRMED: 'Đã xác nhận',
  SUCCESS: 'Thành công',
  FAILED: 'Thất bại',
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
  NEW: 'blue',
  RECEIVED: 'cyan',
  PROCESSING: 'orange',
  COMPLETED: 'success',
  PAUSED: 'default',
  REJECTED: 'error',
  PENDING: 'warning',
  REPLIED: 'success',
  PUBLISHED: 'success',
  SCHEDULED: 'processing',
  ENDED: 'default',
  REGISTERED: 'blue',
  CHECKED_IN: 'orange',
  CHECKED_OUT: 'success',
  EXPIRED: 'default',
  TERMINATED: 'default',
  VERIFIED: 'success',
  WARNING: 'warning',
  CLOSED: 'default',
  OPEN: 'processing',
  CONFIRMED: 'success',
}

export const priorityLabels: Record<string, string> = {
  LOW: 'Thấp',
  NORMAL: 'Bình thường',
  HIGH: 'Cao',
  URGENT: 'Khẩn cấp',
}

export const priorityColors: Record<string, string> = {
  LOW: 'default',
  NORMAL: 'blue',
  HIGH: 'orange',
  URGENT: 'red',
}

export const relationshipLabels: Record<string, string> = {
  OWNER: 'Chủ sở hữu',
  TENANT: 'Người thuê',
  MEMBER: 'Thành viên',
}

export const vehicleTypeLabels: Record<string, string> = {
  MOTORBIKE: 'Xe máy',
  CAR: 'Ô tô',
  BICYCLE: 'Xe đạp',
  OTHER: 'Khác',
}

export const methodLabels: Record<string, string> = {
  CASH: 'Tiền mặt',
  BANK_TRANSFER: 'Chuyển khoản',
  MOMO: 'Ví MoMo',
  VNPAY: 'VNPAY',
}

export const announcementCategoryLabels: Record<string, string> = {
  MAINTENANCE: 'Bảo trì',
  SECURITY: 'An ninh',
  PAYMENT: 'Thanh toán',
  EVENT: 'Sự kiện',
  GENERAL: 'Chung',
}

export const feeCategoryLabels: Record<string, string> = {
  SERVICE: 'Phí dịch vụ',
  UTILITY: 'Điện nước',
  PARKING: 'Gửi xe',
  OTHER: 'Khác',
}

export const feeFormulaLabels: Record<string, string> = {
  AREA: 'Theo diện tích',
  METER: 'Theo chỉ số',
  QUANTITY: 'Theo số lượng',
  FIXED: 'Cố định',
}

export const roleLabels: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  MANAGER: 'Ban quản lý',
  ACCOUNTANT: 'Kế toán',
  TECHNICIAN: 'Nhân viên kỹ thuật',
  SECURITY: 'Lễ tân / Bảo vệ',
  RESIDENT: 'Cư dân',
}

export const serviceLabels: Record<string, string> = {
  Elevator: 'Thang máy',
  Cleaning: 'Vệ sinh',
  Security: 'An ninh',
  Technical: 'Kỹ thuật',
  Reception: 'Lễ tân',
  'Thang máy': 'Thang máy',
  'Vệ sinh': 'Vệ sinh',
  'An ninh': 'An ninh',
  'Kỹ thuật': 'Kỹ thuật',
  'Lễ tân': 'Lễ tân',
}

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

export const parseCsv = async (file: File): Promise<Record<string, string>[]> => {
  const text = await file.text()
  const lines = text.replace(/^\ufeff/, '').split(/\r?\n/).filter((line) => line.trim())
  if (lines.length < 2) return []
  const parseLine = (line: string) => {
    const cells: string[] = []
    let current = ''
    let quoted = false
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"') {
        if (quoted && line[i + 1] === '"') {
          current += '"'
          i++
        } else {
          quoted = !quoted
        }
      } else if (char === ',' && !quoted) {
        cells.push(current.trim())
        current = ''
      } else {
        current += char
      }
    }
    cells.push(current.trim())
    return cells
  }
  const headers = parseLine(lines[0])
  return lines.slice(1).map((line) => {
    const cells = parseLine(line)
    return Object.fromEntries(headers.map((header, index) => [header, cells[index] ?? '']))
  })
}

export const currentMonthLabel = () => `Tháng ${dayjs().format('MM/YYYY')}`
