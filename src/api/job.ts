import request from '@/utils/request'
import type {
  SysJob,
  SysJobLog,
  JobSearchRequest,
  JobCreateRequest,
  JobUpdateRequest,
  JobLogSearchRequest,
  PageResult,
} from '@/types'

export const jobApi = {
  search: (params: JobSearchRequest): Promise<PageResult<SysJob>> =>
    request.post('/platform/job/search', params),

  getById: (id: number): Promise<SysJob> =>
    request.get(`/platform/job/${id}`),

  create: (data: JobCreateRequest): Promise<void> =>
    request.post('/platform/job/create', data),

  update: (data: JobUpdateRequest): Promise<void> =>
    request.post('/platform/job/update', data),

  delete: (id: number): Promise<void> =>
    request.post(`/platform/job/delete/${id}`),

  enable: (id: number): Promise<void> =>
    request.post(`/platform/job/enable/${id}`),

  disable: (id: number): Promise<void> =>
    request.post(`/platform/job/disable/${id}`),

  trigger: (id: number): Promise<void> =>
    request.post(`/platform/job/trigger/${id}`),
}

export const jobLogApi = {
  search: (params: JobLogSearchRequest): Promise<PageResult<SysJobLog>> =>
    request.post('/platform/job/log/search', params),

  getById: (id: number): Promise<SysJobLog> =>
    request.get(`/platform/job/log/${id}`),
}
