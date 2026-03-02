import { useEffect, useState, useCallback } from 'react'
import {
  Table, Button, Modal, Form, Input, Select,
  Space, Popconfirm, message, Tree, Drawer, Tag,
} from 'antd'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined, BranchesOutlined, TeamOutlined,
} from '@ant-design/icons'
import { roleApi, platformRoleApi } from '@/api/role'
import { menuApi } from '@/api/menu'
import { useTablePage } from '@/hooks/useTablePage'
import { useAuthStore } from '@/store/authStore'
import { usePlatformTenantStore } from '@/store/platformTenantStore'
import PlatformTenantBanner from '@/components/PlatformTenantBanner'
import PageContainer from '@/components/PageContainer'
import type { SysRole, SysUser, RoleSearchRequest, RoleCreateRequest, RoleUpdateRequest, SysMenu } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const STATUS_OPTIONS = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

const ROLECODE_RULE = /^[A-Z][A-Z0-9_]*$/

function flattenMenuTree(menus: SysMenu[]): any[] {
  return menus.map((m) => ({
    title: m.menuName,
    key: String(m.id),
    children: m.children?.length ? flattenMenuTree(m.children) : undefined,
  }))
}

export default function RolePage() {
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

  const [userDrawerOpen, setUserDrawerOpen] = useState(false)
  const [drawerRole, setDrawerRole] = useState<SysRole | null>(null)
  const [drawerUsers, setDrawerUsers] = useState<SysUser[]>([])
  const [drawerLoading, setDrawerLoading] = useState(false)

  const isAdmin = useAuthStore((s) => s.isAdmin())
  const { tenantId, tenants } = usePlatformTenantStore()
  const isAllMode = isAdmin && tenantId === null
  const isPlatformOnly = isAdmin && tenantId === 0
  const isReadOnly = isAllMode || isPlatformOnly

  // 动态切换 API：平台级数据用 platformRoleApi，其余用 roleApi
  const fetchFn = useCallback(
    (params: RoleSearchRequest) =>
      isPlatformOnly ? platformRoleApi.search(params) : roleApi.search(params),
    [isPlatformOnly],
  )

  const { loading, data, pagination, search, reload } = useTablePage<SysRole, RoleSearchRequest>(
    fetchFn,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    const params: RoleSearchRequest = {}
    if (isAdmin && tenantId !== null && tenantId !== 0) params.tenantId = tenantId
    search(params)
  }, [tenantId])

  const getTenantLabel = (tid?: number) => {
    if (!tid) return '平台级'
    const t = tenants.find((t) => t.id === tid)
    return t ? (t.name || t.code) : `租户${tid}`
  }

  const handleSearch = (values: any) => {
    const params: RoleSearchRequest = { ...values }
    if (isAdmin && tenantId !== null) params.tenantId = tenantId
    search(params)
  }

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
      description: role.description,
      status: role.status,
    })
    setModalOpen(true)
  }

  const openAssignMenu = async (role: SysRole) => {
    setAssigningRole(role)
    const [tree, menuIds] = await Promise.all([
      menuApi.tree(),
      roleApi.getRoleMenus(role.id),
    ])
    setMenuTree(flattenMenuTree(tree))
    setCheckedKeys(menuIds.map(String))
    setMenuModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await roleApi.delete([id])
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
          description: values.description,
          status: values.status,
          roleType: 2,
        }
        await roleApi.update(payload)
        message.success('更新成功')
      } else {
        const payload: RoleCreateRequest = {
          roleCode: values.roleCode,
          roleName: values.roleName,
          description: values.description,
          status: values.status,
          roleType: 2,
        }
        await roleApi.create(payload)
        message.success('创建成功')
      }
      setModalOpen(false)
      reload()
    } finally {
      setSubmitting(false)
    }
  }

  const openUserDrawer = async (role: SysRole) => {
    setDrawerRole(role)
    setUserDrawerOpen(true)
    setDrawerLoading(true)
    try {
      const users = await roleApi.getRoleUsers(role.id)
      setDrawerUsers(users)
    } finally {
      setDrawerLoading(false)
    }
  }

  const handleAssignMenus = async () => {
    if (!assigningRole) return
    setMenuAssigning(true)
    try {
      await roleApi.assignMenus(assigningRole.id, checkedKeys)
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
      width: 160,
      render: (v: string) => (
        <code style={{ background: '#f3f4f6', padding: '2px 8px', borderRadius: 4, fontSize: 12, color: '#6366f1' }}>
          {v}
        </code>
      ),
    },
    { title: '角色名称', dataIndex: 'roleName', key: 'roleName', width: 150 },
    ...(isReadOnly
      ? [{
          title: '所属租户',
          dataIndex: 'tenantId',
          key: 'tenantId',
          width: 160,
          render: (tid: number) => (
            <span style={{ fontSize: 12, color: '#6b7280' }}>{getTenantLabel(tid)}</span>
          ),
        }]
      : []),
    { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true, render: (v: any) => v || '—' },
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
          <Button type="link" size="small" icon={<EditOutlined />}
            onClick={() => openEdit(record)} disabled={isReadOnly}>
            编辑
          </Button>
          <Button type="link" size="small" icon={<BranchesOutlined />}
            onClick={() => openAssignMenu(record)} disabled={isReadOnly}>
            分配权限
          </Button>
          <Button type="link" size="small" icon={<TeamOutlined />}
            onClick={() => openUserDrawer(record)}>
            查看用户
          </Button>
          <Popconfirm title="确认删除此角色?" onConfirm={() => handleDelete(record.id)}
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
      title="角色管理"
      subtitle="管理系统角色和权限分配"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate} disabled={isReadOnly}>
          新增角色
        </Button>
      }
    >
      <PlatformTenantBanner />

      <div className="search-bar">
        <Form form={searchForm} layout="inline" onFinish={handleSearch}>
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
        scroll={{ x: isReadOnly ? 1000 : 860 }}
        size="middle"
      />

      {/* 新增/编辑弹窗 */}
      <Modal
        title={editingRole ? '编辑角色' : '新增角色'}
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
              placeholder="如：ADMIN / TEACHER_ROLE"
              disabled={!!editingRole}
              onChange={(e) => modalForm.setFieldValue('roleCode', e.target.value.toUpperCase())}
            />
          </Form.Item>
          <Form.Item name="roleName" label="角色名称" rules={[{ required: true, message: '请输入角色名称' }]}>
            <Input placeholder="如：系统管理员" />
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
      {/* 查看用户抽屉 */}
      <Drawer
        title={
          <Space>
            <TeamOutlined />
            <span>授权用户</span>
            {drawerRole && <Tag color="purple" style={{ marginLeft: 4 }}>{drawerRole.roleName}</Tag>}
          </Space>
        }
        open={userDrawerOpen}
        onClose={() => setUserDrawerOpen(false)}
        width={480}
      >
        <Table
          dataSource={drawerUsers}
          rowKey="id"
          loading={drawerLoading}
          pagination={false}
          size="small"
          locale={{ emptyText: '暂无用户授权此角色' }}
          columns={[
            { title: '用户名', dataIndex: 'username', key: 'username', width: 130 },
            { title: '姓名', dataIndex: 'realName', key: 'realName', width: 100 },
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
          ]}
        />
      </Drawer>
    </PageContainer>
  )
}
