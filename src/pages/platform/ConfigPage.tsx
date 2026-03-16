import { useState, useEffect } from 'react'
import {
  Table, Button, Space, Tag, Form, Input,
  Popconfirm, message, Modal, Tooltip, Typography,
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { configApi } from '@/api/config'
import type { SysConfigDTO, SysConfigQueryParam } from '@/types'

const { Text } = Typography

export default function ConfigPage() {
  const [searchForm] = Form.useForm()
  const [editForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)

  const { loading, data, pagination, search, reload } = useTablePage<SysConfigDTO, SysConfigQueryParam>(
    configApi.search,
  )

  useEffect(() => { reload() }, [])

  const handleSearch = () => search(searchForm.getFieldsValue())
  const handleReset = () => { searchForm.resetFields(); search({}) }

  const openCreate = () => {
    setEditingId(null)
    editForm.resetFields()
    setModalOpen(true)
  }

  const openEdit = (record: SysConfigDTO) => {
    setEditingId(record.id)
    editForm.setFieldsValue({
      configKey: record.configKey,
      configValue: record.configValue,
      configName: record.configName,
      remark: record.remark,
    })
    setModalOpen(true)
  }

  const handleSubmit = async () => {
    try {
      const values = await editForm.validateFields()
      setSubmitting(true)
      if (editingId) {
        await configApi.update({ id: editingId, ...values })
        message.success('更新成功')
      } else {
        await configApi.create(values)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } catch {
      // form validation
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await configApi.delete(id)
      message.success('删除成功')
      reload()
    } catch {
      message.error('删除失败')
    }
  }

  const handleRefreshAll = async () => {
    setRefreshing(true)
    try {
      await configApi.refresh()
      message.success('缓存已刷新')
    } catch {
      message.error('刷新失败')
    } finally {
      setRefreshing(false)
    }
  }

  const columns: ColumnsType<SysConfigDTO> = [
    {
      title: '配置键',
      dataIndex: 'configKey',
      key: 'configKey',
      width: 220,
      render: (v: string) => (
        <code style={{ fontSize: 12, background: '#f3f4f6', padding: '2px 6px', borderRadius: 4 }}>
          {v}
        </code>
      ),
    },
    {
      title: '配置名称',
      dataIndex: 'configName',
      key: 'configName',
      width: 180,
      render: (v: string) => <Text strong>{v}</Text>,
    },
    {
      title: '配置值',
      dataIndex: 'configValue',
      key: 'configValue',
      ellipsis: true,
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      ellipsis: true,
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: '更新人',
      dataIndex: 'updateBy',
      key: 'updateBy',
      width: 110,
      render: (v: string) => v ? <Tag style={{ borderRadius: 4 }}>{v}</Tag> : '—',
    },
    {
      title: '更新时间',
      dataIndex: 'updateTime',
      key: 'updateTime',
      width: 155,
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '—',
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={2}>
          <Tooltip title="编辑">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)} />
          </Tooltip>
          <Tooltip title="刷新缓存">
            <Button
              type="text" size="small" icon={<ReloadOutlined />}
              style={{ color: '#6366f1' }}
              onClick={async () => {
                try {
                  await configApi.refresh(record.configKey)
                  message.success(`「${record.configKey}」缓存已刷新`)
                } catch {
                  message.error('刷新失败')
                }
              }}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm title="确定删除该配置？" onConfirm={() => handleDelete(record.id)}>
              <Button type="text" size="small" icon={<DeleteOutlined />} danger />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="系统配置"
      subtitle="管理平台全局配置项，支持缓存刷新"
    >
      <div style={{ padding: '16px 20px 20px' }}>
        {/* 搜索栏 */}
        <Form form={searchForm} layout="inline" style={{ marginBottom: 16 }}>
          <Form.Item name="configKey">
            <Input placeholder="配置键" style={{ width: 160 }} allowClear />
          </Form.Item>
          <Form.Item name="configName">
            <Input placeholder="配置名称" style={{ width: 140 }} allowClear />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" onClick={handleSearch}>查询</Button>
              <Button onClick={handleReset}>重置</Button>
            </Space>
          </Form.Item>
        </Form>

        {/* 操作栏 */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建配置</Button>
          <Button icon={<ReloadOutlined />} loading={refreshing} onClick={handleRefreshAll}>
            刷新全部缓存
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={pagination}
          rowKey="id"
          scroll={{ x: 1000 }}
          size="middle"
        />

        <Modal
          title={editingId ? '编辑配置' : '新建配置'}
          open={modalOpen}
          onOk={handleSubmit}
          onCancel={() => setModalOpen(false)}
          confirmLoading={submitting}
          width={520}
          destroyOnClose
        >
          <Form form={editForm} layout="vertical" style={{ marginTop: 16 }}>
            <Form.Item
              name="configKey"
              label="配置键"
              rules={[{ required: true, message: '请输入配置键' }]}
            >
              <Input
                placeholder="如：system.site.name"
                disabled={!!editingId}
                style={editingId ? { color: '#6b7280' } : undefined}
              />
            </Form.Item>
            <Form.Item
              name="configName"
              label="配置名称"
              rules={[{ required: true, message: '请输入配置名称' }]}
            >
              <Input placeholder="如：站点名称" maxLength={100} />
            </Form.Item>
            <Form.Item name="configValue" label="配置值">
              <Input.TextArea placeholder="配置值" rows={3} />
            </Form.Item>
            <Form.Item name="remark" label="备注">
              <Input.TextArea placeholder="备注说明" rows={2} maxLength={500} />
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </PageContainer>
  )
}
