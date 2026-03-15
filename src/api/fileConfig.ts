import request from '@/utils/request'
import type {
  SysFileConfig,
  SysFileConfigCreateRequest,
  SysFileConfigUpdateRequest,
} from '@/types'

export const fileConfigApi = {
  list: (): Promise<SysFileConfig[]> =>
    request.get('/platform/file-config/list'),

  create: (data: SysFileConfigCreateRequest): Promise<void> =>
    request.post('/platform/file-config/create', data),

  update: (data: SysFileConfigUpdateRequest): Promise<void> =>
    request.post('/platform/file-config/update', data),

  activate: (id: number): Promise<void> =>
    request.post(`/platform/file-config/activate/${id}`),

  delete: (id: number): Promise<void> =>
    request.post(`/platform/file-config/delete/${id}`),
}
