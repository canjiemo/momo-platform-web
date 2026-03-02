import { useEffect, useState } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Popconfirm,
  message,
  DatePicker,
  Divider,
  Tag,
} from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
  EditOutlined,
  DeleteOutlined,
  CheckCircleOutlined,
  StopOutlined,
  UserOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { tenantApi } from '@/api/tenant'
import { platformRoleApi } from '@/api/role'
import { useTablePage } from '@/hooks/useTablePage'
import PageContainer from '@/components/PageContainer'
import type { SysTenant, SysRole, TenantSearchRequest, TenantCreateRequest, TenantUpdateRequest } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const STATUS_OPTIONS = [
  { label: '待激活', value: 0 },
  { label: '正常', value: 1 },
  { label: '已禁用', value: 2 },
  { label: '已过期', value: 3 },
]

const ADMIN_ACCOUNT_RULE = /^[A-Za-z][A-Za-z0-9_]*$/
const TENANT_CODE_RULE = /^[A-Za-z][A-Za-z0-9_]*$/

function StatusBadge({ status, statusText }: { status: number; statusText?: string }) {
  const map: Record<number, { cls: string; label: string }> = {
    0: { cls: 'badge-inactive', label: '待激活' },
    1: { cls: 'badge-active', label: '正常' },
    2: { cls: 'badge-inactive', label: '已禁用' },
    3: { cls: 'badge-inactive', label: '已过期' },
  }
  const item = map[status] ?? { cls: 'badge-inactive', label: statusText ?? '未知' }
  return <span className={item.cls}>{statusText ?? item.label}</span>
}

