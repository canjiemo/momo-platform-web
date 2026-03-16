import { useState, useEffect } from 'react'
import {
  Button, Drawer, Form, Input, Select, Popconfirm, Tag, message, Spin, Tooltip,
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, ThunderboltOutlined,
  CheckCircleFilled, ApiOutlined,
} from '@ant-design/icons'
import { aiApi } from '@/api/ai'
import type { AiProviderConfig } from '@/types'

const PROVIDER_OPTIONS = [
  { label: 'Ollama（本地）', value: 'ollama' },
  { label: '阿里百炼 DashScope', value: 'aliyun' },
]

const PROVIDER_DEFAULTS: Record<string, Partial<AiProviderConfig>> = {
  ollama:  { baseUrl: 'http://localhost:11434', chatModel: 'mistral', embedModel: 'nomic-embed-text' },
  aliyun:  { baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1', chatModel: 'qwen-plus', embedModel: 'text-embedding-v3' },
}

export default function AiProviderPage() {
  const [configs, setConfigs] = useState<AiProviderConfig[]>([])
  const [loading, setLoading] = useState(true)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editing, setEditing] = useState<AiProviderConfig | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [form] = Form.useForm()
  const [provider, setProvider] = useState<string>('ollama')

  const loadList = async () => {
    try {
      const list = await aiApi.listProviders()
      setConfigs(list)
    } catch {
      message.error('加载配置列表失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadList() }, [])

  const openCreate = () => {
    setEditing(null)
    setProvider('ollama')
    form.setFieldsValue({ provider: 'ollama', ...PROVIDER_DEFAULTS.ollama })
    setDrawerOpen(true)
  }

  const openEdit = (cfg: AiProviderConfig) => {
    setEditing(cfg)
    setProvider(cfg.provider)
    form.setFieldsValue(cfg)
    setDrawerOpen(true)
  }

  const closeDrawer = () => {
    setDrawerOpen(false)
    setEditing(null)
    form.resetFields()
  }

  const handleProviderChange = (val: string) => {
    setProvider(val)
    const defaults = PROVIDER_DEFAULTS[val] || {}
    form.setFieldsValue(defaults)
  }

  const handleSubmit = async () => {
    let values: AiProviderConfig
    try {
      values = await form.validateFields()
    } catch {
      return
    }
    setSubmitting(true)
    try {
      if (editing) {
        await aiApi.updateProvider({ ...values, id: editing.id })
        message.success('更新成功')
      } else {
        await aiApi.createProvider(values)
        message.success('创建成功')
      }
      closeDrawer()
      loadList()
    } catch {
      /* handled by request interceptor */
    } finally {
      setSubmitting(false)
    }
  }

  const handleActivate = async (cfg: AiProviderConfig) => {
    try {
      await aiApi.activateProvider(cfg.id!)
      message.success(`已激活「${cfg.configName}」`)
      loadList()
    } catch { /* handled */ }
  }

  const handleDelete = async (cfg: AiProviderConfig) => {
    try {
      await aiApi.deleteProvider(cfg.id!)
      message.success('已删除')
      loadList()
    } catch { /* handled */ }
  }

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', marginTop: 80 }}><Spin /></div>
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
            AI 提供者配置
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca3af' }}>
            Manage AI provider connections for chat and embedding models
          </p>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreate}
          style={{
            background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
            border: 'none', borderRadius: 8, fontWeight: 500,
            boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
          }}
        >
          新建配置
        </Button>
      </div>

      {/* Card grid */}
      {configs.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '80px 20px',
          background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb',
          color: '#9ca3af',
        }}>
          <ApiOutlined style={{ fontSize: 40, marginBottom: 12 }} />
          <p style={{ margin: 0, fontSize: 14 }}>暂无 AI 提供者配置，点击右上角新建</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {configs.map(cfg => (
            <ProviderCard
              key={cfg.id}
              cfg={cfg}
              onEdit={() => openEdit(cfg)}
              onActivate={() => handleActivate(cfg)}
              onDelete={() => handleDelete(cfg)}
            />
          ))}
        </div>
      )}

      {/* Drawer */}
      <Drawer
        title={editing ? '编辑 AI 提供者' : '新建 AI 提供者'}
        width={480}
        open={drawerOpen}
        onClose={closeDrawer}
        destroyOnClose
        footer={
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <Button onClick={closeDrawer}>取消</Button>
            <Button
              type="primary" loading={submitting} onClick={handleSubmit}
              style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', border: 'none' }}
            >
              {editing ? '保存' : '创建'}
            </Button>
          </div>
        }
      >
        <Form form={form} layout="vertical" requiredMark={false}>
          <Form.Item name="configName" label="配置名称" rules={[{ required: true }]}>
            <Input placeholder="例：Ollama 本地" />
          </Form.Item>
          <Form.Item name="provider" label="提供者类型" rules={[{ required: true }]}>
            <Select options={PROVIDER_OPTIONS} onChange={handleProviderChange} />
          </Form.Item>
          <Form.Item name="baseUrl" label="服务地址" rules={[{ required: true }]}>
            <Input placeholder="http://localhost:11434" />
          </Form.Item>
          <Form.Item name="chatModel" label="Chat 模型" rules={[{ required: true }]}>
            <Input placeholder={PROVIDER_DEFAULTS[provider]?.chatModel ?? ''} />
          </Form.Item>
          <Form.Item name="embedModel" label="Embedding 模型" rules={[{ required: true }]}>
            <Input placeholder={PROVIDER_DEFAULTS[provider]?.embedModel ?? ''} />
          </Form.Item>
          <Form.Item name="apiKey" label="API Key">
            <Input.Password placeholder="可选，部分服务需要" />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="可选备注" />
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  )
}

