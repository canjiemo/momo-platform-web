import request from '@/utils/request'
import type { CommissionConfigDTO, CommissionRateSaveRequest, CommissionReferralSaveRequest } from '@/types'

export const commissionConfigApi = {
  getConfig: (): Promise<CommissionConfigDTO> =>
    request.get('/commission-config'),
  saveRate: (data: CommissionRateSaveRequest): Promise<void> =>
    request.post('/commission-config/rate', data),
  saveReferral: (data: CommissionReferralSaveRequest): Promise<void> =>
    request.post('/commission-config/referral', data),
}