export default function TenantPage() {
  const [searchForm] = Form.useForm()
  const [modalForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState<SysTenant | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [platformRoles, setPlatformRoles] = useState<SysRole[]>([])

  const { loading, data, pagination, search, reload } = useTablePage<SysTenant, TenantSearchRequest>(
    tenantApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    reload()
    platformRoleApi.list().then(setPlatformRoles)
  }, [])

  const openCreate = () => {
    setEditingTenant(null)
    modalForm.resetFields()
    modalForm.setFieldsValue({ maxUsers: 1000 })
    setModalOpen(true)
  }

  const openEdit = async (tenant: SysTenant) => {
    setEditingTenant(tenant)
    const [detail, roleIds] = await Promise.all([
      tenantApi.getById(tenant.id),
      tenantApi.getRoles(tenant.id),
    ])
    modalForm.setFieldsValue({
      realName: detail.realName,
      contactPhone: detail.contactPhone,
      contactEmail: detail.contactEmail,
      address: detail.address,
      description: detail.description,
      maxUsers: detail.maxUsers,
      expiredAt: detail.expiredAt ? dayjs(detail.expiredAt) : null,
      roleIds,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await tenantApi.delete(id)
    message.success('删除成功')
    reload()
  }

  const handleToggleStatus = async (tenant: SysTenant) => {
    if (tenant.status === 1) {
      await tenantApi.disable(tenant.id)
      message.success('已禁用')
    } else {
      await tenantApi.enable(tenant.id)
      message.success('已启用')
    }
    reload()
  }

  const handleSubmit = async () => {
    const values = await modalForm.validateFields()
    setSubmitting(true)
    try {
      if (editingTenant) {
        const payload: TenantUpdateRequest = {
          id: editingTenant.id,
          realName: values.realName,
          contactPhone: values.contactPhone,
          contactEmail: values.contactEmail,
          address: values.address,
          description: values.description,
          maxUsers: values.maxUsers,
          expiredAt: values.expiredAt ? dayjs(values.expiredAt).format('YYYY-MM-DD HH:mm:ss') : undefined,
        }
        await Promise.all([
          tenantApi.update(payload),
          tenantApi.assignRoles(editingTenant.id, values.roleIds ?? []),
        ])
        message.success('更新成功')
      } else {
        const payload: TenantCreateRequest = {
          tenantCode: values.tenantCode,
          tenantName: values.tenantName,
          realName: values.realName,
          contactPhone: values.contactPhone,
          contactEmail: values.contactEmail,
          address: values.address,
          description: values.description,
          maxUsers: values.maxUsers,
          expiredAt: values.expiredAt ? dayjs(values.expiredAt).format('YYYY-MM-DD HH:mm:ss') : undefined,
          roleIds: values.roleIds,
        }
        await tenantApi.create(payload)
        message.success('租户创建成功')
      }
      setModalOpen(false)
      reload()
    } finally {
      setSubmitting(false)
    }
  }

  const columns: ColumnsType<SysTenant> = [
    {
      title: '租户编码',
      dataIndex: 'tenantCode',
      key: 'tenantCode',
      width: 160,
      render: (v: string) => (
        <code style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: '#6366f1' }}>
          {v}
        </code>
      ),
    },
    {
      title: '管理员账号',
      dataIndex: 'tenantName',
      key: 'tenantName',
      width: 150,
      render: (v: string) => (
        <Space size={4}>
          <UserOutlined style={{ color: '#6b7280', fontSize: 12 }} />
          <span style={{ fontWeight: 500 }}>{v}</span>
        </Space>
      ),
    },
    {
      title: '学校名称',
      dataIndex: 'realName',
      key: 'realName',
      width: 180,
      render: (v: string) => v ? <span style={{ fontWeight: 600 }}>{v}</span> : '—',
    },
    { title: '联系电话', dataIndex: 'contactPhone', key: 'contactPhone', width: 130, render: (v) => v || '—' },
    { title: '联系邮箱', dataIndex: 'contactEmail', key: 'contactEmail', ellipsis: true, render: (v) => v || '—' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (s: number, record) => <StatusBadge status={s} statusText={record.statusText} />,
    },
    {
      title: '过期时间',
      dataIndex: 'expiredAt',
      key: 'expiredAt',
      width: 160,
      render: (v: string) => v ? v.slice(0, 16) : <Tag color="green" style={{ borderRadius: 6, fontSize: 11 }}>永不过期</Tag>,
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
      width: 200,
      fixed: 'right',
      render: (_, record) => (
        <Space size={4}>
          <Button type="link" size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title={record.status === 1 ? '确认禁用此租户?' : '确认启用此租户?'}
            onConfirm={() => handleToggleStatus(record)}
            okText="确认"
            cancelText="取消"
          >
            <Button
              type="link"
              size="small"
              icon={record.status === 1 ? <StopOutlined /> : <CheckCircleOutlined />}
              danger={record.status === 1}
            >
              {record.status === 1 ? '禁用' : '启用'}
            </Button>
          </Popconfirm>
          <Popconfirm title="确认删除此租户?" onConfirm={() => handleDelete(record.id)} okText="确认" cancelText="取消">
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="租户管理"
      subtitle="管理平台租户（学校）"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          新增租户
        </Button>
      }
    >
      {/* Search */}
      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={(v) => search(v)}>
          <Form.Item name="tenantCode" style={{ marginBottom: 0 }}>
            <Input placeholder="租户编码" allowClear prefix={<SearchOutlined />} style={{ width: 150 }} />
          </Form.Item>
          <Form.Item name="tenantName" style={{ marginBottom: 0 }}>
            <Input placeholder="管理员账号" allowClear style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="contactPhone" style={{ marginBottom: 0 }}>
            <Input placeholder="联系电话" allowClear style={{ width: 140 }} />
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select placeholder="状态" allowClear options={STATUS_OPTIONS} style={{ width: 110 }} />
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
        scroll={{ x: 1200 }}
      />

      <Modal
        title={editingTenant ? `编辑租户 — ${editingTenant.tenantName}` : '新增租户'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={560}
      >
        <Form form={modalForm} layout="vertical" style={{ marginTop: 16 }}>
          {/* 创建时才显示不可修改的字段 */}
          {!editingTenant && (
            <>
              <Divider orientation="left" style={{ fontSize: 12, color: '#9ca3af', margin: '0 0 12px' }}>账号信息（创建后不可修改）</Divider>
              <Form.Item
                name="tenantCode"
                label="租户编码"
                rules={[
                  { required: true, message: '请输入租户编码' },
                  { min: 3, message: '最少3位' },
                  { pattern: TENANT_CODE_RULE, message: '必须以字母开头，只能包含字母、数字和下划线' },
                ]}
              >
                <Input placeholder="如：school_demo（字母开头，字母/数字/下划线）" />
              </Form.Item>
              <Form.Item
                name="tenantName"
                label="管理员账号"
                extra="该账号用于租户管理员登录，创建后不可修改"
                rules={[
                  { required: true, message: '请输入管理员账号' },
                  { min: 3, message: '最少3位' },
                  { pattern: ADMIN_ACCOUNT_RULE, message: '必须以字母开头，只能包含字母、数字和下划线' },
                ]}
              >
                <Input placeholder="如：admin_school（字母开头，字母/数字/下划线）" prefix={<UserOutlined />} />
              </Form.Item>
              <Divider style={{ margin: '4px 0 12px' }} />
            </>
          )}

          {/* 编辑时显示只读信息 */}
          {editingTenant && (
            <div style={{ background: '#f9fafb', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 13 }}>
              <Space size={24}>
                <span>
                  <span style={{ color: '#9ca3af' }}>租户编码：</span>
                  <code style={{ color: '#6366f1', fontSize: 12 }}>{editingTenant.tenantCode}</code>
                </span>
                <span>
                  <span style={{ color: '#9ca3af' }}>管理员账号：</span>
                  <strong>{editingTenant.tenantName}</strong>
                </span>
              </Space>
            </div>
          )}

          <Form.Item
            name="roleIds"
            label="授权角色"
            extra="选择授权给该租户使用的平台角色"
            rules={[{ required: true, message: '请选择至少一个平台角色', type: 'array' }]}
          >
            <Select
              mode="multiple"
              placeholder="请选择平台角色（必填）"
              options={platformRoles.map((r) => ({
                label: r.roleName,
                value: r.id,
              }))}
              optionFilterProp="label"
            />
          </Form.Item>

          <Form.Item name="realName" label="学校名称">
            <Input placeholder="如：某某实验小学" />
          </Form.Item>

          <Space style={{ width: '100%' }} size={12}>
            <Form.Item
              name="contactPhone"
              label="联系电话"
              style={{ flex: 1, marginBottom: 0 }}
              rules={[{ pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' }]}
            >
              <Input placeholder="11位手机号" />
            </Form.Item>
            <Form.Item
              name="contactEmail"
              label="联系邮箱"
              style={{ flex: 1, marginBottom: 0 }}
              rules={[{ type: 'email', message: '邮箱格式不正确' }]}
            >
              <Input placeholder="联系邮箱" />
            </Form.Item>
          </Space>

          <Form.Item name="address" label="学校地址" style={{ marginTop: 12 }}>
            <Input placeholder="详细地址（可选）" />
          </Form.Item>

          <Form.Item name="description" label="备注描述">
            <Input.TextArea rows={2} placeholder="备注（可选）" />
          </Form.Item>

          <Space size={12}>
            <Form.Item name="maxUsers" label="最大用户数">
              <InputNumber min={1} style={{ width: 120 }} placeholder="默认1000" />
            </Form.Item>
            <Form.Item name="expiredAt" label="过期时间">
              <DatePicker showTime format="YYYY-MM-DD HH:mm:ss" placeholder="不填则永不过期" style={{ width: 200 }} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </PageContainer>
  )
}
