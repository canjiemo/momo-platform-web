import request from '@/utils/request'
import type { PageResult, PageRequest } from '@/types'

// ─── Dict Type ────────────────────────────────────────────────────────────────

export interface SysDictType {
  id: number
  dictName: string
  dictType: string
  status: number
  remark?: string
  tenantId?: number
  createTime: string
}

export interface DictTypeSearchRequest extends PageRequest {
  dictName?: string
  dictType?: string
  status?: number
}

// ─── Dict Data ────────────────────────────────────────────────────────────────

export interface SysDictData {
  id: number
  dictTypeId: number
  dictType?: string
  dictLabel: string
  dictValue: string
  sortOrder: number
  status: number
  remark?: string
  tenantId?: number
}

export interface DictDataSearchRequest extends PageRequest {
  dictTypeId?: number
  dictType?: string
  dictLabel?: string
  status?: number
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const dictApi = {
  // Dict Type
  searchType: (params: DictTypeSearchRequest): Promise<PageResult<SysDictType>> =>
    request.post('/system/dict-type/search', params),

  createType: (data: Partial<SysDictType>): Promise<void> =>
    request.post('/system/dict-type/create', data),

  updateType: (data: Partial<SysDictType>): Promise<void> =>
    request.post('/system/dict-type/update', data),

  deleteType: (ids: number[]): Promise<void> =>
    request.post('/system/dict-type/delete', { ids }),

  // Dict Data
  searchData: (params: DictDataSearchRequest): Promise<PageResult<SysDictData>> =>
    request.post('/system/dict-data/search', params),

  createData: (data: Partial<SysDictData>): Promise<void> =>
    request.post('/system/dict-data/create', data),

  updateData: (data: Partial<SysDictData>): Promise<void> =>
    request.post('/system/dict-data/update', data),

  deleteData: (ids: number[]): Promise<void> =>
    request.post('/system/dict-data/delete', { ids }),

  all: (): Promise<Record<string, SysDictData[]>> =>
    request.get('/system/dict-data/all'),
}
