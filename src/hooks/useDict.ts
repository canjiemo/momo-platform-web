import { useDictStore, type DictItem } from '@/store/dictStore'

export function useDict(type: string): DictItem[] {
  return useDictStore((s) => s.dicts[type] ?? [])
}

export function useDictLabel(type: string, value: string | number | undefined): string {
  const items = useDictStore((s) => s.dicts[type] ?? [])
  if (value === undefined || value === null) return ''
  const found = items.find((item) => item.value === String(value))
  return found ? found.label : String(value)
}
