import { useEffect, useState } from 'react'
import {
  Table, Button, Modal, Form, Input, Select,
  InputNumber, Space, Popconfirm, message, TreeSelect, Empty,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { organizationApi } from '@/api/organization'
import { useAuthStore } from '@/store/authStore'
import { usePlatformTenantStore } from '@/store/platformTenantStore'
import PlatformTenantBanner from '@/components/PlatformTenantBanner'
import PageContainer from '@/components/PageContainer'
import type { SysOrganization, OrgCreateRequest } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

function stripEmptyChildren(orgs: SysOrganization[]): SysOrganization[] {
  return orgs.map((o) => ({
    ...o,
    children: o.children?.length ? stripEmptyChildren(o.children) : undefined,
  }))
}

function buildTreeSelectData(orgs: SysOrganization[]): any[] {
  return orgs.map((o) => ({
    title: o.orgName,
    value: o.id,
    children: o.children?.length ? buildTreeSelectData(o.children) : undefined,
  }))
}

export default function OrganizationPage() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SysOrganization[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingOrg, setEditingOrg] = useState<SysOrganization | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const isAdmin = useAuthStore((s) => s.isAdmin())
  const { tenantId } = usePlatformTenantStore()
  const isAllMode = isAdmin && (tenantId === null || tenantId === 0)

  const loadData = async (tid?: number | null) => {
    // 全部模式下不加载数据（跨租户树结构无意义）
    if (isAdmin && tid === null) {
      setData([])
      return
    }
    setLoading(true)
    try {
      const tree = await organizationApi.tree(isAdmin && tid ? tid : undefined)
      setData(stripEmptyChildren(tree))
    } finally {
      setLoading(false)
    }
  }

  // 租户切换时重新加载
  useEffect(() => {
    loadData(tenantId)
  }, [tenantId])

  const openCreate = (parentId?: number) => {
    setEditingOrg(null)
    form.resetFields()
    form.setFieldsValue({ parentId, status: 1, sortOrder: 0 })
    setModalOpen(true)
  }

  const openEdit = (org: SysOrganization) => {
    setEditingOrg(org)
    form.setFieldsValue({
      parentId: org.parentId,
      orgName: org.orgName,
      orgCode: org.orgCode,
      leaderId: org.leaderId,
      sortOrder: org.sortOrder,
      status: org.status,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await organizationApi.delete(id)
    message.success('删除成功')
    loadData(tenantId)
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    setSubmitting(true)
    try {
      if (editingOrg) {
        await organizationApi.update({ id: editingOrg.id, ...values })
        message.success('更新成功')
      } else {
        await organizationApi.create(values as OrgCreateRequest)
        message.success('创建成功')
      }
      setModalOpen(false)
      loadData(tenantId)
    } finally {
      setSubmitting(false)
    }
  }

  const columns: ColumnsType<SysOrganization> = [
    { title: '组织名称', dataIndex: 'orgName', key: 'orgName', width: 200 },
    { title: '组织编码', dataIndex: 'orgCode', key: 'orgCode', width: 150 },
    { title: '负责人', dataIndex: 'leaderName', key: 'leaderName', width: 100, render: (v) => v || '—' },
    { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1 ? <span className="badge-active">启用</span> : <span className="badge-inactive">禁用</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<PlusOutlined />} onClick={() => openCreate(record.id)}>
            添加子级
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>
            编辑
          </Button>
          <Popconfirm title="确认删除?" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="组织管理"
      subtitle="管理学校部门和组织架构"
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={() => loadData(tenantId)} disabled={isAllMode}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()} disabled={isAllMode}>
            新增组织
          </Button>
        </Space>
      }
    >
      <PlatformTenantBanner />

      {isAllMode ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description={
            <span style={{ color: '#9ca3af', fontSize: 14 }}>
              {tenantId === 0
                ? '平台级无组织架构，请选择具体租户查看'
                : '请在上方选择具体租户以查看其组织架构'}
            </span>
          }
          style={{ padding: '60px 0' }}
        />
      ) : (
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          pagination={false}
          expandable={{ defaultExpandAllRows: true }}
          scroll={{ x: 800 }}
        />
      )}

      <Modal
        title={editingOrg ? '编辑组织' : '新增组织'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={480}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="parentId" label="上级组织">
            <TreeSelect
              placeholder="不选则为顶级组织"
              allowClear
              treeData={buildTreeSelectData(data)}
              treeDefaultExpandAll
            />
          </Form.Item>
          <Form.Item name="orgName" label="组织名称" rules={[{ required: true, message: '请输入组织名称' }]}>
            <Input placeholder="如：教务处" />
          </Form.Item>
          <Form.Item name="orgCode" label="组织编码" rules={[{ required: true, message: '请输入组织编码' }]}>
            <Input placeholder="如：JIAOWUCHU" />
          </Form.Item>
          <Space style={{ width: '100%' }} styles={{ item: { flex: 1 } }}>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </PageContainer>
  )
}
