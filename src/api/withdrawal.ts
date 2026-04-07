import request from '@/utils/request'
import type {
  WithdrawalDTO, WithdrawalQueryParam, WithdrawalStatsDTO,
  WithdrawalReviewRequest, PageResult,
} from '@/types'

export const withdrawalApi = {
  stats: (): Promise<WithdrawalStatsDTO> =>
    request.get('/withdrawal/stats'),
  search: (params: WithdrawalQueryParam): Promise<PageResult<WithdrawalDTO>> =>
    request.post('/withdrawal/search', params),
  approve: (data: WithdrawalReviewRequest): Promise<void> =>
    request.post('/withdrawal/approve', data),
  reject: (data: WithdrawalReviewRequest): Promise<void> =>
    request.post('/withdrawal/reject', data),
}
