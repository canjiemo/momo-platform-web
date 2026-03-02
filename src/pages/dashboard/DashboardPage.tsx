import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import { TeamOutlined, UserOutlined, ApartmentOutlined, ClusterOutlined } from '@ant-design/icons'

interface StatCard {
  label: string
  value: string
  icon: React.ReactNode
  iconBg: string
  iconColor: string
}

const stats: StatCard[] = [
  {
    label: 'Total Users',
    value: '—',
    icon: <UserOutlined />,
    iconBg: '#ede9fe',
    iconColor: '#6366f1',
  },
  {
    label: 'Roles',
    value: '—',
    icon: <TeamOutlined />,
    iconBg: '#dbeafe',
    iconColor: '#3b82f6',
  },
  {
    label: 'Organizations',
    value: '—',
    icon: <ApartmentOutlined />,
    iconBg: '#dcfce7',
    iconColor: '#22c55e',
  },
  {
    label: 'Tenants',
    value: '—',
    icon: <ClusterOutlined />,
    iconBg: '#fef3c7',
    iconColor: '#f59e0b',
  },
]

export default function DashboardPage() {
  const { userInfo } = useAuthStore()
  const navigate = useNavigate()

  const greeting = () => {
    const h = new Date().getHours()
    if (h < 12) return '早上好'
    if (h < 18) return '下午好'
    return '晚上好'
  }

  return (
    <div>
      {/* Header */}
      <div
        style={{
          marginBottom: 28,
          padding: '24px 28px',
          background: 'white',
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div>
          <h1
            style={{
              margin: 0,
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#111827',
            }}
          >
            {greeting()}，{userInfo?.realName || userInfo?.username} 👋
          </h1>
          <p style={{ margin: '4px 0 0', color: '#6b7280', fontSize: 14 }}>
            欢迎使用先知智慧体育校园管理系统
          </p>
        </div>
        <div
          style={{
            fontSize: 13,
            color: '#9ca3af',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long',
          })}
        </div>
      </div>

      {/* Stats */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: 16,
          marginBottom: 24,
        }}
      >
        {stats.map((s) => (
          <div key={s.label} className="stat-card">
            <div>
              <div className="stat-label">{s.label}</div>
              <div className="stat-value">{s.value}</div>
            </div>
            <div
              className="stat-icon"
              style={{ background: s.iconBg, color: s.iconColor, fontSize: 20 }}
            >
              {s.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div
        style={{
          background: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: 12,
          padding: '20px 24px',
          boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
        }}
      >
        <h3
          style={{
            margin: '0 0 16px',
            fontSize: 15,
            fontWeight: 600,
            color: '#111827',
            letterSpacing: '-0.01em',
          }}
        >
          快速导航
        </h3>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          {[
            { label: '用户管理', path: '/system/user', color: '#6366f1' },
            { label: '角色管理', path: '/system/role', color: '#3b82f6' },
            { label: '菜单管理', path: '/system/menu', color: '#22c55e' },
            { label: '组织管理', path: '/system/organization', color: '#f59e0b' },
            { label: '操作日志', path: '/log/operation', color: '#ef4444' },
          ].map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                padding: '8px 18px',
                borderRadius: 8,
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                fontSize: 13,
                fontWeight: 500,
                color: item.color,
                cursor: 'pointer',
                transition: 'all 0.15s',
              }}
              onMouseEnter={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = '#f3f4f6'
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = item.color
              }}
              onMouseLeave={(e) => {
                ;(e.currentTarget as HTMLButtonElement).style.background = '#f9fafb'
                ;(e.currentTarget as HTMLButtonElement).style.borderColor = '#e5e7eb'
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
