import { useState, useEffect } from 'react'
import { Form, InputNumber, Button, message, Spin, Alert } from 'antd'
import {
  PercentageOutlined, ClockCircleOutlined, InfoCircleOutlined,
} from '@ant-design/icons'
import PageContainer from '@/components/PageContainer'
import { commissionConfigApi } from '@/api/commissionConfig'
import type { CommissionConfigDTO } from '@/types'

// ─── 卡片容器 ────────────────────────────────────────────────────────────────

function ConfigCard({
  icon,
  iconBg,
  iconColor,
  title,
  subtitle,
  children,
  onSave,
  saving,
}: {
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  title: string
  subtitle: string
  children: React.ReactNode
  onSave: () => void
  saving: boolean
}) {
  return (
    <div style={{
      background: '#fff',
      borderRadius: 16,
      padding: '32px 36px',
      boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
      display: 'flex',
      flexDirection: 'column',
      height: '100%',
    }}>
      {/* 标题 */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <div style={{
          width: 48, height: 48, borderRadius: 12,
          background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 22, color: iconColor }}>{icon}</span>
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 18 }}>{title}</div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 2 }}>{subtitle}</div>
        </div>
      </div>

      {/* 表单内容 */}
      <div style={{ flex: 1 }}>{children}</div>

      {/* 保存按钮 */}
      <div style={{ textAlign: 'center', marginTop: 32 }}>
        <Button
          type="primary"
          size="large"
          style={{ width: 160, height: 44, fontSize: 15, borderRadius: 8 }}
          loading={saving}
          onClick={onSave}
        >
          保存修改
        </Button>
      </div>
    </div>
  )
}

// ─── 主页面 ──────────────────────────────────────────────────────────────────

export default function CommissionConfigPage() {
  const [loading, setLoading] = useState(true)
  const [savingRate, setSavingRate] = useState(false)
  const [savingReferral, setSavingReferral] = useState(false)
  const [config, setConfig] = useState<CommissionConfigDTO | null>(null)

  const [rateForm] = Form.useForm()
  const [referralForm] = Form.useForm()

  const loadConfig = async () => {
    setLoading(true)
    try {
      const data = await commissionConfigApi.getConfig()
      setConfig(data)
      rateForm.setFieldsValue({
        promoterRate: Number(data.promoterRate),
        closerRate: Number(data.closerRate),
      })
      referralForm.setFieldsValue({
        referralExpireDays: data.referralExpireDays,
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadConfig() }, [])

  const handleSaveRate = async () => {
    const values = await rateForm.validateFields()
    setSavingRate(true)
    try {
      await commissionConfigApi.saveRate({
        promoterRate: values.promoterRate,
        closerRate: values.closerRate,
      })
      message.success('分佣比例已保存')
    } finally {
      setSavingRate(false)
    }
  }

  const handleSaveReferral = async () => {
    const values = await referralForm.validateFields()
    setSavingReferral(true)
    try {
      await commissionConfigApi.saveReferral({
        referralExpireDays: values.referralExpireDays,
      })
      message.success('推广规则已保存')
    } finally {
      setSavingReferral(false)
    }
  }

  return (
    <PageContainer
      title="分佣规则与逻辑"
      subtitle="定义业务利润分配的全局参数。这些规则决定了收入如何在推广人员和成交人员之间进行独立分配。"
    >
      <Spin spinning={loading}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>

          {/* 左：系统默认分佣比例 */}
          <ConfigCard
            icon={<PercentageOutlined />}
            iconBg="#eff6ff"
            iconColor="#3b82f6"
            title="系统默认分佣比例"
            subtitle="销售交易的基础百分比分配（各项独立计算）"
            onSave={handleSaveRate}
            saving={savingRate}
          >
            <Form form={rateForm} layout="vertical">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <Form.Item
                  name="promoterRate"
                  label={<span style={{ fontWeight: 500 }}>推广业务员比例（%）</span>}
                  rules={[
                    { required: true, message: '请输入推广比例' },
                    { type: 'number', min: 0, max: 100, message: '范围 0 ~ 100' },
                  ]}
                >
                  <InputNumber
                    style={{ width: '100%', height: 48, lineHeight: '48px' }}
                    min={0}
                    max={100}
                    precision={2}
                    addonAfter={<PercentageOutlined style={{ color: '#9ca3af' }} />}
                  />
                </Form.Item>
                <Form.Item
                  name="closerRate"
                  label={<span style={{ fontWeight: 500 }}>成交业务员比例（%）</span>}
                  rules={[
                    { required: true, message: '请输入成交比例' },
                    { type: 'number', min: 0, max: 100, message: '范围 0 ~ 100' },
                  ]}
                >
                  <InputNumber
                    style={{ width: '100%', height: 48, lineHeight: '48px' }}
                    min={0}
                    max={100}
                    precision={2}
                    addonAfter={<span style={{ color: '#9ca3af' }}>%</span>}
                  />
                </Form.Item>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginTop: -8 }}>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>根据成交金额（¥）独立计算。</div>
                <div style={{ fontSize: 12, color: '#9ca3af' }}>在付款确认成功后发放。</div>
              </div>
            </Form>

            {/* 计算逻辑说明 */}
            <div style={{
              marginTop: 28,
              background: '#eff6ff',
              borderRadius: 10,
              padding: '16px 20px',
              border: '1px solid #dbeafe',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <InfoCircleOutlined style={{ color: '#3b82f6', fontSize: 16 }} />
                <span style={{ fontWeight: 600, color: '#1e40af', fontSize: 14 }}>分佣计算逻辑说明</span>
              </div>
              <div style={{ fontSize: 13, color: '#374151', lineHeight: 1.7 }}>
                总分佣金额计算公式为：
                <strong>商品价格 × （推广比例 + 成交比例）</strong>。
                推广与成交比例为相互独立参数，无需总和为100%。
                例如：价格 ¥100，推广 5%，成交 10%，则推广人获 ¥5，成交人获 ¥10。
              </div>
            </div>
          </ConfigCard>

          {/* 右：推广规则 */}
          <ConfigCard
            icon={<ClockCircleOutlined />}
            iconBg="#fff7ed"
            iconColor="#f59e0b"
            title="推广规则"
            subtitle="生命周期与有效性参数"
            onSave={handleSaveReferral}
            saving={savingReferral}
          >
            <Form form={referralForm} layout="vertical">
              <Form.Item
                name="referralExpireDays"
                label={<span style={{ fontWeight: 500 }}>推广有效期（天）</span>}
                rules={[
                  { required: true, message: '请输入推广有效期' },
                  { type: 'number', min: 1, max: 3650, message: '范围 1 ~ 3650 天' },
                ]}
              >
                <InputNumber
                  style={{ width: '100%', height: 48 }}
                  min={1}
                  max={3650}
                  precision={0}
                  addonAfter={<span style={{ color: '#9ca3af' }}>天</span>}
                />
              </Form.Item>
            </Form>

            <Alert
              style={{ marginTop: 8, borderRadius: 10 }}
              type="info"
              showIcon
              message={null}
              description={
                <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                  在此有效期内，推广人根据成交人的业绩获得其设定的分佣比例。
                  <br />
                  <span style={{ color: '#ef4444', fontWeight: 600 }}>过期后：</span>
                  推广人获得的分佣将变为 0，成交人将获得全额分佣（如适用）。
                </div>
              }
            />
          </ConfigCard>

        </div>
      </Spin>
    </PageContainer>
  )
}
