import { useState, useEffect } from 'react'
import {
  Table, Button, Input, Select, Space, Avatar, Tag, Modal, Form,
  message, Popconfirm, Tooltip, Row, Col,
} from 'antd'
import {
  SearchOutlined, ReloadOutlined, UserAddOutlined,
  CheckCircleOutlined, StopOutlined, EditOutlined, DeleteOutlined,
  TeamOutlined, ThunderboltOutlined, TrophyOutlined, RiseOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { useDict } from '@/hooks/useDict'
import { salespersonApi } from '@/api/salesperson'
import type {
  SalespersonDTO, SalespersonQueryParam, SalespersonStatsDTO,
  SalespersonCreateRequest, SalespersonUpdateRequest,
} from '@/types'

function fmtAmount(v: number | string | undefined): string {
  if (v === undefined || v === null) return '0'
  const n = Number(v)
  return n % 1 === 0 ? String(n) : n.toFixed(2)
}

function signNum(v: number | undefined): string {
  if (v === undefined || v === null) return ''
  return v >= 0 ? `+${v}%` : `${v}%`
}

// ─── 统计卡片 ────────────────────────────────────────────────────────────────

function StatCard({
  icon,
  iconBg,
  iconColor,
  label,
  value,
  sub,
  subColor,
}: {
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  label: string
  value: React.ReactNode
  sub?: React.ReactNode
  subColor?: string
}) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 12,
      padding: '18px 24px',
      display: 'flex',
      alignItems: 'center',
      gap: 16,
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      flex: 1,
    }}>
      <div style={{
        width: 48, height: 48, borderRadius: 12,
        background: iconBg, display: 'flex',
        alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        <span style={{ fontSize: 22, color: iconColor }}>{icon}</span>
      </div>
      <div>
        <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>{label}</div>
        <div style={{ fontSize: 24, fontWeight: 700, lineHeight: 1.2 }}>{value}</div>
        {sub && (
          <div style={{ fontSize: 12, color: subColor ?? '#10b981', marginTop: 4 }}>{sub}</div>
        )}
      </div>
    </div>
  )
}

// ─── 编辑弹窗（仅可修改推广上级） ────────────────────────────────────────────

