import request from '@/utils/request'
import type { SysMenu, MenuCreateRequest, MenuUpdateRequest } from '@/types'

export const menuApi = {
  tree: (): Promise<SysMenu[]> => request.get('/system/menu/tree'),

  list: (): Promise<SysMenu[]> => request.get('/system/menu/list'),

  getById: (id: number): Promise<SysMenu> => request.get(`/system/menu/${id}`),

  create: (data: MenuCreateRequest): Promise<void> => request.post('/system/menu/create', data),

  update: (data: MenuUpdateRequest): Promise<void> => request.post('/system/menu/update', data),

  delete: (id: number): Promise<void> => request.post(`/system/menu/delete`, { id }),
}
