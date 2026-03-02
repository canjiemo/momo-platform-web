import { useEffect } from 'react'
import {
  Table, Button, Modal, Form, Input, Select,
  Space, Popconfirm, message, Row, Col,
} from 'antd'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined, KeyOutlined,
} from '@ant-design/icons'
import { userApi } from '@/api/user'
import { roleApi } from '@/api/role'
import { useTablePage } from '@/hooks/useTablePage'
import { useAuthStore } from '@/store/authStore'
import { usePlatformTenantStore } from '@/store/platformTenantStore'
import PlatformTenantBanner from '@/components/PlatformTenantBanner'
import PageContainer from '@/components/PageContainer'
import type { SysUser, SysRole, UserSearchRequest, UserCreateRequest, UserUpdateRequest } from '@/types'
import type { ColumnsType } from 'antd/es/table'
import { useState } from 'react'

const STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

export default function UserPage() {
  const [searchForm] = Form.useForm()
  const [modalForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<SysUser | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [roleOptions, setRoleOptions] = useState<SysRole[]>([])

  const isAdmin = useAuthStore((s) => s.isAdmin())
  const { tenantId } = usePlatformTenantStore()
  const isReadOnly = isAdmin && tenantId === null

  const { loading, data, pagination, search, reload } = useTablePage<SysUser, UserSearchRequest>(
    userApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    const params: UserSearchRequest = {}
    if (isAdmin && tenantId !== null) params.tenantId = tenantId
    search(params)
  }, [tenantId])

  useEffect(() => {
    roleApi.list().then(setRoleOptions)
  }, [])

  const openCreate = () => {
    setEditingUser(null)
    modalForm.resetFields()
    modalForm.setFieldsValue({ status: 1 })
    setModalOpen(true)
  }

  const openEdit = async (user: SysUser) => {
    setEditingUser(user)
    const detail = await userApi.getById(user.id)
    modalForm.setFieldsValue({
      realName: detail.realName,
      status: detail.status,
      roleIds: detail.roles?.map((r) => String(r.id)) ?? [],
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await userApi.delete([id])
    message.success('删除成功')
    reload()
  }

  const handleResetPassword = async (id: number) => {
    await userApi.initPassword(id)
    message.success('密码已重置为默认密码')
  }

  const handleSubmit = async () => {
    const values = await modalForm.validateFields()
    setSubmitting(true)
    try {
      if (editingUser) {
        const payload: UserUpdateRequest = {
          id: editingUser.id,
          realName: values.realName,
          status: values.status,
          roleIds: values.roleIds,
        }
        await userApi.update(payload)
        message.success('更新成功')
      } else {
        const payload: UserCreateRequest = {
          username: values.username,
          password: values.password,
          realName: values.realName,
          status: values.status,
          roleIds: values.roleIds,
        }
        await userApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } finally {
      setSubmitting(false)
    }
  }

  const handleSearch = (values: any) => {
    const params: UserSearchRequest = { ...values }
    if (isAdmin && tenantId !== null) params.tenantId = tenantId
    search(params)
  }

  const columns: ColumnsType<SysUser> = [
    { title: '用户名', dataIndex: 'username', key: 'username', width: 130, ellipsis: true },
    { title: '姓名', dataIndex: 'realName', key: 'realName', width: 100 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1 ? <span className="badge-active">启用</span> : <span className="badge-inactive">禁用</span>,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 160,
      render: (v: string) => v?.slice(0, 16) || '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}
            disabled={isReadOnly}>
            编辑
          </Button>
          <Popconfirm title="确认重置密码?" onConfirm={() => handleResetPassword(record.id)}
            okText="确认" cancelText="取消" disabled={isReadOnly}>
            <Button type="link" size="small" icon={<KeyOutlined />} disabled={isReadOnly}>
              重置密码
            </Button>
          </Popconfirm>
          <Popconfirm title="确认删除此用户?" onConfirm={() => handleDelete(record.id)}
            okText="确认" cancelText="取消" disabled={isReadOnly}>
            <Button type="link" size="small" danger icon={<DeleteOutlined />} disabled={isReadOnly}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="用户管理"
      subtitle="管理系统用户账号和权限"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={isReadOnly}>
          新增用户
        </Button>
      }
    >
      <PlatformTenantBanner />

      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
          <Form.Item name="username" style={{ marginBottom: 0 }}>
            <Input placeholder="用户名" allowClear prefix={<SearchOutlined />} style={{ width: 160 }} />
          </Form.Item>
          <Form.Item name="realName" style={{ marginBottom: 0 }}>
            <Input placeholder="姓名" allowClear style={{ width: 130 }} />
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
        scroll={{ x: 700 }}
      />

      <Modal
        title={editingUser ? '编辑用户' : '新增用户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={520}
      >
        <Form form={modalForm} layout="vertical" style={{ marginTop: 16 }}>
          {!editingUser && (
            <Row gutter={16}>
              <Col span={12}>
                <Form.Item name="username" label="用户名" rules={[{ required: true, message: '请输入用户名' }]}>
                  <Input placeholder="请输入用户名" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="password" label="初始密码" rules={[{ required: true, message: '请输入初始密码' }]}>
                  <Input.Password placeholder="请输入初始密码" />
                </Form.Item>
              </Col>
            </Row>
          )}
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="realName" label="姓名" rules={[{ required: true, message: '请输入姓名' }]}>
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="status" label="状态">
                <Select options={STATUS_OPTIONS} placeholder="请选择状态" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="roleIds" label="角色">
            <Select
              mode="multiple"
              placeholder="请选择角色（可选）"
              options={roleOptions.map((r) => ({ label: r.roleName, value: String(r.id) }))}
              optionFilterProp="label"
              allowClear
            />
          </Form.Item>
        </Form>
      </Modal>
    </PageContainer>
  )
}
