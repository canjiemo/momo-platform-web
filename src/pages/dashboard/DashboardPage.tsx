import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/store/authStore'
import {
  UserOutlined, TeamOutlined, ApartmentOutlined, ClusterOutlined,
  FileTextOutlined, ClockCircleOutlined, SafetyOutlined, MenuOutlined,
  ArrowRightOutlined, ThunderboltOutlined, GlobalOutlined,
} from '@ant-design/icons'

// ─── 类型 ──────────────────────────────────────────────────────────────────────

interface Module {
  key: string
  title: string
  desc: string
  path: string
  icon: React.ReactNode
  accent: string
  iconBg: string
  span?: number  // grid column span (1 or 2)
}

// ─── 功能模块配置 ──────────────────────────────────────────────────────────────

const MODULES: Module[] = [
  {
    key: 'user',
    title: '用户管理',
    desc: '统一管理用户账号、初始化密码、批量分配角色，支持多租户隔离。',
    path: '/system/user',
    icon: <UserOutlined />,
    accent: '#6366f1',
    iconBg: 'linear-gradient(135deg, #6366f1, #818cf8)',
  },
  {
    key: 'role',
    title: '角色权限',
    desc: '精细化 RBAC 权限控制，角色与菜单动态绑定，灵活授权。',
    path: '/system/role',
    icon: <SafetyOutlined />,
    accent: '#3b82f6',
    iconBg: 'linear-gradient(135deg, #3b82f6, #60a5fa)',
  },
  {
    key: 'org',
    title: '组织架构',
    desc: '可视化管理学校部门与层级结构，支持负责人绑定与编码规范。',
    path: '/system/organization',
    icon: <ApartmentOutlined />,
    accent: '#10b981',
    iconBg: 'linear-gradient(135deg, #10b981, #34d399)',
  },
  {
    key: 'tenant',
    title: '租户管理',
    desc: '多学校租户生命周期管理，独立授权平台角色，按需开通功能。',
    path: '/platform/tenant',
    icon: <ClusterOutlined />,
    accent: '#f59e0b',
    iconBg: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
    span: 2,
  },
  {
    key: 'job',
    title: '定时任务',
    desc: '基于 Cron 表达式的动态调度引擎，支持手动触发与执行日志追踪。',
    path: '/platform/job',
    icon: <ClockCircleOutlined />,
    accent: '#8b5cf6',
    iconBg: 'linear-gradient(135deg, #8b5cf6, #a78bfa)',
  },
  {
    key: 'menu',
    title: '菜单配置',
    desc: '统一维护平台菜单树，动态路由与按钮级权限点精准管控。',
    path: '/platform/menu',
    icon: <MenuOutlined />,
    accent: '#ec4899',
    iconBg: 'linear-gradient(135deg, #ec4899, #f472b6)',
  },
  {
    key: 'log',
    title: '操作审计',
    desc: '完整记录所有关键操作，IP 溯源、耗时统计、异常告警一目了然。',
    path: '/log/operation',
    icon: <FileTextOutlined />,
    accent: '#14b8a6',
    iconBg: 'linear-gradient(135deg, #14b8a6, #2dd4bf)',
    span: 2,
  },
]

// ─── 问候语 ────────────────────────────────────────────────────────────────────

function greeting() {
  const h = new Date().getHours()
  if (h < 6)  return { text: '夜深了',    emoji: '🌙' }
  if (h < 12) return { text: '早上好',    emoji: '☀️' }
  if (h < 14) return { text: '中午好',    emoji: '🌤️' }
  if (h < 18) return { text: '下午好',    emoji: '🌈' }
  return              { text: '晚上好',    emoji: '🌆' }
}

