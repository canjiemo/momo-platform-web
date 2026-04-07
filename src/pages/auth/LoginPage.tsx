import { useEffect, useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Button, Checkbox, Spin, message } from 'antd'
import { UserOutlined, LockOutlined, SafetyOutlined, BankOutlined } from '@ant-design/icons'
import { authApi } from '@/api/auth'
import { userApi } from '@/api/user'
import { useAuthStore } from '@/store/authStore'
import { useDictStore } from '@/store/dictStore'
import type { CaptchaResponse } from '@/types'
import { getFirstMenuPath } from '@/utils/menuHelper'

interface LoginFormValues {
  username: string
  password: string
  captcha: string
  tenantCode?: string
  rememberMe?: boolean
}

export default function LoginPage() {
  const [form] = Form.useForm<LoginFormValues>()
  const [captcha, setCaptcha] = useState<CaptchaResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [showTenant, setShowTenant] = useState(false)
  const navigate = useNavigate()
  const { setAuth, setUserMenus, isLoggedIn, userMenus } = useAuthStore()
  const loadAllDicts = useDictStore((s) => s.loadAll)

  // Redirect if already logged in
  useEffect(() => {
    if (isLoggedIn()) {
      const firstPath = getFirstMenuPath(userMenus)
      navigate(firstPath ?? '/dashboard', { replace: true })
    }
  }, [])

  const fetchCaptcha = useCallback(async () => {
    try {
      const data = await authApi.getCaptcha()
      setCaptcha(data)
    } catch {
      // silent
    }
  }, [])

  useEffect(() => {
    fetchCaptcha()
  }, [fetchCaptcha])

  const onFinish = async (values: LoginFormValues) => {
    if (!captcha) {
      message.error('请先获取验证码')
      return
    }
    setLoading(true)
    try {
      const res = await authApi.login({
        username: values.username,
        password: values.password,
        captchaId: captcha.captchaId,
        captcha: values.captcha,
        tenantCode: values.tenantCode || undefined,
      })
      // 先存 token，让后续请求能携带认证头
      localStorage.setItem('token', res.token)
      const [profile, userMenus] = await Promise.all([
        userApi.getProfile(),
        authApi.getUserMenus(),
      ])
      setAuth(res.token, { ...res, ...profile })
      setUserMenus(userMenus)
      await loadAllDicts()
      message.success(`欢迎回来，${profile.realName || profile.username || values.username}`)
      const firstPath = getFirstMenuPath(userMenus)
      navigate(firstPath ?? '/dashboard', { replace: true })
    } catch {
      fetchCaptcha()
      form.setFieldValue('captcha', '')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-root">
      {/* Background */}
      <div className="login-bg-mesh" />
      <div className="login-grid" />

      {/* Floating orbs */}
      <div
        style={{
          position: 'absolute',
          width: 300,
          height: 300,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)',
          top: '10%',
          left: '15%',
          animation: 'mesh-drift 10s ease-in-out infinite alternate-reverse',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 200,
          height: 200,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(139,92,246,0.12) 0%, transparent 70%)',
          bottom: '15%',
          right: '20%',
          animation: 'mesh-drift 14s ease-in-out infinite alternate',
          pointerEvents: 'none',
        }}
      />

      {/* Login Card */}
      <div className="login-card">
        {/* Brand */}
        <div className="login-brand">
          <div className="login-brand-icon">⚡</div>
          <div className="login-brand-text">
            <div className="login-brand-title">Anan Shop</div>
            <div className="login-brand-sub">推广平台</div>
          </div>
        </div>

        <h1 className="login-heading">欢迎回来</h1>
        <p className="login-subheading">登录您的账号以继续访问系统</p>

        <Form form={form} onFinish={onFinish} layout="vertical" requiredMark={false}>
          <Form.Item name="username" label="账号" rules={[{ required: true, message: '请输入账号' }]}>
            <Input
              prefix={<UserOutlined />}
              placeholder="请输入用户名"
              autoComplete="username"
              size="large"
            />
          </Form.Item>

          <Form.Item name="password" label="密码" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
              autoComplete="current-password"
              size="large"
            />
          </Form.Item>

          {/* Tenant code toggle */}
          <div style={{ marginBottom: 12 }}>
            <span
              style={{ fontSize: 12, color: 'rgba(255,255,255,0.45)', cursor: 'pointer' }}
              onClick={() => setShowTenant(!showTenant)}
            >
              <BankOutlined style={{ marginRight: 5 }} />
              {showTenant ? '隐藏租户编码' : '我是租户用户（填写租户编码）'}
            </span>
          </div>

          {showTenant && (
            <Form.Item name="tenantCode" label="租户编码">
              <Input
                prefix={<BankOutlined />}
                placeholder="请输入租户编码（如 SCHOOL_A）"
                size="large"
              />
            </Form.Item>
          )}

          {/* Captcha */}
          <Form.Item label="验证码" required>
            <div className="login-captcha-row">
              <Form.Item
                name="captcha"
                noStyle
                rules={[{ required: true, message: '请输入验证码' }]}
              >
                <Input
                  prefix={<SafetyOutlined />}
                  placeholder="请输入验证码"
                  size="large"
                  style={{ flex: 1 }}
                />
              </Form.Item>

              <div
                className="captcha-img"
                onClick={fetchCaptcha}
                title="点击刷新验证码"
                style={{ width: 112, height: 40, flexShrink: 0 }}
              >
                {captcha?.captchaImage ? (
                  <img
                    src={captcha.captchaImage}
                    alt="验证码"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <Spin size="small" />
                )}
              </div>
            </div>
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              size="large"
              loading={loading}
              style={{ marginTop: 8 }}
            >
              {loading ? '登录中...' : '登 录'}
            </Button>
          </Form.Item>
        </Form>

        <div
          style={{
            marginTop: 24,
            textAlign: 'center',
            fontSize: 12,
            color: 'rgba(255,255,255,0.25)',
          }}
        >
          © 2026 Anan Shop · 推广平台
        </div>
      </div>
    </div>
  )
}
