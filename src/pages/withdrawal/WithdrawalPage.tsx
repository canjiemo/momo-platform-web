import { useState, useEffect } from 'react'
import {
  Table, Button, Input, Select, Space, Avatar, Tag, Modal, Form,
  message, Popconfirm, Row, Col, Typography,
} from 'antd'
import {
  SearchOutlined, ExportOutlined, CheckOutlined, CloseOutlined,
  FilterOutlined, SafetyCertificateOutlined, GiftOutlined, ClockCircleOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RcTooltip, ResponsiveContainer, CartesianGrid, Cell,
} from 'recharts'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { useDict } from '@/hooks/useDict'
import { withdrawalApi } from '@/api/withdrawal'
import type { WithdrawalDTO, WithdrawalQueryParam, WithdrawalStatsDTO } from '@/types'

function fmtAmount(v: number | string | undefined | null): string {
  if (v === undefined || v === null) return '0'
  const n = Number(v)
  return n % 1 === 0
    ? n.toLocaleString()
    : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// 取姓名缩写（最多2个字符）
function initials(name: string): string {
  if (!name) return 'U'
  // 英文取前两个字母（大写）
  if (/^[A-Za-z]/.test(name)) {
    const parts = name.trim().split(/\s+/)
    return parts.length >= 2
      ? (parts[0][0] + parts[1][0]).toUpperCase()
      : name.substring(0, 2).toUpperCase()
  }
  // 中文取第一个字
  return name[0]
}

// ─── 拒绝弹窗 ────────────────────────────────────────────────────────────────

function RejectModal({
  open,
  ids,
  onSuccess,
  onCancel,
}: {
  open: boolean
  ids: number[]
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
      await withdrawalApi.reject({ ids, rejectReason: values.rejectReason })
      message.success(`已拒绝 ${ids.length} 条申请`)
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      title="拒绝提现申请"
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      okButtonProps={{ danger: true }}
      okText="确认拒绝"
      destroyOnClose
      width={440}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="rejectReason"
          label="拒绝原因"
          rules={[{ required: true, message: '请填写拒绝原因' }]}
        >
          <Input.TextArea rows={3} placeholder="请输入拒绝原因" maxLength={200} showCount />
        </Form.Item>
      </Form>
    </Modal>
  )
}

// ─── 主页面 ──────────────────────────────────────────────────────────────────

export default function WithdrawalPage() {
  const [stats, setStats] = useState<WithdrawalStatsDTO | null>(null)
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<number | undefined>()
  const [paymentMethod, setPaymentMethod] = useState<number | undefined>()
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [rejectIds, setRejectIds] = useState<number[]>([])
  const [rejectOpen, setRejectOpen] = useState(false)

  const statusOptions = useDict('withdrawal_status')
  const paymentOptions = useDict('withdrawal_payment_method')

  const { loading, data, pagination, search, reload } = useTablePage<
    WithdrawalDTO,
    WithdrawalQueryParam
  >(withdrawalApi.search, { defaultPageSize: 10 })

  const loadStats = () => withdrawalApi.stats().then(setStats).catch(() => {})

  useEffect(() => {
    reload()
    loadStats()
  }, [])

  const handleSearch = () => {
    search({ keyword: keyword || undefined, status, paymentMethod })
  }

  const handleReset = () => {
    setKeyword('')
    setStatus(undefined)
    setPaymentMethod(undefined)
    reload()
  }

  // 批量通过
  const handleBatchApprove = async () => {
    if (!selectedRowKeys.length) { message.warning('请先选择申请'); return }
    await withdrawalApi.approve({ ids: selectedRowKeys.map(Number) })
    message.success(`已通过 ${selectedRowKeys.length} 条申请`)
    setSelectedRowKeys([])
    reload()
    loadStats()
  }

  // 打开拒绝弹窗（单条 or 批量）
  const openReject = (ids: number[]) => {
    setRejectIds(ids)
    setRejectOpen(true)
  }

  // 单条通过
  const handleApprove = async (id: number) => {
    await withdrawalApi.approve({ ids: [id] })
    message.success('已通过')
    reload()
    loadStats()
  }

  // 图表数据：今日柱高亮
  const today = dayjs().format('YYYY-MM-DD')
  const chartData = (stats?.trend ?? []).map((item) => ({
    date: dayjs(item.date).format('M-DD'),
    rawDate: item.date,
    amount: Number(item.amount),
  }))

  const columns: ColumnsType<WithdrawalDTO> = [
    {
      title: '用户/业务员ID',
      key: 'person',
      width: 200,
      render: (_, r) => (
        <Space>
          <Avatar
            style={{ backgroundColor: '#6366f1', fontSize: 13, flexShrink: 0 }}
            size={36}
          >
            {initials(r.realName)}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{r.realName}</div>
            <div style={{ fontSize: 12, color: '#9ca3af' }}>ID: {r.salespersonCode}</div>
          </div>
        </Space>
      ),
    },
    {
      title: '申请金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (v: number) => (
        <span style={{ fontWeight: 700, fontSize: 15 }}>¥{fmtAmount(v)}</span>
      ),
    },
    {
      title: '申请时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 130,
      render: (v: string) => v ? (
        <span style={{ fontSize: 13 }}>
          {dayjs(v).format('YYYY-MM-DD')}<br />
          <span style={{ color: '#6b7280' }}>{dayjs(v).format('HH:mm')}</span>
        </span>
      ) : '—',
    },
    {
      title: '收款方式',
      key: 'paymentMethod',
      width: 120,
      // paymentMethodDesc 由后端 @MyDict 自动生成
      render: (_, r) => (
        <Space size={4}>
          <GiftOutlined style={{ color: '#10b981', fontSize: 15 }} />
          <span style={{ fontSize: 13 }}>{r.paymentMethodDesc}</span>
        </Space>
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 90,
      // statusDesc 由后端 @MyDict 自动生成
      render: (_, r) => {
        const colorMap: Record<number, string> = { 0: 'processing', 1: 'success', 2: 'error' }
        return <Tag color={colorMap[r.status] ?? 'default'}>{r.statusDesc}</Tag>
      },
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, r) => {
        if (r.status === 0) {
          return (
            <Space direction="vertical" size={4}>
              <Space size={4}>
                <Popconfirm
                  title="确认通过该提现申请？"
                  onConfirm={() => handleApprove(r.id)}
                  okText="确认"
                  cancelText="取消"
                >
                  <Button
                    size="small"
                    style={{ background: '#f0fdf4', color: '#16a34a', borderColor: '#bbf7d0' }}
                    icon={<CheckOutlined />}
                  >
                    通过
                  </Button>
                </Popconfirm>
                <Button
                  size="small"
                  danger
                  icon={<CloseOutlined />}
                  onClick={() => openReject([r.id])}
                >
                  拒绝
                </Button>
              </Space>
              <Button type="link" size="small" style={{ padding: 0, fontSize: 12 }}>
                查看关联情
              </Button>
            </Space>
          )
        }
        if (r.status === 1) {
          return (
            <Space direction="vertical" size={4}>
              <span style={{ fontSize: 12, color: '#9ca3af' }}>已自动打款</span>
              <Button type="link" size="small" style={{ padding: 0, fontSize: 12 }}>
                查看关联情
              </Button>
            </Space>
          )
        }
        return (
          <Space direction="vertical" size={4}>
            <span style={{ fontSize: 12, color: '#ef4444' }}>
              {r.rejectReason ? `拒绝：${r.rejectReason}` : '已拒绝'}
            </span>
            <Button type="link" size="small" style={{ padding: 0, fontSize: 12 }}>
              查看关联情
            </Button>
          </Space>
        )
      },
    },
  ]

  return (
    <PageContainer
      title="提现审核"
      subtitle="审核并处理业务员的提现申请。当前仅支持：企业微信红包"
      extra={
        <Space>
          <Tag
            icon={<SafetyCertificateOutlined />}
            color="blue"
            style={{ padding: '4px 12px', fontSize: 13 }}
          >
            单一收款方式模式已激活
          </Tag>
        </Space>
      }
    >
      {/* 图表 + 统计卡片 */}
      <Row gutter={20} style={{ marginBottom: 24 }}>
        {/* 趋势图 */}
        <Col span={15}>
          <div style={panelStyle}>
            <div style={{ marginBottom: 4, color: '#6b7280', fontSize: 13 }}>提现发放趋势</div>
            <div style={{ fontWeight: 700, fontSize: 20, marginBottom: 16 }}>近15日提现趋势图</div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={20} margin={{ left: -16, right: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: '#9ca3af' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v, i) => {
                    if (i === 0) return chartData[0]?.date ?? v
                    if (i === chartData.length - 1) return '今日'
                    return ''
                  }}
                />
                <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
                <RcTooltip
                  formatter={(v) => [`¥${fmtAmount(v as number)}`, '提现金额']}
                  contentStyle={{ borderRadius: 8, fontSize: 12 }}
                  labelFormatter={(label) => label}
                />
                <Bar dataKey="amount" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell
                      key={entry.rawDate}
                      fill={entry.rawDate === today ? '#1d4ed8' : '#bfdbfe'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#9ca3af', marginTop: 4 }}>
              <span>15天前 ({chartData[0]?.date ?? ''})</span>
              <span>今日 ({dayjs().format('M-DD')})</span>
            </div>
          </div>
        </Col>

        {/* 右侧统计 */}
        <Col span={9}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
            {/* 今日通过 */}
            <div style={{ ...panelStyle, flex: 1 }}>
              <div style={{ color: '#6b7280', fontSize: 13, marginBottom: 6 }}>今日通过总额</div>
              <div style={{ fontSize: 36, fontWeight: 800, color: '#111827', lineHeight: 1.1 }}>
                ¥{fmtAmount(stats?.todayApprovedAmount)}
              </div>
              <div style={{ marginTop: 12, fontSize: 13, color: '#10b981' }}>
                <GiftOutlined style={{ marginRight: 4 }} />
                今日已发放 {stats?.todayApprovedCount ?? 0} 个红包
              </div>
            </div>

            {/* 待审核 */}
            <div style={{ ...panelStyle, flex: 1 }}>
              <div style={{ color: '#6b7280', fontSize: 13, marginBottom: 6 }}>待审核总额</div>
              <div style={{ fontSize: 36, fontWeight: 800, color: '#111827', lineHeight: 1.1 }}>
                ¥{fmtAmount(stats?.pendingAmount)}
              </div>
              <div style={{ marginTop: 12, fontSize: 13, color: '#f59e0b' }}>
                <ClockCircleOutlined style={{ marginRight: 4 }} />
                {stats?.pendingCount ?? 0} 个待发放红包
              </div>
            </div>
          </div>
        </Col>
      </Row>

      {/* 申请列表 */}
      <div style={panelStyle}>
        {/* 标题行 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Space>
            <span style={{ fontWeight: 600, fontSize: 16 }}>提现申请列表</span>
            <Popconfirm
              title={`确认批量通过 ${selectedRowKeys.length} 条申请？`}
              disabled={!selectedRowKeys.length}
              onConfirm={handleBatchApprove}
              okText="确认"
              cancelText="取消"
            >
              <Button
                type="primary"
                icon={<CheckOutlined />}
                disabled={!selectedRowKeys.length}
              >
                批量通过
              </Button>
            </Popconfirm>
            <Button
              icon={<CloseOutlined />}
              disabled={!selectedRowKeys.length}
              onClick={() => openReject(selectedRowKeys.map(Number))}
            >
              批量拒绝
            </Button>
          </Space>
          <Space>
            <Button icon={<FilterOutlined />}>筛选</Button>
            <Button icon={<ExportOutlined />}>导出</Button>
          </Space>
        </div>

        {/* 搜索过滤行 */}
        <div style={{ marginBottom: 16 }}>
          <Space wrap>
            <Input
              placeholder="搜索姓名或业务员编号"
              prefix={<SearchOutlined />}
              style={{ width: 220 }}
              value={keyword}
              allowClear
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
            />
            <Select
              allowClear
              placeholder="全部状态"
              style={{ width: 130 }}
              value={status}
              onChange={setStatus}
              options={statusOptions.map((item) => ({
                label: item.label,
                value: Number(item.value),
              }))}
            />
            <Select
              allowClear
              placeholder="全部收款方式"
              style={{ width: 150 }}
              value={paymentMethod}
              onChange={setPaymentMethod}
              options={paymentOptions.map((item) => ({
                label: item.label,
                value: Number(item.value),
              }))}
            />
            <Button type="primary" onClick={handleSearch}>查询</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={pagination}
          size="middle"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            getCheckboxProps: (record) => ({
              // 非待审核不允许勾选
              disabled: record.status !== 0,
            }),
          }}
        />
      </div>

      <RejectModal
        open={rejectOpen}
        ids={rejectIds}
        onSuccess={() => {
          setRejectOpen(false)
          setSelectedRowKeys([])
          reload()
          loadStats()
        }}
        onCancel={() => setRejectOpen(false)}
      />
    </PageContainer>
  )
}

const panelStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: '20px 24px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
}
