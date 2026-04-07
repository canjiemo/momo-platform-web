import request from '@/utils/request'
import type { BizOrder, OrderQueryParam, OrderStatsDTO, PageResult } from '@/types'

export const orderApi = {
  search: (params: OrderQueryParam): Promise<PageResult<BizOrder>> =>
    request.post('/order/search', params),
  getById: (id: number): Promise<BizOrder> =>
    request.get(`/order/${id}`),
  stats: (): Promise<OrderStatsDTO> =>
    request.get('/order/stats'),
}
