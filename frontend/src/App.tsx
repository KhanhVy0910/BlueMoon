import { useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button, Result, Spin } from 'antd'
import { useAuth } from './context/AuthContext'
import { canAccess, HOME_BY_ROLE, STAFF_ROLES } from './lib/access'
import type { Role } from './types'
import { AdminLayout } from './layouts/AdminLayout'
import { ResidentLayout } from './layouts/ResidentLayout'
import { LoginPage } from './pages/LoginPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { ProfilePage } from './pages/ProfilePage'
import { DashboardPage } from './pages/admin/DashboardPage'
import { BuildingsPage } from './pages/admin/BuildingsPage'
import { FloorsPage } from './pages/admin/FloorsPage'
import { ApartmentsPage } from './pages/admin/ApartmentsPage'
import { HouseholdsPage } from './pages/admin/HouseholdsPage'
import { ResidentsPage } from './pages/admin/ResidentsPage'
import { ResidentRecordsPage } from './pages/admin/ResidentRecordsPage'
import { FeeTypesPage } from './pages/admin/FeeTypesPage'
import { BillingPeriodsPage } from './pages/admin/BillingPeriodsPage'
import { MetersPage } from './pages/admin/MetersPage'
import { MeterReadingsPage } from './pages/admin/MeterReadingsPage'
import { InvoicesPage } from './pages/admin/InvoicesPage'
import { PaymentsPage } from './pages/admin/PaymentsPage'
import { DebtsPage } from './pages/admin/DebtsPage'
import { VehiclesPage } from './pages/admin/VehiclesPage'
import { VehicleRegistrationsPage } from './pages/admin/VehicleRegistrationsPage'
import { AccessCardsPage } from './pages/admin/AccessCardsPage'
import { CardAssignmentsPage } from './pages/admin/CardAssignmentsPage'
import { MaintenancePage } from './pages/admin/MaintenancePage'
import { AnnouncementsPage } from './pages/admin/AnnouncementsPage'
import { ReportsPage } from './pages/admin/ReportsPage'
import { UsersPage } from './pages/admin/UsersPage'
import { AuditLogsPage } from './pages/admin/AuditLogsPage'
import { ResidentHomePage } from './pages/resident/ResidentHomePage'
import { ResidentApartmentsPage } from './pages/resident/ResidentApartmentsPage'
import { ResidentInvoicesPage } from './pages/resident/ResidentInvoicesPage'
import { ResidentInvoiceDetailPage } from './pages/resident/ResidentInvoiceDetailPage'
import { ResidentPaymentsPage } from './pages/resident/ResidentPaymentsPage'
import { ResidentMaintenancePage } from './pages/resident/ResidentMaintenancePage'
import { ResidentAnnouncementsPage } from './pages/resident/ResidentAnnouncementsPage'
import { ResidentVehiclesPage } from './pages/resident/ResidentVehiclesPage'
import { ResidentCardsPage } from './pages/resident/ResidentCardsPage'
import { ResidentProfilePage } from './pages/resident/ResidentProfilePage'

function FullScreenLoading() {
  return (
    <div className="bm-error-page">
      <Spin size="large" />
    </div>
  )
}

function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role]} replace />
  }
  return <>{children}</>
}

function GuestOnly({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoading />
  if (user) return <Navigate to={HOME_BY_ROLE[user.role]} replace />
  return <>{children}</>
}

function AccessGate() {
  const { user } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  if (user && !canAccess(user.role, location.pathname)) {
    return (
      <div className="bm-error-page">
        <Result
          status="403"
          title="Không có quyền truy cập"
          subTitle="Tài khoản của bạn không được phân quyền cho phân hệ này."
          extra={
            <Button type="primary" onClick={() => navigate(HOME_BY_ROLE[user.role])}>
              Về trang chủ
            </Button>
          }
        />
      </div>
    )
  }
  return <Outlet />
}

function RootRedirect() {
  const { user, loading } = useAuth()
  if (loading) return <FullScreenLoading />
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={HOME_BY_ROLE[user.role]} replace />
}

function NotFound() {
  const { user } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="bm-error-page">
      <Result
        status="404"
        title="Không tìm thấy trang"
        subTitle="Đường dẫn không tồn tại hoặc đã được thay đổi."
        extra={
          <Button type="primary" onClick={() => navigate(user ? HOME_BY_ROLE[user.role] : '/login')}>
            Về trang chủ
          </Button>
        }
      />
    </div>
  )
}

export default function App() {
  useEffect(() => {
    document.title = 'Blue Moon · Quản lý chung cư'
  }, [])

  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/admin"
        element={
          <RequireAuth roles={STAFF_ROLES}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route element={<AccessGate />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="buildings" element={<BuildingsPage />} />
          <Route path="floors" element={<FloorsPage />} />
          <Route path="apartments" element={<ApartmentsPage />} />
          <Route path="households" element={<HouseholdsPage />} />
          <Route path="residents" element={<ResidentsPage />} />
          <Route path="resident-records" element={<ResidentRecordsPage />} />
          <Route path="finance/fee-types" element={<FeeTypesPage />} />
          <Route path="finance/billing-periods" element={<BillingPeriodsPage />} />
          <Route path="finance/invoices" element={<InvoicesPage />} />
          <Route path="finance/payments" element={<PaymentsPage />} />
          <Route path="finance/debts" element={<DebtsPage />} />
          <Route path="meters" element={<MetersPage />} />
          <Route path="meter-readings" element={<MeterReadingsPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="vehicle-registrations" element={<VehicleRegistrationsPage />} />
          <Route path="access-cards" element={<AccessCardsPage />} />
          <Route path="card-assignments" element={<CardAssignmentsPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
        </Route>
      </Route>

      <Route
        path="/profile"
        element={
          <RequireAuth roles={STAFF_ROLES}>
            <AdminLayout />
          </RequireAuth>
        }
      >
        <Route index element={<ProfilePage />} />
      </Route>

      <Route
        path="/resident"
        element={
          <RequireAuth roles={['RESIDENT']}>
            <ResidentLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="home" replace />} />
        <Route path="home" element={<ResidentHomePage />} />
        <Route path="apartments" element={<ResidentApartmentsPage />} />
        <Route path="invoices" element={<ResidentInvoicesPage />} />
        <Route path="invoices/:id" element={<ResidentInvoiceDetailPage />} />
        <Route path="payments" element={<ResidentPaymentsPage />} />
        <Route path="maintenance" element={<ResidentMaintenancePage />} />
        <Route path="announcements" element={<ResidentAnnouncementsPage />} />
        <Route path="vehicles" element={<ResidentVehiclesPage />} />
        <Route path="cards" element={<ResidentCardsPage />} />
        <Route path="profile" element={<ResidentProfilePage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
