import request from '@/utils/request'
import type { SysFileDTO, FileSearchRequest, PageResult } from '@/types'

export const fileApi = {
  search: (params: FileSearchRequest): Promise<PageResult<SysFileDTO>> =>
    request.post('/system/file/search', params),

  getById: (id: number): Promise<SysFileDTO> =>
    request.get(`/system/file/${id}`),

  delete: (id: number): Promise<void> =>
    request.post(`/system/file/delete/${id}`),

  batchDelete: (ids: number[]): Promise<number> =>
    request.post('/system/file/delete-batch', { ids }),

  upload: (file: File, bizType: string): Promise<SysFileDTO> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('bizType', bizType)
    return request.post('/system/file/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}
