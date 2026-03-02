import request from '@/utils/request'
import type { SysOperationLog, LogSearchRequest, PageResult } from '@/types'

export const logApi = {
  search: (params: LogSearchRequest): Promise<PageResult<SysOperationLog>> =>
    request.post('/system/operation-log/search', params),

  getById: (id: number): Promise<SysOperationLog> =>
    request.get(`/system/operation-log/${id}`),

  delete: (ids: number[]): Promise<void> =>
    request.post('/system/operation-log/delete', { ids }),
}
