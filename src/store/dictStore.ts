import { create } from 'zustand'
import { dictApi } from '@/api/dict'

export interface DictItem {
  label: string
  value: string
}

interface DictState {
  dicts: Record<string, DictItem[]>
  loaded: boolean
  loadAll: () => Promise<void>
}

export const useDictStore = create<DictState>()((set) => ({
  dicts: {},
  loaded: false,

  loadAll: async () => {
    try {
      const data = await dictApi.all()
      const dicts: Record<string, DictItem[]> = {}
      for (const [type, items] of Object.entries(data)) {
        dicts[type] = items.map((item) => ({
          label: item.dictLabel,
          value: item.dictValue,
        }))
      }
      set({ dicts, loaded: true })
    } catch {
      // silent
    }
  },
}))
