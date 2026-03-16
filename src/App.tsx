import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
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

function RequireAuth({ children }: { children: React.ReactNode }) {
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn())
  if (!isLoggedIn) return <Navigate to="/login" replace />
  return <>{children}</>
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
          <Route index element={<Navigate to="/dashboard" replace />} />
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

          {/* Logs */}
          <Route path="log/operation" element={<OperationLogPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
