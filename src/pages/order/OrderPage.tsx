import { useState, useEffect } from 'react'
import {
  Table, Button, Modal, Input, Select, Space, Tag, Card, Row, Col, Avatar,
} from 'antd'
import {
  SearchOutlined, ReloadOutlined, ExportOutlined, FileTextOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { useDict, useDictLabel } from '@/hooks/useDict'
import { orderApi } from '@/api/order'
import type { BizOrder, OrderQueryParam, OrderStatsDTO } from '@/types'

function fmtAmount(v: number | string): string {
  const n = Number(v)
  return n % 1 === 0 ? String(n) : n.toFixed(2)
}

// ─── 订单详情弹窗 ──────────────────────────────────────────────────────────────

function OrderDetailModal({
  order,
  onClose,
}: {
  order: BizOrder | null
  onClose: () => void
}) {
  const commissionStatusLabel = useDictLabel('order_commission_status', order?.commissionStatus)

  if (!order) return null

  const statusColor = order.commissionStatus === 1 ? 'green' : 'blue'

  return (
    <Modal
      title={
        <Space>
          <FileTextOutlined />
          <span>订单详情</span>
          <span style={{ fontSize: 13, color: '#6b7280', fontWeight: 400 }}>{order.orderNo}</span>
        </Space>
      }
      open={!!order}
      onCancel={onClose}
      footer={<Button onClick={onClose}>关闭</Button>}
      width={700}
      destroyOnClose
    >
      <Row gutter={16} style={{ marginTop: 16 }}>
        <Col span={12}>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>客户手机号</div>
            <div style={{ fontWeight: 600, fontSize: 16 }}>{order.customerPhone}</div>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>订单金额</div>
            <div style={{ fontWeight: 700, fontSize: 22, color: '#1677ff' }}>
              ¥{fmtAmount(order.amount)}
            </div>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>下单时间</div>
            <div>{dayjs(order.createTime).format('YYYY-MM-DD HH:mm')}</div>
          </div>
          <div style={{ marginBottom: 20 }}>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>成交业务员</div>
            <Space>
              <Avatar size={28} style={{ backgroundColor: '#1677ff', fontSize: 12 }}>
                {order.closerUserName?.[0] ?? 'U'}
              </Avatar>
              <span>{order.closerUserName}</span>
            </Space>
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>推广业务员</div>
            {order.promoterUserName ? (
              <Space>
                <Avatar size={28} style={{ backgroundColor: '#1677ff', fontSize: 12 }}>
                  {order.promoterUserName[0]}
                </Avatar>
                <span>{order.promoterUserName}</span>
              </Space>
            ) : (
              <span style={{ color: '#9ca3af' }}>-</span>
            )}
          </div>
        </Col>
        <Col span={12}>
          <Card style={{ background: '#f9fafb', border: '1px solid #e5e7eb' }} bodyStyle={{ padding: 16 }}>
            <Row gutter={8} style={{ marginBottom: 12 }}>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 2 }}>成交比例</div>
                <div style={{ fontWeight: 500 }}>{order.closerCommissionRate}%</div>
              </Col>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 2 }}>推广比例</div>
                <div style={{ fontWeight: 500 }}>
                  {order.promoterCommissionRate != null ? `${order.promoterCommissionRate}%` : '-'}
                </div>
              </Col>
            </Row>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>总佣金</div>
              <div style={{ fontWeight: 700, fontSize: 20, color: '#f59e0b' }}>
                ¥{fmtAmount(order.totalCommission)}
              </div>
            </div>
            <Row gutter={8} style={{ marginBottom: 12 }}>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 2 }}>业务员佣金（成交）</div>
                <div>¥{fmtAmount(order.closerCommission)}</div>
              </Col>
              <Col span={12}>
                <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 2 }}>推广业务员佣金</div>
                <div>
                  {order.promoterCommission != null ? `¥${fmtAmount(order.promoterCommission)}` : '-'}
                </div>
              </Col>
            </Row>
            <div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginBottom: 4 }}>佣金结算状态</div>
              <Tag color={statusColor}>{commissionStatusLabel}</Tag>
            </div>
          </Card>
        </Col>
      </Row>
    </Modal>
  )
}

// ─── 订单中心主页面 ────────────────────────────────────────────────────────────

