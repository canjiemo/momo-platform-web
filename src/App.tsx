import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { getFirstMenuPath } from '@/utils/menuHelper'
import MainLayout from '@/layouts/MainLayout'
import LoginPage from '@/pages/auth/LoginPage'
import DashboardPage from '@/pages/dashboard/DashboardPage'
import UserPage from '@/pages/system/UserPage'
import RolePage from '@/pages/system/RolePage'
import MenuPage from '@/pages/system/MenuPage'
import OrganizationPage from '@/pages/system/OrganizationPage'
import TenantPage from '@/pages/platform/TenantPage'
import PlatformRolePage from '@/pages/platform/PlatformRolePage'
import DictTypePage from '@/pages/system/DictTypePage'
import DictDataPage from '@/pages/system/DictDataPage'
import OperationLogPage from '@/pages/log/OperationLogPage'
import JobPage from '@/pages/platform/JobPage'
import FileConfigPage from '@/pages/platform/FileConfigPage'
import ConfigPage from '@/pages/platform/ConfigPage'
import FilePage from '@/pages/system/FilePage'
import AiProviderPage from '@/pages/platform/AiProviderPage'
import AiCatalogPage from '@/pages/platform/AiCatalogPage'
import ProductPage from '@/pages/product/ProductPage'
import OrderPage from '@/pages/order/OrderPage'
import CustomerPage from '@/pages/customer/CustomerPage'
import SalespersonPage from '@/pages/salesperson/SalespersonPage'
import CommissionPage from '@/pages/commission/CommissionPage'
import CommissionConfigPage from '@/pages/commission/CommissionConfigPage'
import WithdrawalPage from '@/pages/withdrawal/WithdrawalPage'

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn())
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return <>{children}</>
}

function DefaultRedirect() {
  const userMenus = useAuthStore((s) => s.userMenus)
  const firstPath = getFirstMenuPath(userMenus)
  return <Navigate to={firstPath ?? '/dashboard'} replace />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/"
          element={
            <RequireAuth>
              <MainLayout />
            </RequireAuth>
          }
        >
          <Route index element={<DefaultRedirect />} />
          <Route path="dashboard" element={<DashboardPage />} />

          {/* System */}
          <Route path="system/user" element={<UserPage />} />
          <Route path="system/role" element={<RolePage />} />
          <Route path="system/organization" element={<OrganizationPage />} />
          <Route path="system/file" element={<FilePage />} />
          <Route path="dict/type" element={<DictTypePage />} />
          <Route path="dict/data" element={<DictDataPage />} />

          {/* Platform (admin only) */}
          <Route path="platform/tenant" element={<TenantPage />} />
          <Route path="platform/role" element={<PlatformRolePage />} />
          <Route path="platform/menu" element={<MenuPage />} />
          <Route path="platform/user" element={<UserPage />} />
          <Route path="platform/log" element={<OperationLogPage />} />
          <Route path="platform/job" element={<JobPage />} />
          <Route path="platform/file-config" element={<FileConfigPage />} />
          <Route path="platform/config" element={<ConfigPage />} />
          <Route path="platform/ai/provider" element={<AiProviderPage />} />
          <Route path="platform/ai/catalog" element={<AiCatalogPage />} />

          {/* Product */}
          <Route path="product/list" element={<ProductPage />} />

          {/* Order */}
          <Route path="order" element={<OrderPage />} />

          {/* Customer */}
          <Route path="customer" element={<CustomerPage />} />

          {/* Salesperson */}
          <Route path="salesperson" element={<SalespersonPage />} />

          {/* Commission */}
          <Route path="commission" element={<CommissionPage />} />
          <Route path="commission-config" element={<CommissionConfigPage />} />

          {/* Withdrawal */}
          <Route path="withdrawal" element={<WithdrawalPage />} />

          {/* Logs */}
          <Route path="log/operation" element={<OperationLogPage />} />
        </Route>

        <Route path="*" element={<DefaultRedirect />} />
      </Routes>
    </BrowserRouter>
  )
}
