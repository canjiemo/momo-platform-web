import { useEffect, useState } from 'react'
import {
  Table,
  Button,
  Form,
  Input,
  Space,
  Popconfirm,
  message,
  Modal,
  Descriptions,
  Tag,
  DatePicker,
} from 'antd'
import {
  SearchOutlined,
  ReloadOutlined,
  DeleteOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { logApi } from '@/api/log'
import { useTablePage } from '@/hooks/useTablePage'
import PageContainer from '@/components/PageContainer'
import type { SysOperationLog, LogSearchRequest } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const { RangePicker } = DatePicker

export default function OperationLogPage() {
  const [searchForm] = Form.useForm()
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailLog, setDetailLog] = useState<SysOperationLog | null>(null)
  const [selectedRowKeys, setSelectedRowKeys] = useState<number[]>([])

  const { loading, data, pagination, search, reload } = useTablePage<SysOperationLog, LogSearchRequest>(
    logApi.search,
    { defaultPageSize: 20 },
  )

  useEffect(() => { reload() }, [])

  const openDetail = (log: SysOperationLog) => {
    setDetailLog(log)
    setDetailOpen(true)
  }

  const handleDelete = async (ids: number[]) => {
    await logApi.delete(ids)
    message.success('删除成功')
    setSelectedRowKeys([])
    reload()
  }

  const handleSearch = (values: any) => {
    const params: LogSearchRequest = {
      username: values.username,
      operationDesc: values.operationDesc,
    }
    if (values.timeRange?.length === 2) {
      params.startTime = values.timeRange[0].format('YYYY-MM-DD HH:mm:ss')
      params.endTime = values.timeRange[1].format('YYYY-MM-DD HH:mm:ss')
    }
    search(params)
  }

  const columns: ColumnsType<SysOperationLog> = [
    { title: '操作人', dataIndex: 'username', key: 'username', width: 100 },
    { title: '操作描述', dataIndex: 'operationDesc', key: 'operationDesc', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1 || s === undefined ? (
          <span className="badge-active">成功</span>
        ) : (
          <Tag color="red" style={{ borderRadius: 6 }}>失败</Tag>
        ),
    },
    {
      title: '耗时',
      dataIndex: 'duration',
      key: 'duration',
      width: 90,
      render: (v: number) =>
        v !== undefined ? (
          <span style={{ fontVariantNumeric: 'tabular-nums', color: v > 1000 ? '#ef4444' : '#6b7280' }}>
            {v}ms
          </span>
        ) : (
          '—'
        ),
    },
    { title: 'IP地址', dataIndex: 'ip', key: 'ip', width: 130, render: (v) => v || '—' },
    {
      title: '操作时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 160,
      render: (v: string) => v?.slice(0, 16) || '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EyeOutlined />} onClick={() => openDetail(record)}>
            详情
          </Button>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete([record.id])} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="操作日志"
      subtitle="查看系统操作审计日志"
      extra={
        selectedRowKeys.length > 0 ? (
          <Popconfirm
            title={`确认删除选中的 ${selectedRowKeys.length} 条日志?`}
            onConfirm={() => handleDelete(selectedRowKeys)}
            okText="确认"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />}>
              批量删除 ({selectedRowKeys.length})
            </Button>
          </Popconfirm>
        ) : null
      }
    >
      {/* Search */}
      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
          <Form.Item name="username" style={{ marginBottom: 0 }}>
            <Input placeholder="操作人" allowClear prefix={<SearchOutlined />} style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="operationDesc" style={{ marginBottom: 0 }}>
            <Input placeholder="操作描述" allowClear style={{ width: 160 }} />
          </Form.Item>
          <Form.Item name="timeRange" style={{ marginBottom: 0 }}>
            <RangePicker showTime style={{ width: 360 }} />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />}>搜索</Button>
              <Button icon={<ReloadOutlined />} onClick={() => { searchForm.resetFields(); reload() }}>重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={pagination}
        rowSelection={{
          selectedRowKeys,
          onChange: (keys) => setSelectedRowKeys(keys as number[]),
        }}
        scroll={{ x: 900 }}
      />

      {/* Detail Modal */}
      <Modal
        title="日志详情"
        open={detailOpen}
        onCancel={() => setDetailOpen(false)}
        footer={null}
        width={640}
      >
        {detailLog && (
          <Descriptions column={2} bordered size="small" style={{ marginTop: 16 }}>
            <Descriptions.Item label="操作人">{detailLog.username}</Descriptions.Item>
            <Descriptions.Item label="操作描述">{detailLog.operationDesc}</Descriptions.Item>
            <Descriptions.Item label="IP地址">{detailLog.ip || '—'}</Descriptions.Item>
            <Descriptions.Item label="耗时">{detailLog.duration ? `${detailLog.duration}ms` : '—'}</Descriptions.Item>
            <Descriptions.Item label="操作时间" span={2}>{detailLog.createTime}</Descriptions.Item>
            {detailLog.method && (
              <Descriptions.Item label="接口方法" span={2}>
                <code style={{ fontSize: 12 }}>{detailLog.method}</code>
              </Descriptions.Item>
            )}
            {detailLog.params && (
              <Descriptions.Item label="请求参数" span={2}>
                <pre style={{ margin: 0, fontSize: 12, maxHeight: 200, overflow: 'auto' }}>
                  {(() => {
                    try { return JSON.stringify(JSON.parse(detailLog.params!), null, 2) }
                    catch { return detailLog.params }
                  })()}
                </pre>
              </Descriptions.Item>
            )}
            {detailLog.result && (
              <Descriptions.Item label="返回结果" span={2}>
                <pre style={{ margin: 0, fontSize: 12, maxHeight: 200, overflow: 'auto' }}>
                  {(() => {
                    try { return JSON.stringify(JSON.parse(detailLog.result!), null, 2) }
                    catch { return detailLog.result }
                  })()}
                </pre>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </PageContainer>
  )
}
