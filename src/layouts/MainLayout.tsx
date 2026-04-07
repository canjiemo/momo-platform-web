import React, { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Breadcrumb, Button, Modal, Form, Input, type MenuProps } from 'antd'
import {
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  AppstoreOutlined,
  LockOutlined,

} from '@ant-design/icons'
import * as AntIcons from '@ant-design/icons'
import { useAuthStore } from '@/store/authStore'
import { useDictStore } from '@/store/dictStore'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import { message } from 'antd'
import type { SysMenu } from '@/types'

const { Header, Sider, Content } = Layout

// ─── 动态图标：用后端存的图标名字符串解析为组件 ─────────────────────────────
function getIcon(iconName?: string): React.ReactNode {
  if (!iconName) return <AppstoreOutlined />
  const IconComp = (AntIcons as Record<string, any>)[iconName]
  return IconComp ? React.createElement(IconComp) : <AppstoreOutlined />
}

// ─── 将后端 SysMenu[] 转为 Ant Design MenuItems ───────────────────────────
function convertMenus(menus: SysMenu[]): NonNullable<MenuProps['items']> {
  return menus
    .filter((m) => m.status === 1 && m.menuType !== 3) // 排除隐藏项和按钮
    .map((m) => ({
      key: m.path || `/menu/${m.id}`,
      icon: getIcon(m.icon),
      label: m.menuName,
      children: m.children?.length ? convertMenus(m.children) : undefined,
    }))
}

// ─── 从菜单树中提取 path→name 映射，用于面包屑 ───────────────────────────
function extractLabelMap(menus: SysMenu[], map: Record<string, string> = {}): Record<string, string> {
  for (const m of menus) {
    if (m.path) map[m.path] = m.menuName
    if (m.children) extractLabelMap(m.children, map)
  }
  return map
}

// ─── 面包屑固定映射（平台管理区块不走后端菜单）────────────────────────────
const staticLabelMap: Record<string, string> = {
  '/dashboard': 'AI 数据助手',
  '/platform': '平台管理',
  '/platform/tenant': '租户管理',
  '/platform/user': '平台用户',
  '/platform/log': '操作日志',
  '/platform/ai': 'AI 配置',
  '/platform/ai/provider': 'AI 提供者',
  '/platform/ai/catalog': '数据目录',
}

function buildBreadcrumb(pathname: string, labelMap: Record<string, string>) {
  const segments = pathname.split('/').filter(Boolean)
  const items = [{ title: '首页' }]
  let path = ''
  for (const seg of segments) {
    path += '/' + seg
    if (labelMap[path]) items.push({ title: labelMap[path] })
  }
  return items
}

// ─── 从菜单列表中找到 key 前缀匹配的父级，用于默认展开 ──────────────────
function getOpenKeys(items: MenuProps['items'], pathname: string): string[] {
  const keys: string[] = []
  for (const item of items ?? []) {
    const i = item as any
    if (i.children?.some((c: any) => pathname.startsWith(c.key))) {
      keys.push(i.key)
    }
  }
  return keys
}

