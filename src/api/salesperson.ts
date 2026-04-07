import request from '@/utils/request'
import type {
  SalespersonDTO, SalespersonQueryParam, SalespersonStatsDTO,
  SalespersonCreateRequest, SalespersonUpdateRequest, PageResult,
} from '@/types'

export const salespersonApi = {
  search: (params: SalespersonQueryParam): Promise<PageResult<SalespersonDTO>> =>
    request.post('/salesperson/search', params),
  getById: (id: number): Promise<SalespersonDTO> =>
    request.get(`/salesperson/${id}`),
  listAll: (): Promise<SalespersonDTO[]> =>
    request.get('/salesperson/list'),
  create: (data: SalespersonCreateRequest): Promise<void> =>
    request.post('/salesperson/create', data),
  update: (data: SalespersonUpdateRequest): Promise<void> =>
    request.post('/salesperson/update', data),
  enable: (id: number): Promise<void> =>
    request.post(`/salesperson/enable/${id}`),
  disable: (id: number): Promise<void> =>
    request.post(`/salesperson/disable/${id}`),
  delete: (ids: string[]): Promise<void> =>
    request.post('/salesperson/delete', ids),
  stats: (): Promise<SalespersonStatsDTO> =>
    request.get('/salesperson/stats'),
}
