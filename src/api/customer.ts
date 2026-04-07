import request from '@/utils/request'
import type { CustomerDTO, CustomerQueryParam, CustomerStatsDTO, CustomerCreateRequest, CustomerUpdateRequest, PageResult } from '@/types'

export const customerApi = {
  search: (params: CustomerQueryParam): Promise<PageResult<CustomerDTO>> =>
    request.post('/customer/search', params),
  getById: (id: number): Promise<CustomerDTO> =>
    request.get(`/customer/${id}`),
  create: (data: CustomerCreateRequest): Promise<void> =>
    request.post('/customer/create', data),
  update: (data: CustomerUpdateRequest): Promise<void> =>
    request.post('/customer/update', data),
  delete: (ids: string[]): Promise<void> =>
    request.post('/customer/delete', ids),
  stats: (): Promise<CustomerStatsDTO> =>
    request.get('/customer/stats'),
}