// ─── Layout ───────────────────────────────────────────────────────────────
export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [pwdModalOpen, setPwdModalOpen] = useState(false)
  const [pwdForm] = Form.useForm()
  const [pwdSubmitting, setPwdSubmitting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const { userInfo, userMenus, logout, setAuth, setUserMenus } = useAuthStore()
  const { loaded: dictsLoaded, loadAll: loadAllDicts } = useDictStore()

  // 刷新页面时重新拉取用户信息和菜单（userMenus 不持久化，刷新后会丢失）
  useEffect(() => {
    if (userMenus.length === 0) {
      Promise.all([userApi.getProfile(), authApi.getUserMenus()])
        .then(([profile, menus]) => {
          const token = localStorage.getItem('token') || ''
          setAuth(token, { ...userInfo, ...profile } as any)
          setUserMenus(menus)
        })
        .catch(() => {
          // token 失效，退出登录
          logout()
        })
    }
    if (!dictsLoaded) {
      loadAllDicts()
    }
  }, [])

  // 组合菜单：固定仪表盘 + 后端菜单 + 超管平台区块
  const backendItems = convertMenus(userMenus)
  const allMenuItems: NonNullable<MenuProps['items']> = [
    ...backendItems,
  ]

  // 面包屑标签映射 = 静态 + 后端菜单动态提取
  const labelMap = { ...staticLabelMap, ...extractLabelMap(userMenus) }

  const selectedKeys = [location.pathname]
  const openKeys = getOpenKeys(allMenuItems, location.pathname)

  const handleMenuClick = ({ key }: { key: string }) => navigate(key)

  const handleChangePassword = async () => {
    const values = await pwdForm.validateFields()
    setPwdSubmitting(true)
    try {
      await userApi.resetPassword(userInfo!.userId, values.newPassword)
      message.success('密码修改成功，请重新登录')
      setPwdModalOpen(false)
      pwdForm.resetFields()
      logout()
      navigate('/login')
    } finally {
      setPwdSubmitting(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/login')
    message.success('已退出登录')
  }

  const userDropdownItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: userInfo?.realName || userInfo?.username || '用户',
      disabled: true,
      style: { color: '#6b7280', cursor: 'default' },
    },
    { type: 'divider' },
    {
      key: 'changePassword',
      icon: <LockOutlined />,
      label: '修改密码',
      onClick: () => { pwdForm.resetFields(); setPwdModalOpen(true) },
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true,
      onClick: handleLogout,
    },
  ]

  return (
    <Layout className="app-layout" style={{ minHeight: '100vh' }}>
      <Sider
        className="app-sider"
        width={220}
        collapsedWidth={64}
        collapsed={collapsed}
        trigger={null}
        collapsible
      >
        <div className="sider-logo">
          <div className="sider-logo-icon">⚡</div>
          {!collapsed && (
            <div className="sider-logo-text">
              <div className="sider-logo-title">Anan Shop</div>
              <div className="sider-logo-sub">推广平台</div>
            </div>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={selectedKeys}
          defaultOpenKeys={openKeys}
          items={allMenuItems}
          onClick={handleMenuClick}
          inlineIndent={16}
        />
      </Sider>

      <Layout>
        <Header className="app-header" style={{ height: 56, lineHeight: '56px' }}>
          <div className="header-left">
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              style={{ fontSize: 16, color: '#6b7280' }}
            />
            <Breadcrumb
              items={buildBreadcrumb(location.pathname, labelMap)}
              style={{ fontSize: 13 }}
            />
          </div>

          <div className="header-right">
            <Dropdown menu={{ items: userDropdownItems }} placement="bottomRight">
              <div className="header-user">
                <Avatar
                  size={30}
                  style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', fontSize: 13 }}
                >
                  {(userInfo?.realName || userInfo?.username || 'U')[0].toUpperCase()}
                </Avatar>
                <span className="header-user-name">
                  {userInfo?.realName || userInfo?.username}
                </span>
              </div>
            </Dropdown>
          </div>
        </Header>

        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>

      <Modal
        title="修改密码"
        open={pwdModalOpen}
        onOk={handleChangePassword}
        onCancel={() => setPwdModalOpen(false)}
        confirmLoading={pwdSubmitting}
        destroyOnClose
        width={400}
      >
        <Form form={pwdForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="newPassword"
            label="新密码"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 6, message: '密码至少6位' },
            ]}
          >
            <Input.Password placeholder="请输入新密码" />
          </Form.Item>
          <Form.Item
            name="confirmPassword"
            label="确认新密码"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) return Promise.resolve()
                  return Promise.reject(new Error('两次密码输入不一致'))
                },
              }),
            ]}
          >
            <Input.Password placeholder="请再次输入新密码" />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  )
}