// ─── 主组件 ────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { userInfo } = useAuthStore()
  const navigate = useNavigate()
  const { text: greetText, emoji } = greeting()

  const dateStr = new Date().toLocaleDateString('zh-CN', {
    year: 'numeric', month: 'long', day: 'numeric', weekday: 'long',
  })

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>

      {/* ── Hero Banner ──────────────────────────────────────────────────────── */}
      <div style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 16,
        marginBottom: 24,
        background: '#0d1117',
        padding: '48px 48px 44px',
        boxShadow: '0 4px 24px rgba(0,0,0,0.18)',
      }}>
        {/* 背景装饰 */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: `
            radial-gradient(ellipse 80% 60% at 90% 10%, rgba(99,102,241,0.25) 0%, transparent 60%),
            radial-gradient(ellipse 50% 40% at 10% 90%, rgba(139,92,246,0.15) 0%, transparent 55%),
            radial-gradient(ellipse 30% 30% at 60% 60%, rgba(59,130,246,0.08) 0%, transparent 50%)
          `,
        }} />
        {/* 网格纹理 */}
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', opacity: 0.06,
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)
          `,
          backgroundSize: '40px 40px',
        }} />

        <div style={{ position: 'relative', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* 左侧主内容 */}
          <div>
            {/* 平台标识 */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)',
              borderRadius: 20, padding: '4px 12px', marginBottom: 20,
            }}>
              <ThunderboltOutlined style={{ color: '#818cf8', fontSize: 12 }} />
              <span style={{ fontSize: 12, color: '#818cf8', fontWeight: 600, letterSpacing: '0.05em' }}>
                SEER FITNESS EDU · PLATFORM
              </span>
            </div>

            {/* 标题 */}
            <h1 style={{
              margin: '0 0 8px',
              fontSize: 38,
              fontWeight: 800,
              letterSpacing: '-0.04em',
              color: '#ffffff',
              lineHeight: 1.15,
            }}>
              先知智慧体育
              <span style={{
                display: 'block',
                background: 'linear-gradient(90deg, #818cf8, #a5b4fc, #c4b5fd)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}>
                校园管理系统
              </span>
            </h1>

            <p style={{ margin: '0 0 28px', color: '#64748b', fontSize: 15, lineHeight: 1.6 }}>
              一体化校园健身教育管理平台 · 多租户 · RBAC 权限 · 智能调度
            </p>

            {/* 问候 */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{
                width: 40, height: 40, borderRadius: '50%',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 18, flexShrink: 0,
              }}>
                {emoji}
              </div>
              <div>
                <div style={{ color: '#e2e8f0', fontSize: 15, fontWeight: 600 }}>
                  {greetText}，{userInfo?.realName || userInfo?.username}
                </div>
                <div style={{ color: '#475569', fontSize: 13, marginTop: 1 }}>
                  {userInfo?.tenantId ? `租户用户 · ${userInfo.tenantCode}` : '平台超级管理员'}
                </div>
              </div>
            </div>
          </div>

          {/* 右侧信息卡 */}
          <div style={{
            background: 'rgba(255,255,255,0.04)',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: 12,
            padding: '20px 24px',
            minWidth: 200,
            flexShrink: 0,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
              <GlobalOutlined style={{ color: '#475569', fontSize: 12 }} />
              <span style={{ color: '#475569', fontSize: 11, letterSpacing: '0.08em', fontWeight: 600 }}>
                SYSTEM STATUS
              </span>
            </div>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16,
            }}>
              <div style={{
                width: 7, height: 7, borderRadius: '50%', background: '#10b981',
                boxShadow: '0 0 6px #10b981',
                animation: 'pulse 2s ease-in-out infinite',
              }} />
              <span style={{ color: '#10b981', fontSize: 13, fontWeight: 600 }}>All Systems Operational</span>
            </div>
            <div style={{ color: '#334155', fontSize: 12, lineHeight: 1.8 }}>
              <div style={{ color: '#64748b', marginBottom: 2 }}>{dateStr}</div>
              <div style={{ color: '#1e293b', fontSize: 11, marginTop: 8, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ color: '#6366f1' }}>v1.0.0</span>
                <span style={{ color: '#334155', margin: '0 6px' }}>·</span>
                <span style={{ color: '#475569' }}>Spring Boot 3.5.6</span>
              </div>
            </div>
          </div>
        </div>

        {/* 底部渐隐 */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.4), transparent)',
        }} />
      </div>

      {/* ── 功能模块 Bento Grid ───────────────────────────────────────────────── */}
      <div style={{ marginBottom: 8 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 16 }}>
          <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
            平台功能模块
          </h2>
          <span style={{ fontSize: 13, color: '#9ca3af' }}>Platform Capabilities</span>
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 14,
        }}>
          {MODULES.map((mod) => (
            <ModuleCard key={mod.key} mod={mod} onClick={() => navigate(mod.path)} />
          ))}
        </div>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .module-card {
          transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
        }
        .module-card:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 28px rgba(0,0,0,0.1) !important;
        }
        .module-card:hover .module-arrow {
          opacity: 1 !important;
          transform: translateX(0) !important;
        }
        .module-card:hover .module-icon-wrap {
          transform: scale(1.08);
        }
        .module-icon-wrap {
          transition: transform 0.2s ease;
        }
      `}</style>
    </div>
  )
}

// ─── 功能模块卡片 ──────────────────────────────────────────────────────────────

function ModuleCard({ mod, onClick }: { mod: Module; onClick: () => void }) {
  return (
    <div
      className="module-card"
      onClick={onClick}
      style={{
        gridColumn: mod.span === 2 ? 'span 2' : 'span 1',
        background: '#ffffff',
        border: '1px solid #e5e7eb',
        borderRadius: 12,
        padding: '22px 22px 20px',
        cursor: 'pointer',
        boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* 顶部彩色条 */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: mod.iconBg,
        opacity: 0.7,
      }} />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {/* 图标 */}
        <div
          className="module-icon-wrap"
          style={{
            width: 44, height: 44, borderRadius: 10,
            background: mod.iconBg,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 20,
            boxShadow: `0 4px 12px ${mod.accent}33`,
            marginBottom: 14,
          }}
        >
          {mod.icon}
        </div>

        {/* 箭头 */}
        <div
          className="module-arrow"
          style={{
            color: mod.accent, fontSize: 13,
            opacity: 0, transform: 'translateX(-4px)',
            transition: 'all 0.2s ease',
          }}
        >
          <ArrowRightOutlined />
        </div>
      </div>

      <div style={{ fontWeight: 700, fontSize: 15, color: '#111827', marginBottom: 6, letterSpacing: '-0.01em' }}>
        {mod.title}
      </div>
      <div style={{ fontSize: 13, color: '#6b7280', lineHeight: 1.6 }}>
        {mod.desc}
      </div>

      {/* 背景装饰圆 */}
      <div style={{
        position: 'absolute', right: -20, bottom: -20,
        width: 80, height: 80, borderRadius: '50%',
        background: mod.accent,
        opacity: 0.04,
      }} />
    </div>
  )
}
