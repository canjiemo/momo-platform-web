import { create } from 'zustand'

export interface TenantOption {
  id: number
  name: string  // realName（租户名）或 tenantCode
  code: string  // tenantCode
}

interface PlatformTenantState {
  /** null = 全部租户，number = 具体租户 ID */
  tenantId: number | null
  tenants: TenantOption[]
  setTenant: (id: number | null) => void
  setTenants: (tenants: TenantOption[]) => void
}

export const usePlatformTenantStore = create<PlatformTenantState>((set) => ({
  tenantId: null,
  tenants: [],
  setTenant: (id) => set({ tenantId: id }),
  setTenants: (tenants) => set({ tenants }),
}))
