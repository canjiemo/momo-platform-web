import { useEffect, useState, useCallback } from 'react'
import {
  Table, Button, Modal, Form, Input, Select,
  Space, Popconfirm, message, Tree, Tag,
} from 'antd'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined, BranchesOutlined,
} from '@ant-design/icons'
import { platformRoleApi } from '@/api/role'
import { menuApi } from '@/api/menu'
import { useTablePage } from '@/hooks/useTablePage'
import PageContainer from '@/components/PageContainer'
import type { SysRole, RoleSearchRequest, RoleCreateRequest, RoleUpdateRequest, SysMenu } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

const FEATURE_LEVEL_OPTIONS = [
  { label: '基础版', value: 1 },
  { label: '标准版', value: 2 },
  { label: '企业版', value: 3 },
]

const FEATURE_LEVEL_MAP: Record<number, { label: string; color: string }> = {
  1: { label: '基础版', color: 'default' },
  2: { label: '标准版', color: 'blue' },
  3: { label: '企业版', color: 'purple' },
}

const ROLECODE_RULE = /^[A-Z][A-Z0-9_]*$/

function flattenMenuTree(menus: SysMenu[]): any[] {
  return menus.map((m) => ({
    title: m.menuName,
    key: String(m.id),
    children: m.children?.length ? flattenMenuTree(m.children) : undefined,
  }))
}

export default function PlatformRolePage() {
  const [searchForm] = Form.useForm()
  const [modalForm] = Form.useForm()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<SysRole | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const [menuModalOpen, setMenuModalOpen] = useState(false)
  const [assigningRole, setAssigningRole] = useState<SysRole | null>(null)
  const [menuTree, setMenuTree] = useState<any[]>([])
  const [checkedKeys, setCheckedKeys] = useState<string[]>([])
  const [menuAssigning, setMenuAssigning] = useState(false)

  const { loading, data, pagination, search, reload } = useTablePage<SysRole, RoleSearchRequest>(
    platformRoleApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => { reload() }, [])

  const openCreate = () => {
    setEditingRole(null)
    modalForm.resetFields()
    modalForm.setFieldsValue({ status: 1 })
    setModalOpen(true)
  }

  const openEdit = (role: SysRole) => {
    setEditingRole(role)
    modalForm.setFieldsValue({
      roleCode: role.roleCode,
      roleName: role.roleName,
      featureLevel: role.featureLevel,
      description: role.description,
      status: role.status,
    })
    setModalOpen(true)
  }

  const openAssignMenu = async (role: SysRole) => {
    setAssigningRole(role)
    const [tree, menuIds] = await Promise.all([
      menuApi.tree(),
      platformRoleApi.getRoleMenus(role.id),
    ])
    setMenuTree(flattenMenuTree(tree))
    setCheckedKeys(menuIds.map(String))
    setMenuModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await platformRoleApi.delete(id)
    message.success('删除成功')
    reload()
  }

  const handleSubmit = async () => {
    const values = await modalForm.validateFields()
    setSubmitting(true)
    try {
      if (editingRole) {
        const payload: RoleUpdateRequest = {
          id: editingRole.id,
          roleCode: values.roleCode,
          roleName: values.roleName,
          featureLevel: values.featureLevel,
          description: values.description,
          status: values.status,
          roleType: 1,
        }
        await platformRoleApi.update(payload)
        message.success('更新成功')
      } else {
        const payload: RoleCreateRequest = {
          roleCode: values.roleCode,
          roleName: values.roleName,
          featureLevel: values.featureLevel,
          description: values.description,
          status: values.status,
          roleType: 1,
        }
        await platformRoleApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } finally {
      setSubmitting(false)
    }
  }

  const handleAssignMenus = async () => {
    if (!assigningRole) return
    setMenuAssigning(true)
    try {
      await platformRoleApi.assignMenus(assigningRole.id, checkedKeys)
      message.success('权限分配成功')
      setMenuModalOpen(false)
    } finally {
      setMenuAssigning(false)
    }
  }

  const columns: ColumnsType<SysRole> = [
    {
      title: '角色编码',
      dataIndex: 'roleCode',
      key: 'roleCode',
      width: 180,
      render: (v: string) => (
        <code style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: '#6366f1' }}>
          {v}
        </code>
      ),
    },
    { title: '角色名称', dataIndex: 'roleName', key: 'roleName', width: 160 },
    {
      title: '功能级别',
      dataIndex: 'featureLevel',
      key: 'featureLevel',
      width: 100,
      render: (v: number) => {
        const item = FEATURE_LEVEL_MAP[v]
        return item
          ? <Tag color={item.color} style={{ borderRadius: 4 }}>{item.label}</Tag>
          : <span style={{ color: '#d1d5db' }}>—</span>
      },
    },
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true, render: (v) => v || '—' },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1
          ? <span className="badge-active">启用</span>
          : <span className="badge-inactive">禁用</span>,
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
          <Button type="link" size="small" icon={<BranchesOutlined />} onClick={() => openAssignMenu(record)}>
            分配权限
          </Button>
          <Popconfirm
            title="确认删除此平台角色?"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="平台角色"
      subtitle="管理平台级角色模板（tenant_id=NULL），可授权给租户使用"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          新增平台角色
        </Button>
      }
    >
      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={(v) => search(v)}>
          <Form.Item name="roleName" style={{ marginBottom: 0 }}>
            <Input placeholder="角色名称" allowClear prefix={<SearchOutlined />} style={{ width: 160 }} />
          </Form.Item>
          <Form.Item name="roleCode" style={{ marginBottom: 0 }}>
            <Input placeholder="角色编码" allowClear style={{ width: 160 }} />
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
        scroll={{ x: 960 }}
        size="middle"
      />

      {/* 新增/编辑弹窗 */}
      <Modal
        title={editingRole ? '编辑平台角色' : '新增平台角色'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={480}
      >
        <Form form={modalForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="roleCode"
            label="角色编码"
            extra="大写字母开头，只能包含大写字母、数字和下划线"
            rules={[
              { required: true, message: '请输入角色编码' },
              { pattern: ROLECODE_RULE, message: '必须以大写字母开头，只能包含大写字母、数字和下划线' },
            ]}
          >
            <Input
              placeholder="如：PLATFORM_ADMIN"
              disabled={!!editingRole}
              onChange={(e) => modalForm.setFieldValue('roleCode', e.target.value.toUpperCase())}
            />
          </Form.Item>
          <Form.Item name="roleName" label="角色名称" rules={[{ required: true, message: '请输入角色名称' }]}>
            <Input placeholder="如：平台管理员" />
          </Form.Item>
          <Form.Item name="featureLevel" label="功能级别">
            <Select options={FEATURE_LEVEL_OPTIONS} placeholder="请选择功能级别（可选）" allowClear />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="角色描述（可选）" />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Select options={STATUS_OPTIONS} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 分配权限弹窗 */}
      <Modal
        title={`分配权限 — ${assigningRole?.roleName}`}
        open={menuModalOpen}
        onOk={handleAssignMenus}
        onCancel={() => setMenuModalOpen(false)}
        confirmLoading={menuAssigning}
        width={420}
      >
        <div style={{ maxHeight: 400, overflowY: 'auto', marginTop: 12 }}>
          <Tree
            checkable
            treeData={menuTree}
            checkedKeys={checkedKeys}
            onCheck={(keys) => setCheckedKeys(keys as string[])}
            defaultExpandAll
          />
        </div>
      </Modal>
    </PageContainer>
  )
}
