import request from '@/utils/request'
import type {
  BizProduct, PageResult,
  ProductSearchRequest, ProductCreateRequest, ProductUpdateRequest,
  FlowStepDTO, FlowStepCreateRequest, FlowStepUpdateRequest,
  SysRegion,
} from '@/types'

export const productApi = {
  search: (params: ProductSearchRequest): Promise<PageResult<BizProduct>> =>
    request.post('/product/search', params),

  getById: (id: number): Promise<BizProduct> =>
    request.get(`/product/${id}`),

  create: (data: ProductCreateRequest): Promise<void> =>
    request.post('/product/create', data),

  update: (data: ProductUpdateRequest): Promise<void> =>
    request.post('/product/update', data),

  delete: (ids: string[]): Promise<void> =>
    request.post('/product/delete', { ids }),

  shelf: (id: number, status: number): Promise<void> =>
    request.post('/product/shelf', { id, status }),
}

export const flowStepApi = {
  list: (productId: number): Promise<FlowStepDTO[]> =>
    request.get(`/product/flow-step/list/${productId}`),

  create: (data: FlowStepCreateRequest): Promise<void> =>
    request.post('/product/flow-step/create', data),

  update: (data: FlowStepUpdateRequest): Promise<void> =>
    request.post('/product/flow-step/update', data),

  delete: (ids: string[]): Promise<void> =>
    request.post('/product/flow-step/delete', { ids }),

  sort: (items: { id: number; sortOrder: number }[]): Promise<void> =>
    request.post('/product/flow-step/sort', { items }),
}

export const regionApi = {
  list: (parentId = 0): Promise<SysRegion[]> =>
    request.get('/product/region/list', { params: { parentId } }),
}
