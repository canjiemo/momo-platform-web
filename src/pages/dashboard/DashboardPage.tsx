import { useNavigate } from 'react-router-dom'
import { Card, Avatar, Typography, Row, Col, Button, Tag, Space } from 'antd'
import {
  UserOutlined, TeamOutlined, ApartmentOutlined, FolderOpenOutlined,
  AppstoreOutlined, FileTextOutlined, RightOutlined, LockOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { useAuthStore } from '@/store/authStore'

const { Title, Text } = Typography

interface ShortcutItem {
  key: string
  path: string
  label: string
  desc: string
  icon: React.ReactNode
  color: string
}

const SHORTCUTS: ShortcutItem[] = [
  { key: 'user', path: '/system/user', label: '用户管理', desc: '账号、状态、所属组织',
    icon: <UserOutlined />, color: '#6366f1' },
  { key: 'role', path: '/system/role', label: '角色管理', desc: '租户内角色与权限',
    icon: <TeamOutlined />, color: '#3b82f6' },
  { key: 'org', path: '/system/organization', label: '组织架构', desc: '树形部门管理',
    icon: <ApartmentOutlined />, color: '#10b981' },
  { key: 'file', path: '/system/file', label: '文件管理', desc: '上传、预览、删除',
    icon: <FolderOpenOutlined />, color: '#f59e0b' },
  { key: 'dict', path: '/dict/type', label: '数据字典', desc: '字典类型与数据',
    icon: <AppstoreOutlined />, color: '#8b5cf6' },
  { key: 'log', path: '/log/operation', label: '操作日志', desc: '系统操作审计',
    icon: <FileTextOutlined />, color: '#ec4899' },
]

export default function DashboardPage() {
  const navigate = useNavigate()
  const { userInfo, isAdmin } = useAuthStore()
  const greeting = (() => {
    const h = dayjs().hour()
    if (h < 6)  return '夜深了'
    if (h < 12) return '早上好'
    if (h < 14) return '中午好'
    if (h < 18) return '下午好'
    return '晚上好'
  })()
  const name = userInfo?.realName || userInfo?.username || '用户'

  return (
    <div style={{ padding: '24px 28px' }}>
      <Card
        styles={{ body: { padding: 28 } }}
        style={{
          marginBottom: 20,
          background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
          border: 'none',
        }}
      >
        <Space size={20} align="center">
          <Avatar size={64} style={{ background: 'rgba(255,255,255,0.2)', fontSize: 28, color: '#fff' }}>
            {name[0]?.toUpperCase()}
          </Avatar>
          <div>
            <Title level={3} style={{ margin: 0, color: '#fff' }}>
              {greeting}，{name}
            </Title>
            <Space size={8} style={{ marginTop: 6 }}>
              {isAdmin() && <Tag color="gold" icon={<LockOutlined />}>平台管理员</Tag>}
              {userInfo?.tenantId && <Tag color="blue">租户 #{userInfo.tenantId}</Tag>}
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13 }}>
                {dayjs().format('YYYY-MM-DD dddd')}
              </Text>
            </Space>
          </div>
        </Space>
      </Card>

      <Title level={5} style={{ marginBottom: 14, color: '#374151' }}>常用入口</Title>
      <Row gutter={[16, 16]}>
        {SHORTCUTS.map((s) => (
          <Col key={s.key} xs={24} sm={12} md={8} lg={8} xl={6}>
            <Card
              hoverable
              styles={{ body: { padding: 18 } }}
              onClick={() => navigate(s.path)}
              style={{ borderRadius: 8 }}
            >
              <Space size={14} align="center" style={{ width: '100%' }}>
                <div
                  style={{
                    width: 44, height: 44, borderRadius: 10,
                    background: `${s.color}15`, color: s.color,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 22, flexShrink: 0,
                  }}
                >
                  {s.icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: '#111827' }}>{s.label}</div>
                  <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{s.desc}</div>
                </div>
                <Button type="text" size="small" icon={<RightOutlined />} />
              </Space>
            </Card>
          </Col>
        ))}
      </Row>
    </div>
  )
}
