import { useState, useEffect } from 'react'
import {
  Table, Button, Input, Select, Space, Avatar, Tag, Progress, Row, Col, Typography,
} from 'antd'
import {
  SearchOutlined, ExportOutlined, RiseOutlined, ClockCircleOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip as RcTooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { useDict } from '@/hooks/useDict'
import { commissionApi } from '@/api/commission'
import type {
  CommissionOverviewDTO, CommissionTrendDTO, CommissionRankingDTO,
  CommissionDetailDTO, CommissionDetailQueryParam,
} from '@/types'

const { Text } = Typography

function fmtAmount(v: number | string | undefined | null): string {
  if (v === undefined || v === null) return '0'
  const n = Number(v)
  return n % 1 === 0
    ? n.toLocaleString()
    : n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

// 排行榜头像颜色
const RANK_COLORS = ['#6366f1', '#f59e0b', '#10b981', '#6b7280', '#9ca3af']

// ─── 概览卡片 ────────────────────────────────────────────────────────────────

function OverviewCards({ data }: { data: CommissionOverviewDTO | null }) {
  const growth = data?.monthGrowthRate
  const withdrawableRate = data?.withdrawableRate ?? 0
  const totalForBar = data ? Number(data.totalCommission) : 1
  const withdrawnRate = data
    ? Math.min(100, Math.round((Number(data.withdrawnCommission) / (totalForBar || 1)) * 100))
    : 0

  return (
    <Row gutter={16} style={{ marginBottom: 24 }}>
      {/* 累计佣金 */}
      <Col span={6}>
        <div style={cardStyle}>
          <div style={cardLabel}>累计佣金</div>
          <div style={cardValue}>¥{fmtAmount(data?.totalCommission)}</div>
          {growth != null && (
            <div style={{ marginTop: 8, fontSize: 13, color: growth >= 0 ? '#10b981' : '#ef4444' }}>
              <RiseOutlined /> 较上月 {growth >= 0 ? '+' : ''}{growth}%
            </div>
          )}
        </div>
      </Col>

      {/* 可提现佣金 */}
      <Col span={6}>
        <div style={cardStyle}>
          <div style={cardLabel}>可提现佣金</div>
          <div style={cardValue}>¥{fmtAmount(data?.withdrawableCommission)}</div>
          <div style={{ marginTop: 8 }}>
            <Progress
              percent={Number(withdrawableRate ?? 0)}
              showInfo={false}
              strokeColor="#3b82f6"
              trailColor="#e5e7eb"
              size="small"
            />
            <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>
              占比 {withdrawableRate ?? 0}%
            </div>
          </div>
        </div>
      </Col>

      {/* 待提现佣金 */}
      <Col span={6}>
        <div style={cardStyle}>
          <div style={cardLabel}>待提现佣金</div>
          <div style={{ ...cardValue, color: '#f59e0b' }}>¥{fmtAmount(data?.pendingCommission)}</div>
          <div style={{ marginTop: 8, fontSize: 12, color: '#6b7280' }}>
            <ClockCircleOutlined style={{ marginRight: 4 }} />
            预计 3-5 个工作日内到账
          </div>
        </div>
      </Col>

      {/* 已提现佣金 */}
      <Col span={6}>
        <div style={cardStyle}>
          <div style={cardLabel}>已提现佣金</div>
          <div style={{ ...cardValue, color: '#6b7280' }}>¥{fmtAmount(data?.withdrawnCommission)}</div>
          <div style={{ marginTop: 8 }}>
            <Progress
              percent={withdrawnRate}
              showInfo={false}
              strokeColor="#d1d5db"
              trailColor="#f3f4f6"
              size="small"
            />
          </div>
        </div>
      </Col>
    </Row>
  )
}

const cardStyle: React.CSSProperties = {
  background: '#fff',
  borderRadius: 12,
  padding: '20px 24px',
  boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
  height: '100%',
}
const cardLabel: React.CSSProperties = { fontSize: 13, color: '#6b7280', marginBottom: 8 }
const cardValue: React.CSSProperties = { fontSize: 28, fontWeight: 700, lineHeight: 1.2 }

// ─── 趋势图 + 排行榜 ─────────────────────────────────────────────────────────

function TrendAndRanking({
  trend,
  ranking,
}: {
  trend: CommissionTrendDTO[]
  ranking: CommissionRankingDTO[]
}) {
  // X 轴只显示部分日期（首/中/末/今日）
  const chartData = trend.map((item) => ({
    date: dayjs(item.date).format('M-DD'),
    commission: Number(item.commission),
  }))

  return (
    <Row gutter={16} style={{ marginBottom: 24 }}>
      {/* 柱状图 */}
      <Col span={15}>
        <div style={{ ...cardStyle, padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <span style={{ fontWeight: 600, fontSize: 15 }}>佣金收益趋势（近15天）</span>
            <Space style={{ fontSize: 12, color: '#6b7280' }}>
              <span style={{ width: 10, height: 10, borderRadius: '50%', background: '#93c5fd', display: 'inline-block' }} />
              收益金额
            </Space>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} barSize={18} margin={{ left: -10, right: 8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis tick={{ fontSize: 11, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <RcTooltip
                formatter={(v) => [`¥${fmtAmount(v as number)}`, '收益金额']}
                contentStyle={{ borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="commission" fill="#93c5fd" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Col>

      {/* 排行榜 */}
      <Col span={9}>
        <div style={{ ...cardStyle, padding: '20px 24px' }}>
          <div style={{ fontWeight: 600, fontSize: 15, marginBottom: 16 }}>佣金收益趋势（近15天）</div>
          {ranking.map((item, idx) => (
            <div
              key={item.rank}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 0',
                borderBottom: idx < ranking.length - 1 ? '1px solid #f3f4f6' : 'none',
              }}
            >
              <span style={{
                width: 20, textAlign: 'center', fontSize: 13, fontWeight: 600,
                color: idx < 3 ? '#1677ff' : '#9ca3af',
              }}>
                {item.rank}
              </span>
              <Avatar
                size={32}
                style={{ backgroundColor: RANK_COLORS[idx] ?? '#9ca3af', fontSize: 13, flexShrink: 0 }}
              >
                {item.realName?.[0]}
              </Avatar>
              <span style={{ flex: 1, fontSize: 14 }}>{item.realName}</span>
              <span style={{ fontSize: 14, fontWeight: 600, color: '#1f2937' }}>
                ¥{fmtAmount(item.commission)}
              </span>
            </div>
          ))}
          <div style={{ textAlign: 'center', marginTop: 16 }}>
            <Button type="link" size="small">查看全部排行</Button>
          </div>
        </div>
      </Col>
    </Row>
  )
}

// ─── 佣金明细表 ───────────────────────────────────────────────────────────────

function DetailTable() {
  const [salespersonName, setSalespersonName] = useState('')
  const [orderNo, setOrderNo] = useState('')
  const [commissionType, setCommissionType] = useState<number | undefined>()
  const [commissionStatus, setCommissionStatus] = useState<number | undefined>()

  const typeOptions = useDict('commission_type')
  const statusOptions = useDict('commission_withdraw_status')

  const { loading, data, pagination, search, reload } = useTablePage<
    CommissionDetailDTO,
    CommissionDetailQueryParam
  >(commissionApi.searchDetail, { defaultPageSize: 10 })

  useEffect(() => { reload() }, [])

  const handleSearch = () => {
    search({
      salespersonName: salespersonName || undefined,
      orderNo: orderNo || undefined,
      commissionType,
      commissionStatus,
    })
  }

  const handleReset = () => {
    setSalespersonName('')
    setOrderNo('')
    setCommissionType(undefined)
    setCommissionStatus(undefined)
    reload()
  }

  const columns: ColumnsType<CommissionDetailDTO> = [
    {
      title: '订单号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 200,
      render: (v: string) => <span style={{ color: '#1677ff', cursor: 'pointer' }}>{v}</span>,
    },
    {
      title: '业务员',
      dataIndex: 'salespersonName',
      key: 'salespersonName',
      width: 130,
      render: (v: string) => (
        <Space size={6}>
          <Avatar size={26} style={{ backgroundColor: '#6366f1', fontSize: 12, flexShrink: 0 }}>
            {v?.[0]}
          </Avatar>
          <span>{v}</span>
        </Space>
      ),
    },
    {
      title: '类型',
      dataIndex: 'commissionTypeDesc',
      key: 'commissionType',
      width: 90,
      // commissionTypeDesc 由后端 @MyDict 自动生成
      render: (v: string, r) => (
        <Tag color={r.commissionType === 1 ? 'blue' : 'purple'}>{v}</Tag>
      ),
    },
    {
      title: '佣金金额',
      dataIndex: 'commissionAmount',
      key: 'commissionAmount',
      width: 120,
      align: 'right',
      render: (v: number) => (
        <span style={{ fontWeight: 600 }}>¥{fmtAmount(v)}</span>
      ),
    },
    {
      title: '状态',
      key: 'commissionStatus',
      width: 100,
      // commissionStatusDesc 由后端 @MyDict 自动生成
      render: (_, r) => (
        <Space size={4}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%', display: 'inline-block',
            background: r.commissionStatus === 1 ? '#10b981' : '#f59e0b',
          }} />
          <span style={{ fontSize: 13 }}>{r.commissionStatusDesc}</span>
        </Space>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 160,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '—',
    },
  ]

  return (
    <div style={{ background: '#fff', borderRadius: 12, padding: '20px 24px', boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
      {/* 标题行 */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <span style={{ fontWeight: 600, fontSize: 16 }}>佣金明细列表</span>
        <Space>
          <Input
            placeholder="业务员姓名"
            prefix={<SearchOutlined />}
            style={{ width: 160 }}
            value={salespersonName}
            onChange={(e) => setSalespersonName(e.target.value)}
            onPressEnter={handleSearch}
            allowClear
          />
          <Input
            placeholder="订单号搜索"
            prefix={<SearchOutlined />}
            style={{ width: 160 }}
            value={orderNo}
            onChange={(e) => setOrderNo(e.target.value)}
            onPressEnter={handleSearch}
            allowClear
          />
          <Button type="primary" icon={<ExportOutlined />}>导出明细</Button>
        </Space>
      </div>

      {/* 筛选行 */}
      <div style={{ marginBottom: 16 }}>
        <Space>
          <Select
            allowClear
            placeholder="全部类型"
            style={{ width: 130 }}
            value={commissionType}
            onChange={(v) => { setCommissionType(v); }}
            options={typeOptions.map((item) => ({
              label: item.label,
              value: Number(item.value),
            }))}
          />
          <Select
            allowClear
            placeholder="全部状态"
            style={{ width: 130 }}
            value={commissionStatus}
            onChange={(v) => { setCommissionStatus(v); }}
            options={statusOptions.map((item) => ({
              label: item.label,
              value: Number(item.value),
            }))}
          />
          <Button type="primary" size="small" onClick={handleSearch}>查询</Button>
          <Button size="small" onClick={handleReset}>重置</Button>
        </Space>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="orderNo"
        loading={loading}
        pagination={pagination}
        size="middle"
      />
    </div>
  )
}

// ─── 主页面 ──────────────────────────────────────────────────────────────────

export default function CommissionPage() {
  const [overview, setOverview] = useState<CommissionOverviewDTO | null>(null)
  const [trend, setTrend] = useState<CommissionTrendDTO[]>([])
  const [ranking, setRanking] = useState<CommissionRankingDTO[]>([])

  useEffect(() => {
    commissionApi.overview().then(setOverview).catch(() => {})
    commissionApi.trend().then(setTrend).catch(() => {})
    commissionApi.ranking().then(setRanking).catch(() => {})
  }, [])

  return (
    <PageContainer title="佣金中心" subtitle="实时监控您的业务佣金流向与结算状态">
      <OverviewCards data={overview} />
      <TrendAndRanking trend={trend} ranking={ranking} />
      <DetailTable />
    </PageContainer>
  )
}
