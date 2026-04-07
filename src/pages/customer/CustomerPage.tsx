import { useState, useEffect } from 'react'
import {
  Table, Button, Input, Space, Avatar, DatePicker, Form, Row, Col,
  Modal, message, Popconfirm,
} from 'antd'
import {
  SearchOutlined, ReloadOutlined, UserAddOutlined, TeamOutlined,
  EditOutlined, DeleteOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { customerApi } from '@/api/customer'
import type { CustomerDTO, CustomerQueryParam, CustomerStatsDTO, CustomerCreateRequest, CustomerUpdateRequest } from '@/types'

const { RangePicker } = DatePicker

// 根据 level 值生成 avatar 颜色
const LEVEL_COLOR: Record<string, string> = {
  platinum: '#6366f1',
  enterprise: '#f59e0b',
  standard: '#3b82f6',
  new: '#6b7280',
}

function levelColor(level: string): string {
  const key = level?.toLowerCase() ?? ''
  for (const [k, v] of Object.entries(LEVEL_COLOR)) {
    if (key.includes(k)) return v
  }
  return '#3b82f6'
}

// ─── 客户行头像+姓名+等级 ────────────────────────────────────────────────────

function CustomerNameCell({ record }: { record: CustomerDTO }) {
  const color = levelColor(record.level)
  return (
    <Space>
      <Avatar style={{ backgroundColor: color, fontSize: 14, flexShrink: 0 }}>
        {record.realName?.[0] ?? 'U'}
      </Avatar>
      <div>
        <div style={{ fontWeight: 500 }}>{record.realName}</div>
        <div style={{ fontSize: 11, color: '#9ca3af', letterSpacing: 1 }}>
          {record.levelDesc || record.level}
        </div>
      </div>
    </Space>
  )
}

// ─── 新增/编辑弹窗 ────────────────────────────────────────────────────────────

function CustomerFormModal({
  open,
  record,
  onSuccess,
  onCancel,
}: {
  open: boolean
  record: CustomerDTO | null
  onSuccess: () => void
  onCancel: () => void
}) {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const isEdit = !!record

  useEffect(() => {
    if (open) {
      form.setFieldsValue(record ? { realName: record.realName, phone: record.phone } : {})
    } else {
      form.resetFields()
    }
  }, [open, record])

  const handleOk = async () => {
    const values = await form.validateFields()
    setLoading(true)
    try {
      if (isEdit) {
        await customerApi.update({ id: record!.id, ...values } as CustomerUpdateRequest)
        message.success('修改成功')
      } else {
        await customerApi.create(values as CustomerCreateRequest)
        message.success('创建成功')
      }
      onSuccess()
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal
      title={isEdit ? '编辑客户' : '新增客户'}
      open={open}
      onOk={handleOk}
      onCancel={onCancel}
      confirmLoading={loading}
      destroyOnClose
      width={480}
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item
          name="realName"
          label="客户姓名"
          rules={[{ required: true, message: '请输入客户姓名' }]}
        >
          <Input placeholder="输入姓名" />
        </Form.Item>
        <Form.Item
          name="phone"
          label="手机号"
          rules={[
            { required: true, message: '请输入手机号' },
            { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' },
          ]}
        >
          <Input placeholder="输入手机号" />
        </Form.Item>
      </Form>
    </Modal>
  )
}

// ─── 客户管理主页面 ───────────────────────────────────────────────────────────

export default function CustomerPage() {
  const [realName, setRealName] = useState('')
  const [phone, setPhone] = useState('')
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null)
  const [stats, setStats] = useState<CustomerStatsDTO | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [editRecord, setEditRecord] = useState<CustomerDTO | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])

  const { loading, data, pagination, search, reload } = useTablePage<CustomerDTO, CustomerQueryParam>(
    customerApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    reload()
    customerApi.stats().then(setStats).catch(() => {})
  }, [])

  const buildParams = (): CustomerQueryParam => ({
    realName: realName || undefined,
    phone: phone || undefined,
    startTime: dateRange?.[0]?.format('YYYY-MM-DD') ?? undefined,
    endTime: dateRange?.[1]?.format('YYYY-MM-DD') ?? undefined,
  })

  const handleSearch = () => {
    search(buildParams())
  }

  const handleReset = () => {
    setRealName('')
    setPhone('')
    setDateRange(null)
    reload()
  }

  const handleDelete = async (ids: string[]) => {
    await customerApi.delete(ids)
    message.success('删除成功')
    setSelectedRowKeys([])
    reload()
  }

  const openCreate = () => {
    setEditRecord(null)
    setModalOpen(true)
  }

  const openEdit = (record: CustomerDTO) => {
    setEditRecord(record)
    setModalOpen(true)
  }

  const growthRate = stats?.growthRate ?? 0
  const growthText = growthRate >= 0 ? `+${growthRate}%` : `${growthRate}%`
  const growthColor = growthRate >= 0 ? '#10b981' : '#ef4444'

  const columns: ColumnsType<CustomerDTO> = [
    {
      title: '姓名',
      key: 'name',
      width: 220,
      render: (_, record) => <CustomerNameCell record={record} />,
    },
    {
      title: '手机号',
      dataIndex: 'phone',
      key: 'phone',
      width: 150,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 170,
      render: (v: string) => v ? dayjs(v).format('YYYY-MM-DD HH:mm:ss') : '—',
    },
    {
      title: '业务员',
      dataIndex: 'salespersonName',
      key: 'salespersonName',
      width: 120,
      render: (v?: string) => v ?? '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除该客户？"
            onConfirm={() => handleDelete([String(record.id)])}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="客户管理"
      extra={
        <div
          style={{
            background: '#fff',
            borderRadius: 12,
            padding: '14px 24px',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 10,
              background: '#e0f2fe',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <TeamOutlined style={{ fontSize: 22, color: '#0ea5e9' }} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 2 }}>本月新增客户</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ fontSize: 26, fontWeight: 700, lineHeight: 1 }}>
                {stats?.monthCount != null ? stats.monthCount.toLocaleString() : '—'}
              </span>
              <span style={{ fontSize: 13, color: growthColor, fontWeight: 500 }}>
                {stats != null ? growthText : ''}
              </span>
            </div>
          </div>
        </div>
      }
    >
      {/* 搜索栏 */}
      <div className="search-bar">
        <Row gutter={16} align="middle">
          <Col>
            <div>
              <div style={{ fontSize: 12, color: '#374151', marginBottom: 6 }}>客户姓名</div>
              <Input
                placeholder="输入姓名"
                style={{ width: 200 }}
                value={realName}
                onChange={(e) => setRealName(e.target.value)}
                onPressEnter={handleSearch}
              />
            </div>
          </Col>
          <Col>
            <div>
              <div style={{ fontSize: 12, color: '#374151', marginBottom: 6 }}>手机号</div>
              <Input
                placeholder="输入手机号"
                style={{ width: 200 }}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                onPressEnter={handleSearch}
              />
            </div>
          </Col>
          <Col>
            <div>
              <div style={{ fontSize: 12, color: '#374151', marginBottom: 6 }}>注册时间</div>
              <RangePicker
                style={{ width: 240 }}
                value={dateRange}
                onChange={(v) => setDateRange(v as [dayjs.Dayjs | null, dayjs.Dayjs | null] | null)}
              />
            </div>
          </Col>
          <Col style={{ paddingTop: 20 }}>
            <Space>
              <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>查询</Button>
              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Col>
          <Col flex="auto" style={{ paddingTop: 20, textAlign: 'right' }}>
            <Space>
              {selectedRowKeys.length > 0 && (
                <Popconfirm
                  title={`确认删除选中的 ${selectedRowKeys.length} 条记录？`}
                  onConfirm={() => handleDelete(selectedRowKeys.map(String))}
                  okText="确认"
                  cancelText="取消"
                >
                  <Button danger icon={<DeleteOutlined />}>
                    批量删除 ({selectedRowKeys.length})
                  </Button>
                </Popconfirm>
              )}
              <Button icon={<ReloadOutlined />} onClick={() => reload()}>刷新</Button>
              <Button type="primary" icon={<UserAddOutlined />} onClick={openCreate}>新增客户</Button>
            </Space>
          </Col>
        </Row>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={pagination}
        scroll={{ x: 900 }}
        size="middle"
        rowSelection={{
          selectedRowKeys,
          onChange: setSelectedRowKeys,
        }}
      />

      <CustomerFormModal
        open={modalOpen}
        record={editRecord}
        onSuccess={() => {
          setModalOpen(false)
          reload()
        }}
        onCancel={() => setModalOpen(false)}
      />
    </PageContainer>
  )
}
