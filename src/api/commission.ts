import request from '@/utils/request'
import type {
  CommissionOverviewDTO, CommissionTrendDTO, CommissionRankingDTO,
  CommissionDetailDTO, CommissionDetailQueryParam, PageResult,
} from '@/types'

export const commissionApi = {
  overview: (): Promise<CommissionOverviewDTO> =>
    request.get('/commission/overview'),
  trend: (): Promise<CommissionTrendDTO[]> =>
    request.get('/commission/trend'),
  ranking: (): Promise<CommissionRankingDTO[]> =>
    request.get('/commission/ranking'),
  searchDetail: (params: CommissionDetailQueryParam): Promise<PageResult<CommissionDetailDTO>> =>
    request.post('/commission/detail/search', params),
}