// ─── Provider Card ─────────────────────────────────────────────────────────────

function ProviderCard({
  cfg, onEdit, onActivate, onDelete,
}: {
  cfg: AiProviderConfig
  onEdit: () => void
  onActivate: () => void
  onDelete: () => void
}) {
  const active = cfg.isActive === 1

  return (
    <div
      className="provider-card"
      style={{
        background: '#fff',
        border: active ? '1.5px solid #6366f1' : '1px solid #e5e7eb',
        borderRadius: 14,
        padding: '22px 22px 18px',
        boxShadow: active
          ? '0 4px 20px rgba(99,102,241,0.15)'
          : '0 1px 3px rgba(0,0,0,0.05)',
        position: 'relative',
        overflow: 'hidden',
        transition: 'all 0.2s',
      }}
    >
      {/* Top accent */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3,
        background: 'linear-gradient(90deg, #6366f1, #8b5cf6)',
        opacity: active ? 1 : 0.3,
      }} />

      {/* Header row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 42, height: 42, borderRadius: 10, flexShrink: 0,
            background: active
              ? 'linear-gradient(135deg, #6366f1, #8b5cf6)'
              : 'linear-gradient(135deg, #e5e7eb, #f3f4f6)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: active ? '#fff' : '#9ca3af', fontSize: 18,
            boxShadow: active ? '0 4px 12px rgba(99,102,241,0.3)' : 'none',
          }}>
            <ApiOutlined />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14, color: '#111827' }}>{cfg.configName}</div>
            <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 1 }}>
              {cfg.provider?.toUpperCase()}
            </div>
          </div>
        </div>
        {active && (
          <Tag
            icon={<CheckCircleFilled />}
            color="purple"
            style={{ borderRadius: 20, fontSize: 11, fontWeight: 600 }}
          >
            Active
          </Tag>
        )}
      </div>

      {/* Info rows */}
      <div style={{ marginBottom: 16 }}>
        <InfoRow label="Chat Model" value={cfg.chatModel} />
        <InfoRow label="Embed Model" value={cfg.embedModel} />
        <InfoRow label="Base URL" value={cfg.baseUrl} mono />
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: 8 }}>
        {!active && (
          <Button
            size="small" icon={<ThunderboltOutlined />}
            onClick={onActivate}
            style={{
              borderRadius: 6, fontSize: 12, fontWeight: 500,
              borderColor: '#6366f1', color: '#6366f1',
              background: '#faf5ff',
            }}
          >
            激活
          </Button>
        )}
        <Button
          size="small" icon={<EditOutlined />}
          onClick={onEdit}
          style={{ borderRadius: 6, fontSize: 12 }}
        >
          编辑
        </Button>
        {!active && (
          <Popconfirm
            title="确定删除此配置？"
            onConfirm={onDelete}
            okButtonProps={{ danger: true }}
          >
            <Button
              size="small" danger icon={<DeleteOutlined />}
              style={{ borderRadius: 6, fontSize: 12, marginLeft: 'auto' }}
            >
              删除
            </Button>
          </Popconfirm>
        )}
        {active && (
          <Tooltip title="活跃配置不可删除">
            <Button
              size="small" danger icon={<DeleteOutlined />} disabled
              style={{ borderRadius: 6, fontSize: 12, marginLeft: 'auto' }}
            >
              删除
            </Button>
          </Tooltip>
        )}
      </div>
    </div>
  )
}

function InfoRow({ label, value, mono }: { label: string; value?: string; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 5, alignItems: 'baseline' }}>
      <span style={{ fontSize: 11, color: '#9ca3af', fontWeight: 500, minWidth: 80 }}>{label}</span>
      <span style={{
        fontSize: 12, color: '#374151',
        fontFamily: mono ? 'Consolas, monospace' : undefined,
        overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        {value || '—'}
      </span>
    </div>
  )
}
