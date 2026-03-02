import request from '@/utils/request'
import type {
  SysTenant,
  TenantSearchRequest,
  TenantCreateRequest,
  TenantUpdateRequest,
  PageResult,
} from '@/types'

export const tenantApi = {
  search: (params: TenantSearchRequest): Promise<PageResult<SysTenant>> =>
    request.post('/platform/tenant/search', params),

  getById: (id: number): Promise<SysTenant> => request.get(`/platform/tenant/${id}`),

  create: (data: TenantCreateRequest): Promise<void> =>
    request.post('/platform/tenant/create', data),

  update: (data: TenantUpdateRequest): Promise<void> =>
    request.post('/platform/tenant/update', data),

  delete: (id: number): Promise<void> => request.post(`/platform/tenant/delete/${id}`),

  enable: (id: number): Promise<void> => request.post(`/platform/tenant/enable/${id}`),

  disable: (id: number): Promise<void> => request.post(`/platform/tenant/disable/${id}`),

  checkCode: (code: string): Promise<boolean> =>
    request.get(`/platform/tenant/check-code/${code}`),

  getRoles: (id: number): Promise<number[]> =>
    request.get(`/platform/tenant/${id}/roles`),

  assignRoles: (id: number, roleIds: number[]): Promise<void> =>
    request.post(`/platform/tenant/${id}/assign-roles`, roleIds),
}
