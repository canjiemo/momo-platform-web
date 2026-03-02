import { useEffect, useState } from 'react'
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  InputNumber,
  Space,
  Popconfirm,
  message,
  Tag,
  TreeSelect,
} from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, ReloadOutlined } from '@ant-design/icons'
import { menuApi } from '@/api/menu'
import PageContainer from '@/components/PageContainer'
import type { SysMenu, MenuCreateRequest } from '@/types'
import type { ColumnsType } from 'antd/es/table'

const MENU_TYPE_OPTIONS = [
  { label: '目录', value: 1 },
  { label: '菜单', value: 2 },
  { label: '按钮', value: 3 },
]

const STATUS_OPTIONS = [
  { label: '显示', value: 1 },
  { label: '隐藏', value: 0 },
]

const MENU_TYPE_COLORS: Record<number, string> = {
  1: '#6366f1',
  2: '#3b82f6',
  3: '#22c55e',
}

function stripEmptyChildren(menus: SysMenu[]): SysMenu[] {
  return menus.map((m) => ({
    ...m,
    children: m.children?.length ? stripEmptyChildren(m.children) : undefined,
  }))
}

function buildTreeSelectData(menus: SysMenu[]): any[] {
  return menus.map((m) => ({
    title: m.menuName,
    value: m.id,
    children: m.children?.length ? buildTreeSelectData(m.children) : undefined,
  }))
}

export default function MenuPage() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<SysMenu[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [editingMenu, setEditingMenu] = useState<SysMenu | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const loadData = async () => {
    setLoading(true)
    try {
      const tree = await menuApi.tree()
      setData(stripEmptyChildren(tree))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const openCreate = (parentId?: number) => {
    setEditingMenu(null)
    form.resetFields()
    form.setFieldsValue({ parentId, menuType: 2, status: 1, sortOrder: 0 })
    setModalOpen(true)
  }

  const openEdit = (menu: SysMenu) => {
    setEditingMenu(menu)
    form.setFieldsValue({
      parentId: menu.parentId,
      menuName: menu.menuName,
      menuType: menu.menuType,
      path: menu.path,
      icon: menu.icon,
      permission: menu.permission,
      sortOrder: menu.sortOrder,
      status: menu.status,
    })
    setModalOpen(true)
  }

  const handleDelete = async (id: number) => {
    await menuApi.delete(id)
    message.success('删除成功')
    loadData()
  }

  const handleSubmit = async () => {
    const values = await form.validateFields()
    setSubmitting(true)
    try {
      if (editingMenu) {
        await menuApi.update({ id: editingMenu.id, ...values })
        message.success('更新成功')
      } else {
        await menuApi.create(values as MenuCreateRequest)
        message.success('创建成功')
      }
      setModalOpen(false)
      loadData()
    } finally {
      setSubmitting(false)
    }
  }

  const columns: ColumnsType<SysMenu> = [
    { title: '菜单名称', dataIndex: 'menuName', key: 'menuName', width: 200 },
    {
      title: '类型',
      dataIndex: 'menuType',
      key: 'menuType',
      width: 80,
      render: (t: number) => (
        <Tag color={MENU_TYPE_COLORS[t] || '#999'} style={{ borderRadius: 6, fontSize: 11 }}>
          {MENU_TYPE_OPTIONS.find((o) => o.value === t)?.label || t}
        </Tag>
      ),
    },
    { title: '图标', dataIndex: 'icon', key: 'icon', width: 100, render: (v) => v || '—' },
    { title: '路由路径', dataIndex: 'path', key: 'path', ellipsis: true, render: (v) => v || '—' },
    { title: '权限标识', dataIndex: 'permission', key: 'permission', ellipsis: true, render: (v) => v || '—' },
    { title: '排序', dataIndex: 'sortOrder', key: 'sortOrder', width: 70 },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1 ? <span className="badge-active">显示</span> : <span className="badge-inactive">隐藏</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_, record) => (
        <Space size={4}>
          {record.menuType !== 3 && (
            <Button type="link" size="small" icon={<PlusOutlined />} onClick={() => openCreate(record.id)}>
              子菜单
            </Button>
          )}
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
      title="菜单管理"
      subtitle="配置系统菜单和权限标识"
      extra={
        <Space>
          <Button icon={<ReloadOutlined />} onClick={loadData}>刷新</Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate()}>新增菜单</Button>
        </Space>
      }
    >
      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={false}
        expandable={{ defaultExpandAllRows: true }}
        scroll={{ x: 900 }}
        style={{ padding: '4px' }}
      />

      <Modal
        title={editingMenu ? '编辑菜单' : '新增菜单'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={540}
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="parentId" label="上级菜单">
            <TreeSelect
              placeholder="不选则为顶级菜单"
              allowClear
              treeData={buildTreeSelectData(data)}
              treeDefaultExpandAll
            />
          </Form.Item>
          <Space.Compact style={{ width: '100%' }}>
            <Form.Item name="menuName" label="菜单名称" rules={[{ required: true }]} style={{ flex: 1 }}>
              <Input placeholder="菜单名称" />
            </Form.Item>
          </Space.Compact>
          <Form.Item name="menuType" label="菜单类型" rules={[{ required: true }]}>
            <Select options={MENU_TYPE_OPTIONS} />
          </Form.Item>
          <Form.Item name="path" label="路由路径">
            <Input placeholder="如：/system/user" />
          </Form.Item>
          <Form.Item name="icon" label="图标">
            <Input placeholder="图标名称（Ant Design Icons）" />
          </Form.Item>
          <Form.Item name="permission" label="权限标识">
            <Input placeholder="如：user:view" />
          </Form.Item>
          <Space>
            <Form.Item name="sortOrder" label="排序">
              <InputNumber min={0} style={{ width: 100 }} />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select options={STATUS_OPTIONS} style={{ width: 100 }} />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </PageContainer>
  )
}
