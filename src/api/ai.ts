import request from '@/utils/request'
import type {
  AiQueryRequest,
  AiQueryTaskResponse,
  AiTaskResult,
  AiSessionDTO,
  AiProviderConfig,
  AiTableCatalogDTO,
  AiFieldCatalog,
  AiTableCatalog,
  AiConversationPageResult,
} from '@/types'

export const aiApi = {
  // ── Session ────────────────────────────────────────────────────────────────
  listSessions: (): Promise<AiSessionDTO[]> =>
    request.get('/system/ai/session/list'),

  createSession: (): Promise<AiSessionDTO> =>
    request.post('/system/ai/session/create'),

  deleteSession: (sessionId: string): Promise<void> =>
    request.delete(`/system/ai/session/${sessionId}`),

  renameSession: (sessionId: string, title: string): Promise<void> =>
    request.put(`/system/ai/session/${sessionId}/title`, { title }),

  // ── Query ──────────────────────────────────────────────────────────────────
  // 提交任务，立即返回 taskId
  query: (data: AiQueryRequest): Promise<AiQueryTaskResponse> =>
    request.post('/system/ai/query', data),

  // 轮询任务结果（前端每 2s 调用一次）
  queryResult: (taskId: string): Promise<AiTaskResult> =>
    request.get(`/system/ai/query/result/${taskId}`),

  historyPage: (sessionId: string, cursor?: number, size = 20): Promise<AiConversationPageResult> =>
    request.get(`/system/ai/conversation/${sessionId}`, { params: { cursor, size } }),

  // ── Provider Config ────────────────────────────────────────────────────────
  listProviders: (): Promise<AiProviderConfig[]> =>
    request.get('/platform/ai/provider/list'),

  createProvider: (data: AiProviderConfig): Promise<void> =>
    request.post('/platform/ai/provider/create', data),

  updateProvider: (data: AiProviderConfig): Promise<void> =>
    request.post('/platform/ai/provider/update', data),

  activateProvider: (id: number): Promise<void> =>
    request.post(`/platform/ai/provider/activate/${id}`),

  deleteProvider: (id: number): Promise<void> =>
    request.post(`/platform/ai/provider/delete/${id}`),

  // ── Catalog ────────────────────────────────────────────────────────────────
  scanDatabase: (): Promise<AiTableCatalogDTO[]> =>
    request.get('/platform/ai/catalog/scan'),

  listTables: (): Promise<AiTableCatalogDTO[]> =>
    request.get('/platform/ai/catalog/tables'),

  saveTable: (data: AiTableCatalog): Promise<void> =>
    request.post('/platform/ai/catalog/table/save', data),

  listFields: (tableId: number): Promise<AiFieldCatalog[]> =>
    request.get(`/platform/ai/catalog/fields/${tableId}`),

  saveField: (data: AiFieldCatalog): Promise<void> =>
    request.post('/platform/ai/catalog/field/save', data),

  // tableIds 为空数组时表示刷新全部（前端传所有表的 id）
  refreshFields: (tableIds: number[]): Promise<{ added: number }> =>
    request.post('/platform/ai/catalog/fields/refresh', tableIds),

  syncVectors: (): Promise<void> =>
    request.post('/platform/ai/catalog/embed/sync'),
}
