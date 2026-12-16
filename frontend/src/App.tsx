import { useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { Button, Result } from 'antd'
import { useAuth } from './context/AuthContext'
import { canAccess, HOME_BY_ROLE, STAFF_ROLES } from './lib/access'
import { markBypassIntroOnce } from './lib/introFlow'
import './lib/lightTheme'
import { BlueMoonLoader, RouteProgressBar } from './components/PageLoader'
import { PostLoginSplash } from './components/PostLoginSplash'
import type { Role } from './types'
import { AdminLayout } from './layouts/AdminLayout'
import { ResidentLayout } from './layouts/ResidentLayout'
import { EntrySceneLayout } from './components/login/EntrySceneLayout'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { ForgotPasswordPage } from './pages/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/ResetPasswordPage'
import { ProfilePage } from './pages/ProfilePage'
import { AssistantProvider } from './context/AssistantContext'
import { DashboardPage } from './pages/admin/DashboardPage'
import { PropertyBuildingsPage } from './pages/admin/PropertyBuildingsPage'
import { PropertyFloorsPage } from './pages/admin/PropertyFloorsPage'
import { PropertyFloorApartmentsPage } from './pages/admin/PropertyFloorApartmentsPage'
import { PropertyApartmentDetailPage } from './pages/admin/PropertyApartmentDetailPage'
import { ResidentsHierarchyPage } from './pages/admin/ResidentsHierarchyPage'
import { HouseholdDetailPage } from './pages/admin/HouseholdDetailPage'
import { ResidentProfilePage as AdminResidentProfilePage } from './pages/admin/ResidentProfilePage'
import { ResidentRecordsPage } from './pages/admin/ResidentRecordsPage'
import { FinanceOverviewPage } from './pages/admin/FinanceOverviewPage'
import { FeeTypesPage } from './pages/admin/FeeTypesPage'
import { BillingPeriodsPage } from './pages/admin/BillingPeriodsPage'
import { MetersPage } from './pages/admin/MetersPage'
import { MeterReadingsPage } from './pages/admin/MeterReadingsPage'
import { InvoicesPage } from './pages/admin/InvoicesPage'
import { PaymentsPage } from './pages/admin/PaymentsPage'
import { DebtsPage } from './pages/admin/DebtsPage'
import { ReconciliationPage } from './pages/admin/ReconciliationPage'
import { VehiclesPage } from './pages/admin/VehiclesPage'
import { AccessCardsPage } from './pages/admin/AccessCardsPage'
import { MaintenancePage } from './pages/admin/MaintenancePage'
import { OperationsOverviewPage } from './pages/admin/OperationsOverviewPage'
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
  return <BlueMoonLoader label="Đang xác thực phiên làm việc..." />
}

function RequireAuth({ roles, children }: { roles?: Role[]; children: ReactNode }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullScreenLoading />
  if (!user) {
    markBypassIntroOnce()
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role]} replace />
  }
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
    <AssistantProvider>
      <RouteProgressBar />
      <PostLoginSplash />
      <Routes>
      <Route element={<EntrySceneLayout />}>
        <Route path="/" element={<LoginPage initialStage="intro" />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>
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
          <Route path="buildings" element={<PropertyBuildingsPage />} />
          <Route path="buildings/:buildingId" element={<PropertyFloorsPage />} />
          <Route path="buildings/:buildingId/floors/:floorId" element={<PropertyFloorApartmentsPage />} />
          <Route path="floors" element={<Navigate to="buildings" replace />} />
          <Route path="apartments" element={<Navigate to="buildings" replace />} />
          <Route path="apartments/:apartmentId" element={<PropertyApartmentDetailPage />} />
          <Route path="households" element={<Navigate to="residents" replace />} />
          <Route path="residents" element={<ResidentsHierarchyPage />} />
          <Route path="residents/households/:householdId" element={<HouseholdDetailPage />} />
          <Route path="residents/:residentId" element={<AdminResidentProfilePage />} />
          <Route path="resident-records" element={<ResidentRecordsPage />} />
          <Route path="finance" element={<FinanceOverviewPage />} />
          <Route path="finance/fee-types" element={<FeeTypesPage />} />
          <Route path="finance/billing-periods" element={<BillingPeriodsPage />} />
          <Route path="finance/invoices" element={<InvoicesPage />} />
          <Route path="finance/payments" element={<PaymentsPage />} />
          <Route path="finance/debts" element={<DebtsPage />} />
          <Route path="finance/reconciliation" element={<ReconciliationPage />} />
          <Route path="meters" element={<MetersPage />} />
          <Route path="meter-readings" element={<MeterReadingsPage />} />
          <Route path="vehicles" element={<VehiclesPage />} />
          <Route path="vehicle-registrations" element={<Navigate to="vehicles" replace />} />
          <Route path="access-cards" element={<AccessCardsPage />} />
          <Route path="card-assignments" element={<Navigate to="access-cards" replace />} />
          <Route path="operations" element={<OperationsOverviewPage />} />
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
    </AssistantProvider>
  )
}