export default function OrderPage() {
  const [keyword, setKeyword] = useState('')
  const [commissionStatus, setCommissionStatus] = useState<number | undefined>(undefined)
  const [detailOrder, setDetailOrder] = useState<BizOrder | null>(null)
  const [stats, setStats] = useState<OrderStatsDTO | null>(null)

  const commissionStatusOptions = useDict('order_commission_status')

  const { loading, data, pagination, search, reload } = useTablePage<BizOrder, OrderQueryParam>(
    orderApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    reload()
    orderApi.stats().then(setStats).catch(() => {})
  }, [])

  const handleSearch = () => {
    search({ keyword: keyword || undefined, commissionStatus })
  }

  const handleReset = () => {
    setKeyword('')
    setCommissionStatus(undefined)
    reload()
  }

  const openDetail = async (id: number) => {
    try {
      const order = await orderApi.getById(id)
      setDetailOrder(order)
    } catch {
      // silent
    }
  }

  const columns: ColumnsType<BizOrder> = [
    {
      title: '订单编号',
      dataIndex: 'orderNo',
      key: 'orderNo',
      width: 180,
      render: (v: string, record) => (
        <span
          style={{ color: '#1677ff', cursor: 'pointer' }}
          onClick={() => openDetail(record.id)}
        >
          {v}
        </span>
      ),
    },
    {
      title: '商品信息',
      dataIndex: 'productTitle',
      key: 'productTitle',
      width: 160,
    },
    {
      title: '客户信息',
      key: 'customer',
      width: 140,
      render: (_, r) => (
        <div>
          <div style={{ fontSize: 13 }}>{r.customerName}</div>
          <div style={{ fontSize: 12, color: '#6b7280' }}>{r.customerPhone}</div>
        </div>
      ),
    },
    {
      title: '订单金额',
      dataIndex: 'amount',
      key: 'amount',
      width: 110,
      align: 'right',
      render: (v: number) => (
        <span style={{ fontWeight: 600 }}>¥{fmtAmount(v)}</span>
      ),
    },
    {
      title: '办理业务员',
      dataIndex: 'closerUserName',
      key: 'closerUserName',
      width: 110,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 155,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm') : '—',
    },
    {
      title: '佣金',
      dataIndex: 'totalCommission',
      key: 'totalCommission',
      width: 100,
      render: (v: number) => (
        <span style={{ color: '#f59e0b', fontWeight: 600 }}>¥{fmtAmount(v)}</span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      fixed: 'right',
      render: (_, record) => (
        <Button type="link" size="small" onClick={() => openDetail(record.id)}>
          查看详情
        </Button>
      ),
    },
  ]

  return (
    <PageContainer title="订单中心" subtitle="查看和管理订单及佣金信息">
      {/* 统计卡片 */}
      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col span={8}>
          <Card>
            <div style={{ fontSize: 28, fontWeight: 600, lineHeight: '36px' }}>
              {stats?.todayCount ?? '—'}
            </div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>今日新增订单</div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <div style={{ fontSize: 28, fontWeight: 600, lineHeight: '36px' }}>
              {stats != null ? `¥${fmtAmount(stats.todaySales)}` : '—'}
            </div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>今日成交金额统计</div>
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <div style={{ fontSize: 28, fontWeight: 600, lineHeight: '36px' }}>
              {stats != null ? `¥${fmtAmount(stats.pendingCommission)}` : '—'}
            </div>
            <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>预计下次结算发放</div>
          </Card>
        </Col>
      </Row>

      {/* 搜索栏 */}
      <div className="search-bar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space>
            <Input
              placeholder="关键词搜索"
              allowClear
              prefix={<SearchOutlined />}
              style={{ width: 200 }}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onPressEnter={handleSearch}
            />
            <Select
              placeholder="结算状态"
              allowClear
              style={{ width: 130 }}
              value={commissionStatus}
              onChange={(v) => setCommissionStatus(v)}
              options={commissionStatusOptions.map((item) => ({
                label: item.label,
                value: Number(item.value),
              }))}
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>搜索</Button>
            <Button icon={<ReloadOutlined />} onClick={handleReset}>重置</Button>
          </Space>
          <Button icon={<ExportOutlined />}>导出</Button>
        </div>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={pagination}
        scroll={{ x: 1100 }}
        size="middle"
      />

      <OrderDetailModal
        order={detailOrder}
        onClose={() => setDetailOrder(null)}
      />
    </PageContainer>
  )
}
