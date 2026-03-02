import request from '@/utils/request'
import type {
  SysUser,
  UserSearchRequest,
  UserCreateRequest,
  UserUpdateRequest,
  PageResult,
} from '@/types'

export const userApi = {
  search: (params: UserSearchRequest): Promise<PageResult<SysUser>> =>
    request.post('/system/user/search', params),

  getById: (id: number): Promise<SysUser> => request.get(`/system/user/${id}`),

  create: (data: UserCreateRequest): Promise<void> => request.post('/system/user/create', data),

  update: (data: UserUpdateRequest): Promise<void> => request.post('/system/user/update', data),

  delete: (ids: number[]): Promise<void> => request.post('/system/user/delete', { ids }),

  changePassword: (data: { oldPassword: string; newPassword: string }): Promise<void> =>
    request.post('/system/user/change-password', data),

  resetPassword: (userId: number, newPassword: string): Promise<void> =>
    request.post('/system/user/reset-password-admin', { userId, newPassword }),

  initPassword: (id: number): Promise<void> =>
    request.post('/system/user/init-password', { userId: id }),

  getProfile: (): Promise<SysUser> => request.get('/system/user/profile'),
}
