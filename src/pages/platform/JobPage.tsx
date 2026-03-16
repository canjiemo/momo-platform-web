import { useState, useEffect } from 'react'
import {
  Table, Button, Space, Tag, Modal, Form, Input, Select,
  Popconfirm, message, Tabs, Tooltip, Badge, Descriptions, DatePicker,
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined,
  PlayCircleOutlined, PauseCircleOutlined, ThunderboltOutlined,
  EyeOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { jobApi, jobLogApi } from '@/api/job'
import type {
  SysJob, SysJobLog,
  JobSearchRequest, JobCreateRequest, JobUpdateRequest,
  JobLogSearchRequest,
} from '@/types'

const { RangePicker } = DatePicker

// ─── Cron 快速选择预设 ─────────────────────────────────────────────────────────

const CRON_PRESETS = [
  {
    group: '按分钟',
    items: [
      { label: '每分钟', value: '0 * * * * ?' },
      { label: '每5分钟', value: '0 */5 * * * ?' },
      { label: '每15分钟', value: '0 */15 * * * ?' },
      { label: '每30分钟', value: '0 */30 * * * ?' },
    ],
  },
  {
    group: '按小时',
    items: [
      { label: '每小时', value: '0 0 * * * ?' },
      { label: '每2小时', value: '0 0 */2 * * ?' },
      { label: '每6小时', value: '0 0 */6 * * ?' },
      { label: '每12小时', value: '0 0 */12 * * ?' },
    ],
  },
  {
    group: '按天',
    items: [
      { label: '每天凌晨', value: '0 0 0 * * ?' },
      { label: '每天上午9点', value: '0 0 9 * * ?' },
      { label: '每天中午12点', value: '0 0 12 * * ?' },
      { label: '每天下午6点', value: '0 0 18 * * ?' },
    ],
  },
  {
    group: '按周',
    items: [
      { label: '每周一凌晨', value: '0 0 0 ? * MON' },
      { label: '每周一9点', value: '0 0 9 ? * MON' },
      { label: '工作日9点', value: '0 0 9 ? * MON-FRI' },
      { label: '每周末凌晨', value: '0 0 0 ? * SAT,SUN' },
    ],
  },
  {
    group: '按月',
    items: [
      { label: '每月1号', value: '0 0 0 1 * ?' },
      { label: '每月15号', value: '0 0 0 15 * ?' },
      { label: '每季度首日', value: '0 0 0 1 1,4,7,10 ?' },
    ],
  },
]

// ─── 任务列表 Tab ──────────────────────────────────────────────────────────────

function JobListTab() {
  const [searchForm] = Form.useForm()
  const [editForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { loading, data, pagination, search, reload } = useTablePage<SysJob, JobSearchRequest>(
    jobApi.search,
  )

  useEffect(() => { reload() }, [])

  const handleSearch = () => {
    search(searchForm.getFieldsValue())
  }

  const handleReset = () => {
    searchForm.resetFields()
    search({})
  }

  const openCreate = () => {
    setEditingId(null)
    editForm.resetFields()
    editForm.setFieldsValue({ status: 1, jobGroup: 'DEFAULT' })
    setModalOpen(true)
  }

  const openEdit = (record: SysJob) => {
    setEditingId(record.id)
    editForm.setFieldsValue({
      jobName: record.jobName,
      jobGroup: record.jobGroup,
      handlerName: record.handlerName,
      cronExpression: record.cronExpression,
      jobParams: record.jobParams,
      status: record.status,
      remark: record.remark,
    })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields()
      setSubmitting(true)
      if (editingId) {
        const req: JobUpdateRequest = { id: editingId, ...values }
        await jobApi.update(req)
        message.success('更新成功')
      } else {
        const req: JobCreateRequest = values
        await jobApi.create(req)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } catch {
      // form validation error
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    await jobApi.delete(id)
    message.success('删除成功')
    reload()
  }

  const handleToggleStatus = async (record: SysJob) => {
    if (record.status === 1) {
      await jobApi.disable(record.id)
      message.success('已禁用')
    } else {
      await jobApi.enable(record.id)
      message.success('已启用')
    }
    reload()
  }

  const handleTrigger = async (record: SysJob) => {
    await jobApi.trigger(record.id)
    message.success(`任务「${record.jobName}」已手动触发`)
  }

  const columns: ColumnsType<SysJob> = [
    {
      title: '任务名称',
      dataIndex: 'jobName',
      key: 'jobName',
      width: 200,
      render: (text: string) => <span style={{ fontWeight: 500 }}>{text}</span>,
    },
    {
      title: '任务分组',
      dataIndex: 'jobGroup',
      key: 'jobGroup',
      width: 110,
      render: (text: string) => <Tag style={{ borderRadius: 4 }}>{text}</Tag>,
    },
    {
      title: '处理器',
      dataIndex: 'handlerName',
      key: 'handlerName',
      width: 200,
      render: (text: string) => (
        <code style={{ fontSize: 12, background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>
          {text}
        </code>
      ),
    },
    {
      title: 'Cron 表达式',
      dataIndex: 'cronExpression',
      key: 'cronExpression',
      width: 160,
      render: (text: string) => (
        <code style={{ fontSize: 12, background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>
          {text}
        </code>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: number) =>
        status === 1
          ? <Badge status="success" text="启用" />
          : <Badge status="default" text="禁用" />,
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 155,
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      key: 'actions',
      width: 140,
      fixed: 'right',
      render: (_, record) => (
        <Space size={2}>
          <Tooltip title="编辑">
            <Button
              type="text" size="small" icon={<EditOutlined />}
              onClick={() => openEdit(record)}
            />
          </Tooltip>
          <Tooltip title={record.status === 1 ? '禁用' : '启用'}>
            <Popconfirm
              title={record.status === 1 ? '确定禁用该任务？' : '确定启用该任务？'}
              onConfirm={() => handleToggleStatus(record)}
            >
              <Button
                type="text" size="small"
                icon={record.status === 1 ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                style={{ color: record.status === 1 ? '#f59e0b' : '#10b981' }}
              />
            </Popconfirm>
          </Tooltip>
          <Tooltip title="手动触发">
            <Popconfirm
              title={`确定立即触发「${record.jobName}」？`}
              onConfirm={() => handleTrigger(record)}
            >
              <Button
                type="text" size="small" icon={<ThunderboltOutlined />}
                style={{ color: '#6366f1' }}
              />
            </Popconfirm>
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm
              title="确定删除该定时任务？"
              onConfirm={() => handleDelete(record.id)}
            >
              <Button type="text" size="small" icon={<DeleteOutlined />} danger />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <>
      <Form form={searchForm} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="jobName">
          <Input placeholder="任务名称" style={{ width: 150 }} allowClear />
        </Form.Item>
        <Form.Item name="jobGroup">
          <Input placeholder="任务分组" style={{ width: 120 }} allowClear />
        </Form.Item>
        <Form.Item name="handlerName">
          <Input placeholder="处理器" style={{ width: 160 }} allowClear />
        </Form.Item>
        <Form.Item name="status">
          <Select placeholder="状态" style={{ width: 100 }} allowClear>
            <Select.Option value={1}>启用</Select.Option>
            <Select.Option value={0}>禁用</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" onClick={handleSearch}>查询</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
        </Form.Item>
      </Form>

      <div style={{ marginBottom: 12 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          新建任务
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        loading={loading}
        pagination={pagination}
        rowKey="id"
        scroll={{ x: 1100 }}
        size="middle"
      />

      <Modal
        title={editingId ? '编辑定时任务' : '新建定时任务'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        width={600}
        destroyOnClose
      >
        <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="jobName"
            label="任务名称"
            rules={[{ required: true, message: '请输入任务名称' }]}
          >
            <Input placeholder="如：课程提醒任务" maxLength={100} />
          </Form.Item>

          <Form.Item name="jobGroup" label="任务分组">
            <Input placeholder="DEFAULT" maxLength={50} />
          </Form.Item>

          <Form.Item
            name="handlerName"
            label="处理器 Bean 名称"
            rules={[{ required: true, message: '请输入处理器名称' }]}
            extra="Spring Bean 名称，如 courseReminderHandler"
          >
            <Input placeholder="courseReminderHandler" maxLength={100} />
          </Form.Item>

          <Form.Item
            name="cronExpression"
            label="Cron 表达式"
            rules={[
              { required: true, message: '请输入 Cron 表达式' },
              {
                pattern: /^(\S+\s){5}\S+$/,
                message: '格式：秒 分 时 日 月 周，共 6 个字段',
              },
            ]}
            extra="6 字段格式：秒 分 时 日 月 周，例如 0 0 9 * * ?"
          >
            <Input placeholder="0 0 9 * * ?" maxLength={50} />
          </Form.Item>

          {/* 快速选择 */}
          <Form.Item label="快速选择" style={{ marginTop: -8 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {CRON_PRESETS.map(({ group, items }) => (
                <div key={group} style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, color: '#9ca3af', minWidth: 48, flexShrink: 0 }}>
                    {group}
                  </span>
                  {items.map(({ label, value }) => (
                    <Tag
                      key={value}
                      style={{ cursor: 'pointer', borderRadius: 4, userSelect: 'none' }}
                      onClick={() => {
                        editForm.setFieldValue('cronExpression', value)
                        editForm.validateFields(['cronExpression'])
                      }}
                    >
                      {label}
                    </Tag>
                  ))}
                </div>
              ))}
            </div>
          </Form.Item>

          <Form.Item name="jobParams" label="任务参数（JSON）">
            <Input.TextArea
              placeholder='{"key": "value"}'
              rows={3}
              style={{ fontFamily: 'monospace' }}
            />
          </Form.Item>

          <Form.Item
            name="status"
            label="状态"
            rules={[{ required: true }]}
          >
            <Select>
              <Select.Option value={1}>启用</Select.Option>
              <Select.Option value={0}>禁用</Select.Option>
            </Select>
          </Form.Item>

          <Form.Item name="remark" label="备注">
            <Input.TextArea placeholder="任务描述" rows={2} maxLength={255} />
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

// ─── 执行日志 Tab ──────────────────────────────────────────────────────────────

function JobLogTab() {
  const [searchForm] = Form.useForm()
  const [detailVisible, setDetailVisible] = useState(false)
  const [detailRecord, setDetailRecord] = useState<SysJobLog | null>(null)

  const { loading, data, pagination, search } = useTablePage<SysJobLog, JobLogSearchRequest>(
    jobLogApi.search,
  )

  const handleSearch = () => {
    const { timeRange, ...rest } = searchForm.getFieldsValue()
    search({
      ...rest,
      startTimeBegin: timeRange?.[0]?.toISOString(),
      startTimeEnd: timeRange?.[1]?.toISOString(),
    })
  }

  const handleReset = () => {
    searchForm.resetFields()
    search({})
  }

  const openDetail = (record: SysJobLog) => {
    setDetailRecord(record)
    setDetailVisible(true)
  }

  const columns: ColumnsType<SysJobLog> = [
    {
      title: '任务名称',
      dataIndex: 'jobName',
      key: 'jobName',
      width: 200,
    },
    {
      title: '处理器',
      dataIndex: 'handlerName',
      key: 'handlerName',
      width: 180,
      render: (text: string) => (
        <code style={{ fontSize: 12, background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>
          {text}
        </code>
      ),
    },
    {
      title: '触发方式',
      dataIndex: 'triggerType',
      key: 'triggerType',
      width: 110,
      render: (type: number) =>
        type === 1
          ? <Tag color="purple">手动触发</Tag>
          : <Tag color="blue">定时触发</Tag>,
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      key: 'startTime',
      width: 165,
      render: (t: string) => dayjs(t).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '耗时',
      dataIndex: 'durationMs',
      key: 'durationMs',
      width: 100,
      render: (ms: number) => ms != null ? `${ms} ms` : '-',
    },
    {
      title: '执行结果',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (status: number) =>
        status === 1
          ? <Badge status="success" text="成功" />
          : <Badge status="error" text="失败" />,
    },
    {
      title: '错误信息',
      dataIndex: 'errorMsg',
      key: 'errorMsg',
      ellipsis: true,
      render: (text: string) =>
        text ? <span style={{ color: '#ef4444', fontSize: 12 }}>{text}</span> : '-',
    },
    {
      title: '操作',
      key: 'actions',
      width: 80,
      fixed: 'right',
      render: (_, record) => (
        <Tooltip title="详情">
          <Button
            type="text" size="small" icon={<EyeOutlined />}
            onClick={() => openDetail(record)}
          />
        </Tooltip>
      ),
    },
  ]

  return (
    <>
      <Form form={searchForm} layout="inline" style={{ marginBottom: 16 }}>
        <Form.Item name="jobId">
          <Input placeholder="任务ID" style={{ width: 100 }} allowClear />
        </Form.Item>
        <Form.Item name="triggerType">
          <Select placeholder="触发类型" style={{ width: 120 }} allowClear>
            <Select.Option value={0}>定时触发</Select.Option>
            <Select.Option value={1}>手动触发</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="status">
          <Select placeholder="执行结果" style={{ width: 110 }} allowClear>
            <Select.Option value={1}>成功</Select.Option>
            <Select.Option value={0}>失败</Select.Option>
          </Select>
        </Form.Item>
        <Form.Item name="timeRange">
          <RangePicker showTime style={{ width: 340 }} />
        </Form.Item>
        <Form.Item>
          <Space>
            <Button type="primary" onClick={handleSearch}>查询</Button>
            <Button onClick={handleReset}>重置</Button>
          </Space>
        </Form.Item>
      </Form>

      <Table
        columns={columns}
        dataSource={data}
        loading={loading}
        pagination={pagination}
        rowKey="id"
        scroll={{ x: 1050 }}
        size="middle"
      />

      <Modal
        title="执行日志详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={<Button onClick={() => setDetailVisible(false)}>关闭</Button>}
        width={640}
      >
        {detailRecord && (
          <Descriptions column={2} bordered size="small" style={{ marginTop: 8 }}>
            <Descriptions.Item label="任务名称" span={2}>
              {detailRecord.jobName}
            </Descriptions.Item>
            <Descriptions.Item label="处理器">
              <code>{detailRecord.handlerName}</code>
            </Descriptions.Item>
            <Descriptions.Item label="触发类型">
              {detailRecord.triggerType === 1
                ? <Tag color="purple">手动触发</Tag>
                : <Tag color="blue">定时触发</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="开始时间">
              {dayjs(detailRecord.startTime).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
            <Descriptions.Item label="结束时间">
              {detailRecord.endTime
                ? dayjs(detailRecord.endTime).format('YYYY-MM-DD HH:mm:ss')
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="执行耗时">
              {detailRecord.durationMs != null ? `${detailRecord.durationMs} ms` : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="执行结果">
              {detailRecord.status === 1
                ? <Badge status="success" text="成功" />
                : <Badge status="error" text="失败" />}
            </Descriptions.Item>
            {detailRecord.errorMsg && (
              <Descriptions.Item label="错误信息" span={2}>
                <pre style={{
                  margin: 0, fontSize: 12, color: '#ef4444',
                  whiteSpace: 'pre-wrap', wordBreak: 'break-all',
                }}>
                  {detailRecord.errorMsg}
                </pre>
              </Descriptions.Item>
            )}
          </Descriptions>
        )}
      </Modal>
    </>
  )
}

// ─── 主页面 ────────────────────────────────────────────────────────────────────

export default function JobPage() {
  return (
    <PageContainer
      title="定时任务"
      subtitle="管理系统定时任务，支持 Cron 表达式调度和手动触发"
    >
      <Tabs
        defaultActiveKey="jobs"
        tabBarStyle={{ padding: '4px 20px 0', marginBottom: 0 }}
        items={[
          {
            key: 'jobs',
            label: '任务列表',
            children: (
              <div style={{ padding: '16px 20px 20px' }}>
                <JobListTab />
              </div>
            ),
          },
          {
            key: 'logs',
            label: '执行日志',
            children: (
              <div style={{ padding: '16px 20px 20px' }}>
                <JobLogTab />
              </div>
            ),
          },
        ]}
      />
    </PageContainer>
  )
}
