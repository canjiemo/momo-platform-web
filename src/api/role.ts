import request from '@/utils/request'
import type {
  SysRole,
  SysUser,
  RoleSearchRequest,
  RoleCreateRequest,
  RoleUpdateRequest,
  PageResult,
} from '@/types'

// 系统角色（租户侧，tenant_id 自动注入）
export const roleApi = {
  search: (params: RoleSearchRequest): Promise<PageResult<SysRole>> =>
    request.post('/system/role/search', params),

  list: (): Promise<SysRole[]> => request.get('/system/role/list'),

  getById: (id: number): Promise<SysRole> => request.get(`/system/role/${id}`),

  create: (data: RoleCreateRequest): Promise<void> => request.post('/system/role/create', data),

  update: (data: RoleUpdateRequest): Promise<void> => request.post('/system/role/update', data),

  delete: (ids: number[]): Promise<void> => request.post('/system/role/delete', { ids }),

  assignMenus: (roleId: number, menuIds: string[]): Promise<void> =>
    request.post('/system/role/assign-menus', { roleId, menuIds }),

  getRoleMenus: (roleId: number): Promise<string[]> =>
    request.get(`/system/role/menus/${roleId}`),

  getRoleUsers: (roleId: number): Promise<SysUser[]> =>
    request.get(`/system/role/${roleId}/users`),
}

// 平台角色（tenant_id=NULL，仅平台超管使用）
export const platformRoleApi = {
  search: (params: RoleSearchRequest): Promise<PageResult<SysRole>> =>
    request.post('/platform/role/search', params),

  list: (): Promise<SysRole[]> => request.get('/platform/role/list'),

  getById: (id: number): Promise<SysRole> => request.get(`/platform/role/${id}`),

  create: (data: RoleCreateRequest): Promise<void> => request.post('/platform/role/create', data),

  update: (data: RoleUpdateRequest): Promise<void> => request.post('/platform/role/update', data),

  delete: (id: number): Promise<void> => request.post(`/platform/role/delete/${id}`),

  // body 直接是 string[]（与系统角色接口结构不同）
  assignMenus: (roleId: number, menuIds: string[]): Promise<void> =>
    request.post(`/platform/role/${roleId}/assign-menus`, menuIds),

  getRoleMenus: (roleId: number): Promise<string[]> =>
    request.get(`/platform/role/${roleId}/menus`),
}
