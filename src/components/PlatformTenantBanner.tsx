import { useEffect } from 'react'
import { Select, Space, Tag } from 'antd'
import { GlobalOutlined, EyeOutlined } from '@ant-design/icons'
import { tenantApi } from '@/api/tenant'
import { useAuthStore } from '@/store/authStore'
import { usePlatformTenantStore } from '@/store/platformTenantStore'

/** 仅平台超管可见的租户上下文切换栏，放在各系统管理页面 search-bar 之前 */
export default function PlatformTenantBanner() {
  const isAdmin = useAuthStore((s) => s.isAdmin())
  const { tenantId, tenants, setTenant, setTenants } = usePlatformTenantStore()

  useEffect(() => {
    if (!isAdmin || tenants.length > 0) return
    tenantApi.search({ pageNum: 1, pageSize: 200 }).then((result) => {
      setTenants(
        result.pageData.map((t) => ({
          id: t.id,
          name: t.realName || t.tenantCode,
          code: t.tenantCode,
        })),
      )
    })
  }, [isAdmin])

  if (!isAdmin) return null

  const isAllMode = tenantId === null

  // -1 = 全部租户（null），0 = 平台级，>0 = 具体租户
  const selectValue = tenantId === null ? -1 : tenantId

  const options = [
    { value: -1, label: '全部租户' },
    ...tenants.map((t) => ({
      value: t.id,
      label: t.name ? `${t.name}（${t.code}）` : t.code,
    })),
  ]

  const tagConfig = {
    [-1]: { color: 'blue', text: '全部模式 · 仅可查看' },
  } as Record<number, { color: string; text: string }>

  const isReadOnly = tenantId === null
  const tagInfo = tagConfig[selectValue]

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        background: isReadOnly ? '#eff6ff' : '#f0fdf4',
        border: `1px solid ${isReadOnly ? '#bfdbfe' : '#bbf7d0'}`,
        borderRadius: 8,
        padding: '8px 16px',
        marginBottom: 12,
        flexWrap: 'wrap',
      }}
    >
      <Space size={6}>
        <GlobalOutlined style={{ color: isReadOnly ? '#3b82f6' : '#16a34a', fontSize: 14 }} />
        <span style={{ fontSize: 13, fontWeight: 600, color: '#374151' }}>平台视角</span>
      </Space>

      <span style={{ fontSize: 13, color: '#6b7280' }}>当前范围：</span>

      <Select
        value={selectValue}
        onChange={(val) => setTenant(val === -1 ? null : val)}
        options={options}
        style={{ minWidth: 240 }}
        size="small"
        showSearch
        filterOption={(input, option) =>
          String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
        }
      />

      {tagInfo && (
        <Tag
          icon={<EyeOutlined />}
          color={tagInfo.color}
          style={{ borderRadius: 4, fontSize: 11 }}
        >
          {tagInfo.text}，新增操作请先选择具体租户
        </Tag>
      )}
      {!isReadOnly && (
        <Tag color="green" style={{ borderRadius: 4, fontSize: 11 }}>
          已锁定租户
        </Tag>
      )}
    </div>
  )
}