function EditModal({
  open,
  record,
  promoterOptions,
  onSuccess,
  onCancel,
}: {
  open: boolean
  record: SalespersonDTO | null
  promoterOptions: SalespersonDTO[]
  onSuccess: () => void
  onCancel: () => void
}) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (open && record) {
      form.setFieldsValue({ promoterSalespersonId: record.promoterSalespersonId ?? undefined })
    } else {
      form.resetFields()
    }
  }, [open, record])

  const handleOk = async () => {
    const values = await form.validateFields()
    setLoading(true)
    try {
      await salespersonApi.update({
        id: record!.id,
        // -1 表示清除绑定，undefined 表示不修改；此处 null → -1
        promoterSalespersonId: values.promoterSalespersonId ?? -1,
      } as SalespersonUpdateRequest)
      message.success('修改成功')
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      title="编辑业务员"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      destroyOnClose
      width={440}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item label="业务员">
          <Input value={record?.realName} disabled />
        </Form.Item>
        <Form.Item name="promoterSalespersonId" label="推广上级（留空表示清除绑定）">
          <Select
            allowClear
            placeholder="选择推广业务员"
            showSearch
            optionFilterProp="label"
            options={promoterOptions
              .filter((p) => p.id !== record?.id)
              .map((p) => ({ label: `${p.realName} ${p.phone}`, value: p.id }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}

// ─── 新增弹窗 ────────────────────────────────────────────────────────────────

function CreateModal({
  open,
  promoterOptions,
  onSuccess,
  onCancel,
}: {
  open: boolean
  promoterOptions: SalespersonDTO[]
  onSuccess: () => void
  onCancel: () => void
}) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!open) form.resetFields()
  }, [open])

  const handleOk = async () => {
    const values = await form.validateFields()
    setLoading(true)
    try {
      await salespersonApi.create(values as SalespersonCreateRequest)
      message.success('新增成功')
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      title="新增业务员"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      destroyOnClose
      width={440}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="realName"
          label="姓名"
          rules={[{ required: true, message: '请输入姓名' }]}
        >
          <Input placeholder="输入真实姓名" />
        </Form.Item>
        <Form.Item name="phone" label="手机号">
          <Input placeholder="输入手机号（与微信 openid 二选一）" />
        </Form.Item>
        <Form.Item name="promoterSalespersonId" label="推广上级（可选）">
          <Select
            allowClear
            placeholder="选择推广业务员"
            showSearch
            optionFilterProp="label"
            options={promoterOptions.map((p) => ({
              label: `${p.realName} ${p.phone}`,
              value: p.id,
            }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  )
}

// ─── 主页面 ──────────────────────────────────────────────────────────────────

export default function SalespersonPage() {
  const [keyword, setKeyword] = useState('')
  const [promoterSalespersonId, setPromoterSalespersonId] = useState<number | undefined>()
  const [status, setStatus] = useState<number | undefined>()
  const [stats, setStats] = useState<SalespersonStatsDTO | null>(null)
  const [promoterList, setPromoterList] = useState<SalespersonDTO[]>([])
  const [createOpen, setCreateOpen] = useState(false)
  const [editRecord, setEditRecord] = useState<SalespersonDTO | null>(null)

  const statusOptions = useDict('salesperson_status')

  const { loading, data, pagination, search, reload } = useTablePage<SalespersonDTO, SalespersonQueryParam>(
    salespersonApi.search,
    { defaultPageSize: 10 },
  )

  const loadStats = () => {
    salespersonApi.stats().then(setStats).catch(() => {})
  }

  const loadPromoterList = () => {
    salespersonApi.listAll().then(setPromoterList).catch(() => {})
  }

  useEffect(() => {
    reload()
    loadStats()
    loadPromoterList()
  }, [])

  const handleSearch = () => {
    search({ keyword: keyword || undefined, promoterSalespersonId, status })
  }

  const handleReset = () => {
    setKeyword('')
    setPromoterSalespersonId(undefined)
    setStatus(undefined)
    reload()
  }

  const handleEnable = async (id: number) => {
    await salespersonApi.enable(id)
    message.success('已启用')
    reload()
  }

  const handleDisable = async (id: number) => {
    await salespersonApi.disable(id)
    message.success('已禁用')
    reload()
  }

  const handleDelete = async (id: number) => {
    await salespersonApi.delete([String(id)])
    message.success('已删除')
    reload()
  }

  const countGrowth = stats?.countGrowthRate ?? 0
  const commGrowth = stats?.commissionGrowthRate ?? 0

  const columns: ColumnsType<SalespersonDTO> = [
    {
      title: '姓名',
      key: 'name',
      width: 160,
      render: (_, r) => (
        <Space>
          <Avatar style={{ backgroundColor: '#6366f1', fontSize: 14, flexShrink: 0 }}>
            {r.realName?.[0] ?? 'U'}
          </Avatar>
          <div>
            <div style={{ fontWeight: 500 }}>{r.realName}</div>
            <div style={{ fontSize: 11, color: '#9ca3af' }}>{r.salespersonCode}</div>
          </div>
        </Space>
      ),
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
    },
    {
      title: '状态',
      key: 'status',
      width: 80,
      render: (_, r) => (
        <Tag color={r.status === 1 ? 'blue' : 'default'}>{r.statusDesc}</Tag>
      ),
    },
    {
      title: '推广上级',
      key: 'promoter',
      width: 130,
      render: (_, r) =>
        r.promoterName ? (
          <Space size={6}>
            <Avatar size={24} style={{ backgroundColor: '#10b981', fontSize: 11 }}>
              {r.promoterName[0]}
            </Avatar>
            <span style={{ fontSize: 13 }}>{r.promoterName}</span>
          </Space>
        ) : (
          <span style={{ color: '#d1d5db' }}>—</span>
        ),
    },
    {
      title: '累计佣金',
      dataIndex: 'totalCommission',
      key: 'totalCommission',
      width: 120,
      align: 'right',
      render: (v: number) => <span style={{ fontWeight: 600 }}>¥{fmtAmount(v)}</span>,
    },
    {
      title: '待提现',
      dataIndex: 'pendingCommission',
      key: 'pendingCommission',
      width: 110,
      align: 'right',
      render: (v: number) => (
        <span style={{ color: '#f59e0b', fontWeight: 500 }}>¥{fmtAmount(v)}</span>
      ),
    },
    {
      title: '已提现',
      dataIndex: 'withdrawnCommission',
      key: 'withdrawnCommission',
      width: 110,
      align: 'right',
      render: (v: number) => <span>¥{fmtAmount(v)}</span>,
    },
    {
      title: '加入时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 110,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD') : '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 140,
      fixed: 'right',
      render: (_, r) => (
        <Space size={4}>
          {r.status === 1 ? (
            <Tooltip title="禁用">
              <Popconfirm title="确认禁用该业务员？" onConfirm={() => handleDisable(r.id)} okText="确认" cancelText="取消">
                <Button type="link" size="small" danger icon={<StopOutlined />} />
              </Popconfirm>
            </Tooltip>
          ) : (
            <Tooltip title="启用">
              <Popconfirm title="确认启用该业务员？" onConfirm={() => handleEnable(r.id)} okText="确认" cancelText="取消">
                <Button type="link" size="small" icon={<CheckCircleOutlined />} style={{ color: '#10b981' }} />
              </Popconfirm>
            </Tooltip>
          )}
          <Tooltip title="编辑">
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => setEditRecord(r)} />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm title="确认删除该业务员？" onConfirm={() => handleDelete(r.id)} okText="确认" cancelText="取消">
              <Button type="link" size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer title="业务员管理" subtitle="管理系统所有业务员的基础信息及佣金状态">
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <StatCard
            icon={<TeamOutlined />}
            iconBg="#e0f2fe"
            iconColor="#0ea5e9"
            label="总业务员数"
            value={stats?.totalCount?.toLocaleString() ?? '—'}
            sub={stats ? `↑ 环比上月 ${signNum(countGrowth)}` : undefined}
            subColor={countGrowth >= 0 ? '#10b981' : '#ef4444'}
          />
        </Col>
        <Col span={8}>
          <StatCard
            icon={<ThunderboltOutlined />}
            iconBg="#dcfce7"
            iconColor="#16a34a"
            label="本月活跃"
            value={stats?.activeCount?.toLocaleString() ?? '—'}
            sub={stats ? `活跃率 ${stats.activeRate}%` : undefined}
            subColor="#16a34a"
          />
        </Col>
        <Col span={8}>
          <StatCard
            icon={<TrophyOutlined />}
            iconBg="#fef3c7"
            iconColor="#d97706"
            label="人均佣金"
            value={stats ? `¥${fmtAmount(stats.avgCommission)}` : '—'}
            sub={stats ? `↑ 同比 ${signNum(commGrowth)}` : undefined}
            subColor={commGrowth >= 0 ? '#10b981' : '#ef4444'}
          />
        </Col>
      </Row>

      {/* 搜索栏 */}
      <div className="search-bar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space wrap>
            <Input
              placeholder="姓名、手机号搜索..."
              allowClear
              prefix={<SearchOutlined />}
              style={{ width: 220 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
            />
            <Select
              allowClear
              placeholder="按推广业务员筛选"
              style={{ width: 200 }}
              showSearch
              optionFilterProp="label"
              value={promoterSalespersonId}
              onChange={setPromoterSalespersonId}
              options={promoterList.map((p) => ({
                label: `${p.realName} ${p.phone}`,
                value: p.id,
              }))}
            />
            <Select
              allowClear
              placeholder="所有状态"
              style={{ width: 120 }}
              value={status}
              onChange={setStatus}
              options={statusOptions.map((item) => ({
                label: item.label,
                value: Number(item.value),
              }))}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>查询</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => { reload(); loadStats() }} />
            <Button type="primary" icon={<UserAddOutlined />} onClick={() => setCreateOpen(true)}>
              新增业务员
            </Button>
          </Space>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={pagination}
        scroll={{ x: 1050 }}
        size="middle"
      />

      <CreateModal
        open={createOpen}
        promoterOptions={promoterList}
        onSuccess={() => { setCreateOpen(false); reload(); loadStats(); loadPromoterList() }}
        onCancel={() => setCreateOpen(false)}
      />

      <EditModal
        open={!!editRecord}
        record={editRecord}
        promoterOptions={promoterList}
        onSuccess={() => { setEditRecord(null); reload() }}
        onCancel={() => setEditRecord(null)}
      />
    </PageContainer>
  )
}
