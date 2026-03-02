import request from '@/utils/request'
import type {
  SysOrganization,
  OrgSearchRequest,
  OrgCreateRequest,
  OrgUpdateRequest,
  PageResult,
} from '@/types'

export const organizationApi = {
  search: (params: OrgSearchRequest): Promise<PageResult<SysOrganization>> =>
    request.post('/system/organization/search', params),

  tree: (tenantId?: number): Promise<SysOrganization[]> =>
    request.get('/system/organization/tree', { params: tenantId ? { tenantId } : undefined }),

  getById: (id: number): Promise<SysOrganization> => request.get(`/system/organization/${id}`),

  create: (data: OrgCreateRequest): Promise<void> =>
    request.post('/system/organization/create', data),

  update: (data: OrgUpdateRequest): Promise<void> =>
    request.post('/system/organization/update', data),

  delete: (id: number): Promise<void> => request.post('/system/organization/delete', { id }),
}
