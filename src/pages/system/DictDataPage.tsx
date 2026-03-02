import { useEffect, useState } from 'react'
import {
  Table, Button, Modal, Form, Input, Select, InputNumber,
  Space, Popconfirm, message,
} from 'antd'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined,
} from '@ant-design/icons'
import { dictApi, type SysDictData } from '@/api/dict'
import { useTablePage } from '@/hooks/useTablePage'
import PageContainer from '@/components/PageContainer'
import type { ColumnsType } from 'antd/es/table'

const STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

export default function DictDataPage() {
  const [searchForm] = Form.useForm()
  const [modalForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingData, setEditingData] = useState<SysDictData | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const { loading, data, pagination, search, reload } = useTablePage(
    dictApi.searchData,
    { defaultPageSize: 10 },
  )

  useEffect(() => { reload() }, [])

  const openCreate = () => {
    setEditingData(null)
    modalForm.resetFields()
    modalForm.setFieldsValue({ status: 1, sortOrder: 0 })
    setModalOpen(true)
  }

  const openEdit = (row: SysDictData) => {
    setEditingData(row)
    modalForm.setFieldsValue(row)
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await dictApi.deleteData([id])
    message.success('删除成功')
    reload()
  }

  const handleSubmit = async () => {
    const values = await modalForm.validateFields()
    setSubmitting(true)
    try {
      if (editingData) {
        await dictApi.updateData({ id: editingData.id, ...values })
        message.success('更新成功')
      } else {
        await dictApi.createData(values)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } finally {
      setSubmitting(false)
    }
  }

  const columns: ColumnsType<SysDictData> = [
    {
      title: '字典类型',
      dataIndex: 'dictType',
      key: 'dictType',
      width: 200,
      render: (v: string) => (
        <code style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: '#6366f1' }}>
          {v}
        </code>
      ),
    },
    { title: '字典标签', dataIndex: 'dictLabel', key: 'dictLabel', width: 150 },
    {
      title: '字典值',
      dataIndex: 'dictValue',
      key: 'dictValue',
      width: 120,
      render: (v: string) => (
        <code style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: '#22c55e' }}>
          {v}
        </code>
      ),
    },
    { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1 ? <span className="badge-active">启用</span> : <span className="badge-inactive">禁用</span>,
    },
    { title: '备注', dataIndex: 'remark', key: 'remark', ellipsis: true, render: (v) => v || '—' },
    {
      title: '操作',
      key: 'action',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>编辑</Button>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="字典数据"
      subtitle="管理字典类型下的具体数据项"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          新增字典数据
        </Button>
      }
    >
      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={(v) => search(v)}>
          <Form.Item name="dictType" style={{ marginBottom: 0 }}>
            <Input placeholder="字典类型" allowClear prefix={<SearchOutlined />} style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="dictLabel" style={{ marginBottom: 0 }}>
            <Input placeholder="字典标签" allowClear style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select placeholder="状态" allowClear options={STATUS_OPTIONS} style={{ width: 100 }} />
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
        scroll={{ x: 900 }}
      />

      <Modal
        title={editingData ? '编辑字典数据' : '新增字典数据'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={440}
      >
        <Form form={modalForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="dictType" label="字典类型" rules={[{ required: true, message: '请输入字典类型' }]}>
            <Input placeholder="如：sys_user_gender" />
          </Form.Item>
          <Form.Item name="dictLabel" label="字典标签" rules={[{ required: true, message: '请输入字典标签' }]}>
            <Input placeholder="如：男" />
          </Form.Item>
          <Form.Item name="dictValue" label="字典值" rules={[{ required: true, message: '请输入字典值' }]}>
            <Input placeholder="如：1" />
          </Form.Item>
          <Space>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} style={{ width: 100 }} />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} style={{ width: 100 }} />
            </Form.Item>
          </Space>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="备注（可选）" />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  )
}
