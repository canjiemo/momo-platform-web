import { useState, useCallback } from 'react'
import type { PageResult } from '@/types'

interface UseTablePageOptions<TParams> {
  defaultParams?: Partial<TParams>
  defaultPageSize?: number
}

/**
 * Reusable hook for paginated table pages.
 * Manages loading state, pagination, data, and search params.
 */
export function useTablePage<TData, TParams extends object>(
  fetchFn: (params: TParams) => Promise<PageResult<TData>>,
  options: UseTablePageOptions<TParams> = {},
) {
  const { defaultParams = {}, defaultPageSize = 20 } = options

  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<TData[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [params, setParams] = useState<Partial<TParams>>(defaultParams)

  const fetch = useCallback(
    async (
      newPage?: number,
      newPageSize?: number,
      newParams?: Partial<TParams>,
    ) => {
      const p = newPage ?? page
      const ps = newPageSize ?? pageSize
      const searchParams = newParams ?? params

      setLoading(true)
      try {
        const result = await fetchFn({
          ...searchParams,
          pageNum: p,
          pageSize: ps,
        } as TParams)
        setData(result.pageData ?? [])
        setTotal(result.totalRows ?? 0)
        setPage(p)
        setPageSize(ps)
      } finally {
        setLoading(false)
      }
    },
    [page, pageSize, params, fetchFn],
  )

  const search = useCallback(
    (newParams: Partial<TParams>) => {
      setParams(newParams)
      fetch(1, pageSize, newParams)
    },
    [fetch, pageSize],
  )

  const reset = useCallback(() => {
    setParams(defaultParams)
    fetch(1, pageSize, defaultParams as Partial<TParams>)
  }, [fetch, pageSize, defaultParams])

  const reload = useCallback(() => {
    fetch(page, pageSize, params)
  }, [fetch, page, pageSize, params])

  const pagination = {
    current: page,
    pageSize,
    total,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (t: number) => `共 ${t} 条`,
    onChange: (p: number, ps: number) => {
      fetch(p, ps, params)
    },
  }

  return { loading, data, total, page, pageSize, params, fetch, search, reset, reload, pagination }
}
