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
import { DashboardPage } from './pages/admin/DashboardPage'
import { BuildingsPage } from './pages/admin/BuildingsPage'
import { FloorsPage } from './pages/admin/FloorsPage'
import { ApartmentsPage } from './pages/admin/ApartmentsPage'
import { ApartmentDetailPage } from './pages/admin/ApartmentDetailPage'
import { ContractsPage } from './pages/admin/ContractsPage'
import { ResidentsPage } from './pages/admin/ResidentsPage'
import { ResidentDetailPage } from './pages/admin/ResidentDetailPage'
import { FinanceOverviewPage } from './pages/admin/FinanceOverviewPage'
import { FeeTypesPage } from './pages/admin/FeeTypesPage'
import { MeterReadingsPage } from './pages/admin/MeterReadingsPage'
import { InvoicesPage } from './pages/admin/InvoicesPage'
import { InvoiceDetailPage } from './pages/admin/InvoiceDetailPage'
import { PaymentsPage } from './pages/admin/PaymentsPage'
import { DebtsPage } from './pages/admin/DebtsPage'
import { RequestsPage } from './pages/admin/RequestsPage'
import { RequestDetailPage } from './pages/admin/RequestDetailPage'
import { AnnouncementsPage } from './pages/admin/AnnouncementsPage'
import { FeedbackPage } from './pages/admin/FeedbackPage'
import { VehiclesPage } from './pages/admin/VehiclesPage'
import { VisitorsPage } from './pages/admin/VisitorsPage'
import { FacilitiesPage } from './pages/admin/FacilitiesPage'
import { MaintenancePage } from './pages/admin/MaintenancePage'
import { ReportsPage } from './pages/admin/ReportsPage'
import { UsersPage } from './pages/admin/UsersPage'
import { RolesPage } from './pages/admin/RolesPage'
import { AuditLogsPage } from './pages/admin/AuditLogsPage'
import { SettingsPage } from './pages/admin/SettingsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ResidentHomePage } from './pages/resident/ResidentHomePage'
import { ResidentApartmentsPage } from './pages/resident/ResidentApartmentsPage'
import { ResidentInvoicesPage } from './pages/resident/ResidentInvoicesPage'
import { ResidentInvoiceDetailPage } from './pages/resident/ResidentInvoiceDetailPage'
import { ResidentPaymentsPage } from './pages/resident/ResidentPaymentsPage'
import { ResidentRequestsPage } from './pages/resident/ResidentRequestsPage'
import { ResidentRequestDetailPage } from './pages/resident/ResidentRequestDetailPage'
import { ResidentAnnouncementsPage } from './pages/resident/ResidentAnnouncementsPage'
import { ResidentFeedbackPage } from './pages/resident/ResidentFeedbackPage'
import { ResidentVisitorsPage } from './pages/resident/ResidentVisitorsPage'
import { ResidentVehiclesPage } from './pages/resident/ResidentVehiclesPage'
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
    if (user.role === 'RESIDENT') return <Navigate to="/resident/home" replace />
    return <Navigate to="/admin/dashboard" replace />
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
          subTitle="Tài khoản của bạn không được phân quyền cho phân hệ này. Vui lòng liên hệ quản trị viên nếu cần hỗ trợ."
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
          <Button
            type="primary"
            onClick={() => navigate(user ? HOME_BY_ROLE[user.role] : '/login')}
          >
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
      <Route
        path="/login"
        element={
          <GuestOnly>
            <LoginPage />
          </GuestOnly>
        }
      />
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
          <Route path="apartments/:id" element={<ApartmentDetailPage />} />
          <Route path="contracts" element={<ContractsPage />} />
          <Route path="residents" element={<ResidentsPage />} />
          <Route path="residents/:id" element={<ResidentDetailPage />} />
          <Route path="finance" element={<FinanceOverviewPage />} />
          <Route path="finance/fee-types" element={<FeeTypesPage />} />
          <Route path="fee-types" element={<Navigate to="/admin/finance/fee-types" replace />} />
          <Route path="finance/meter-readings" element={<MeterReadingsPage />} />
          <Route path="meter-readings" element={<Navigate to="/admin/finance/meter-readings" replace />} />
          <Route path="finance/debts" element={<DebtsPage />} />
          <Route path="invoices" element={<InvoicesPage />} />
          <Route path="invoices/:id" element={<InvoiceDetailPage />} />
          <Route path="payments" element={<PaymentsPage />} />
          <Route path="requests" element={<RequestsPage />} />
          <Route path="requests/:id" element={<RequestDetailPage />} />
          <Route path="announcements" element={<AnnouncementsPage />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="visitors" element={<VisitorsPage />} />
          <Route path="facilities" element={<FacilitiesPage />} />
          <Route path="maintenance" element={<MaintenancePage />} />
          <Route path="reports" element={<ReportsPage />} />
          <Route path="users" element={<UsersPage />} />
          <Route path="roles" element={<RolesPage />} />
          <Route path="audit-logs" element={<AuditLogsPage />} />
          <Route path="settings" element={<SettingsPage />} />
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
        <Route path="requests" element={<ResidentRequestsPage />} />
        <Route path="requests/:id" element={<ResidentRequestDetailPage />} />
        <Route path="feedback" element={<ResidentFeedbackPage />} />
        <Route path="announcements" element={<ResidentAnnouncementsPage />} />
        <Route path="visitors" element={<ResidentVisitorsPage />} />
        <Route path="vehicles" element={<ResidentVehiclesPage />} />
        <Route path="profile" element={<ResidentProfilePage />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
