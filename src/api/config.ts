import request from '@/utils/request'
import type {
  SysConfigDTO,
  SysConfigQueryParam,
  SysConfigCreateRequest,
  SysConfigUpdateRequest,
  PageResult,
} from '@/types'

export const configApi = {
  search: (params: SysConfigQueryParam): Promise<PageResult<SysConfigDTO>> =>
    request.post('/platform/config/search', params),

  getByKey: (key: string): Promise<SysConfigDTO> =>
    request.get(`/platform/config/${key}`),

  create: (data: SysConfigCreateRequest): Promise<void> =>
    request.post('/platform/config/create', data),

  update: (data: SysConfigUpdateRequest): Promise<void> =>
    request.post('/platform/config/update', data),

  delete: (id: number): Promise<void> =>
    request.post(`/platform/config/delete/${id}`),

  refresh: (key?: string): Promise<void> =>
    request.post('/platform/config/refresh', null, {
      params: key ? { key } : undefined,
    }),
}
