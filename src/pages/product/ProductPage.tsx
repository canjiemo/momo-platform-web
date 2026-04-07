import { useState, useEffect, useCallback } from 'react'
import {
  Table, Button, Modal, Form, Input, Select, InputNumber,
  Space, Popconfirm, message, Tag, Upload, Image, Switch,
  Divider, Checkbox, Row, Col, Drawer, Typography,
} from 'antd'
import {
  PlusOutlined, SearchOutlined, ReloadOutlined,
  EditOutlined, DeleteOutlined, UnorderedListOutlined,
  ArrowUpOutlined, ArrowDownOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import type { UploadFile } from 'antd/es/upload/interface'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { productApi, flowStepApi, regionApi } from '@/api/product'
import { fileApi } from '@/api/file'
import { dictApi } from '@/api/dict'
import type {
  BizProduct, ProductSearchRequest, ProductCreateRequest, ProductUpdateRequest,
  FlowStepDTO, FlowStepCreateRequest, FlowStepUpdateRequest,
  SysRegion,
} from '@/types'

// ─── 辅助函数 ──────────────────────────────────────────────────────────────────

function fmtAmount(v: number | string): string {
  const n = Number(v)
  return n % 1 === 0 ? String(n) : n.toFixed(2)
}

const AVATAR_COLORS = ['#6366f1','#f59e0b','#10b981','#3b82f6','#ef4444','#8b5cf6','#ec4899','#14b8a6']

function getAvatarColor(title: string) {
  let hash = 0
  for (let i = 0; i < title.length; i++) hash = title.charCodeAt(i) + ((hash << 5) - hash)
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length]
}

function ProductAvatar({ title }: { title: string }) {
  const char = title?.trim()[0] ?? '?'
  return (
    <div style={{
      width: 48, height: 48, borderRadius: 6, flexShrink: 0,
      background: getAvatarColor(title),
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: 18, fontWeight: 600,
    }}>
      {char}
    </div>
  )
}

function buildUploadFile(id: number, url: string): UploadFile {
  return {
    uid: String(id),
    name: String(id),
    status: 'done',
    url,
    response: { id, fileUrl: url },
  }
}

// ─── 流程步骤弹窗 ──────────────────────────────────────────────────────────────

function FlowStepModal({
  product,
  onClose,
}: {
  product: BizProduct | null
  onClose: () => void
}) {
  const [steps, setSteps] = useState<FlowStepDTO[]>([])
  const [loading, setLoading] = useState(false)
  const [stepModalOpen, setStepModalOpen] = useState(false)
  const [editingStep, setEditingStep] = useState<FlowStepDTO | null>(null)
  const [stepForm] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [stepFileList, setStepFileList] = useState<UploadFile[]>([])
  const [stepFileIds, setStepFileIds] = useState<number[]>([])
  const [stepImagesChanged, setStepImagesChanged] = useState(false)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)

  const loadSteps = useCallback(async () => {
    if (!product) return
    setLoading(true)
    try {
      const list = await flowStepApi.list(product.id)
      setSteps(list)
    } finally {
      setLoading(false)
    }
  }, [product])

  useEffect(() => {
    loadSteps()
  }, [loadSteps])

  const openCreate = () => {
    setEditingStep(null)
    setStepFileList([])
    setStepFileIds([])
    setStepImagesChanged(false)
    stepForm.resetFields()
    setStepModalOpen(true)
  }

  const openEdit = (step: FlowStepDTO) => {
    setEditingStep(step)
    setStepFileIds([])
    setStepImagesChanged(false)
    // 已有图片仅展示 URL，fileId 未知，标记为已上传状态
    setStepFileList(
      (step.images ?? []).map((url, i) => ({
        uid: `existing-${i}`,
        name: `图片${i + 1}`,
        status: 'done' as const,
        url,
        thumbUrl: url,
      }))
    )
    stepForm.setFieldsValue({
      title: step.title,
      description: step.description,
      requireSms: step.requireSms === 1,
    })
    setStepModalOpen(true)
  }

  const handleDelete = async (step: FlowStepDTO) => {
    await flowStepApi.delete([String(step.id)])
    message.success('删除成功')
    loadSteps()
  }

  const handleStepSubmit = async () => {
    const values = await stepForm.validateFields()
    setSubmitting(true)
    try {
      if (editingStep) {
        const req: FlowStepUpdateRequest = {
          id: editingStep.id,
          title: values.title,
          description: values.description,
          // 图片未改动则不传，避免意外清空
          fileIds: stepImagesChanged ? stepFileIds : undefined,
          requireSms: values.requireSms ? 1 : 0,
        }
        await flowStepApi.update(req)
        message.success('更新成功')
      } else {
        const req: FlowStepCreateRequest = {
          productId: product!.id,
          title: values.title,
          description: values.description,
          fileIds: stepFileIds.length > 0 ? stepFileIds : undefined,
          requireSms: values.requireSms ? 1 : 0,
        }
        await flowStepApi.create(req)
        message.success('创建成功')
      }
      setStepModalOpen(false)
      loadSteps()
    } finally {
      setSubmitting(false)
    }
  }

  // ── 拖拽排序 ──────────────────────────────────────────────────────────────────

  const handleDragStart = (index: number) => setDragIndex(index)
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault()
    setDragOverIndex(index)
  }
  const handleDrop = async (dropIndex: number) => {
    if (dragIndex === null || dragIndex === dropIndex) {
      setDragIndex(null)
      setDragOverIndex(null)
      return
    }
    const newSteps = [...steps]
    const [moved] = newSteps.splice(dragIndex, 1)
    newSteps.splice(dropIndex, 0, moved)
    setSteps(newSteps)
    setDragIndex(null)
    setDragOverIndex(null)
    try {
      await flowStepApi.sort(newSteps.map((s, i) => ({ id: s.id, sortOrder: i + 1 })))
    } catch {
      loadSteps()
    }
  }

  return (
    <>
      <Modal
        title={`流程配置 — ${product?.title ?? ''}`}
        open={!!product}
        onCancel={onClose}
        footer={<Button onClick={onClose}>关闭</Button>}
        width={680}
        destroyOnClose
      >
        <div style={{ marginBottom: 12 }}>
          <Button type="primary" icon={<PlusOutlined />} size="small" onClick={openCreate}>
            添加步骤
          </Button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#9ca3af' }}>加载中...</div>
        ) : steps.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '24px 0', color: '#9ca3af' }}>暂无流程步骤</div>
        ) : (
          <div>
            {steps.map((step, index) => (
              <div
                key={step.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={() => handleDrop(index)}
                onDragEnd={() => { setDragIndex(null); setDragOverIndex(null) }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  marginBottom: 8,
                  background: dragOverIndex === index ? '#ede9fe' : '#f9fafb',
                  border: `1px solid ${dragOverIndex === index ? '#a78bfa' : '#e5e7eb'}`,
                  borderRadius: 8,
                  cursor: 'grab',
                  transition: 'all 0.15s',
                }}
              >
                <span style={{ color: '#9ca3af', fontSize: 16, cursor: 'grab' }}>⠿</span>
                <span style={{
                  width: 24, height: 24, borderRadius: '50%',
                  background: '#6366f1', color: '#fff',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 12, flexShrink: 0,
                }}>
                  {index + 1}
                </span>
                {step.images?.[0] && (
                  <Image
                    src={step.images[0]}
                    width={40} height={40}
                    style={{ borderRadius: 4, objectFit: 'cover' }}
                    preview={false}
                  />
                )}
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 500, fontSize: 13 }}>{step.title}</div>
                  {step.description && (
                    <div style={{ fontSize: 12, color: '#6b7280', marginTop: 2 }}>{step.description}</div>
                  )}
                </div>
                {step.requireSms === 1 && (
                  <Tag color="blue" style={{ fontSize: 11 }}>短信验证</Tag>
                )}
                <Space size={2}>
                  <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(step)} />
                  <Popconfirm title="确认删除此步骤?" onConfirm={() => handleDelete(step)} okText="确认" cancelText="取消">
                    <Button type="text" size="small" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* 步骤编辑弹窗 */}
      <Modal
        title={editingStep ? '编辑步骤' : '添加步骤'}
        open={stepModalOpen}
        onOk={handleStepSubmit}
        onCancel={() => setStepModalOpen(false)}
        confirmLoading={submitting}
        destroyOnClose
        width={480}
      >
        <Form form={stepForm} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item name="title" label="步骤标题" rules={[{ required: true, message: '请输入步骤标题' }]}>
            <Input placeholder="如：填写基本信息" />
          </Form.Item>
          <Form.Item name="description" label="步骤说明">
            <Input.TextArea rows={3} placeholder="步骤描述（可选）" />
          </Form.Item>
          <Form.Item label="步骤图片">
            <Upload
              listType="picture-card"
              fileList={stepFileList}
              customRequest={async ({ file, onSuccess, onError }) => {
                try {
                  const result = await fileApi.upload(file as File, 'common')
                  setStepFileIds((prev) => [...prev, result.id])
                  setStepImagesChanged(true)
                  onSuccess?.(result)
                } catch (e) {
                  onError?.(e as Error)
                }
              }}
              onChange={({ fileList }) => setStepFileList(fileList)}
              onRemove={(file) => {
                // 移除已上传新图（existing- 开头的是回显图，直接清空全部 fileIds 并标记变更）
                setStepImagesChanged(true)
                if (file.uid.startsWith('existing-')) {
                  // 移除了原有图片，清空全部已上传 fileIds，后续走"替换"逻辑
                  setStepFileIds([])
                } else {
                  const removedId = (file.response as { id: number } | undefined)?.id
                  if (removedId) setStepFileIds((prev) => prev.filter((id) => id !== removedId))
                }
              }}
            >
              <div><PlusOutlined /><div style={{ marginTop: 8, fontSize: 12 }}>上传图片</div></div>
            </Upload>
          </Form.Item>
          <Form.Item name="requireSms" valuePropName="checked">
            <Checkbox>需要短信验证</Checkbox>
          </Form.Item>
        </Form>
      </Modal>
    </>
  )
}

// ─── 分区标题 ──────────────────────────────────────────────────────────────────

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      fontSize: 12, fontWeight: 600, color: '#6366f1',
      letterSpacing: '0.05em', textTransform: 'uppercase',
      marginBottom: 12, marginTop: 4,
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      <span style={{ display: 'inline-block', width: 3, height: 13, background: '#6366f1', borderRadius: 2 }} />
      {children}
    </div>
  )
}

// ─── 商品表单抽屉 ──────────────────────────────────────────────────────────────

function ProductFormModal({
  open,
  editingId,
  categoryOptions,
  onClose,
  onSuccess,
}: {
  open: boolean
  editingId: number | null
  categoryOptions: { label: string; value: string }[]
  onClose: () => void
  onSuccess: () => void
}) {
  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [enableCommission, setEnableCommission] = useState(false)

  // 封面图
  const [coverFileList, setCoverFileList] = useState<UploadFile[]>([])
  const [coverFileId, setCoverFileId] = useState<number | null>(null)

  // 介绍图
  const [introFileList, setIntroFileList] = useState<UploadFile[]>([])
  const [introFileIds, setIntroFileIds] = useState<number[]>([])

  // 归属地（省份固定广东）
  const GUANGDONG = { id: 440000, name: '广东省' } as SysRegion
  const [cities, setCities] = useState<SysRegion[]>([])
  const [selectedCityIds, setSelectedCityIds] = useState<number[]>([])
  const [locationList, setLocationList] = useState<string[]>([])

  useEffect(() => {
    if (!open) return
    regionApi.list(GUANGDONG.id).then(setCities)
    if (editingId) {
      productApi.getById(editingId).then((p) => {
        form.setFieldsValue({
          title: p.title,
          subtitle: p.subtitle,
          sku: p.sku,
          price: p.price,
          category: p.category,
          commissionAmount: p.commissionAmount,
          enableCustomCommission: p.enableCustomCommission === 1,
          promoterCommissionRate: p.promoterCommissionRate,
          closerCommissionRate: p.closerCommissionRate,
          introduction: p.introduction,
        })
        setEnableCommission(p.enableCustomCommission === 1)
        setLocationList(p.locationList ?? [])
        if (p.coverFileId && p.coverFileUrl) {
          setCoverFileId(p.coverFileId)
          setCoverFileList([buildUploadFile(p.coverFileId, p.coverFileUrl)])
        }
        if (p.introImages?.length) {
          setIntroFileIds(p.introImages.map((i) => i.fileId))
          setIntroFileList(p.introImages.map((i) => buildUploadFile(i.fileId, i.fileUrl!)))
        }
      })
    } else {
      form.resetFields()
      setEnableCommission(false)
      setCoverFileList([])
      setCoverFileId(null)
      setIntroFileList([])
      setIntroFileIds([])
      setLocationList([])
      setSelectedCityIds([])
    }
  }, [open, editingId])

  const addLocation = () => {
    if (selectedCityIds.length === 0) return
    const names = selectedCityIds
      .map((id) => cities.find((c) => c.id === id)?.name)
      .filter((n): n is string => !!n && !locationList.includes(n))
    if (names.length > 0) {
      setLocationList([...locationList, ...names])
    }
    setSelectedCityIds([])
  }

  const removeLocation = (loc: string) => setLocationList(locationList.filter((l) => l !== loc))

  const handleSubmit = async () => {
    const values = await form.validateFields()
    setSubmitting(true)
    try {
      const payload: ProductCreateRequest = {
        title: values.title,
        subtitle: values.subtitle,
        sku: values.sku,
        price: values.price,
        category: values.category,
        commissionAmount: values.commissionAmount,
        introduction: values.introduction,
        coverFileId: coverFileId ?? undefined,
        introImageFileIds: introFileIds.length ? introFileIds : undefined,
        locationList: locationList.length ? locationList : undefined,
        enableCustomCommission: values.enableCustomCommission ? 1 : 0,
        promoterCommissionRate: values.enableCustomCommission ? values.promoterCommissionRate : undefined,
        closerCommissionRate: values.enableCustomCommission ? values.closerCommissionRate : undefined,
      }
      if (editingId) {
        await productApi.update({ ...payload, id: editingId } as ProductUpdateRequest)
        message.success('更新成功')
      } else {
        await productApi.create(payload)
        message.success('创建成功')
      }
      onSuccess()
    } finally {
      setSubmitting(false)
    }
  }

  const amountProps = {
    min: 0,
    precision: 2,
    style: { width: '100%' } as React.CSSProperties,
    formatter: (value: number | string | undefined) => {
      if (value === undefined || value === '') return ''
      const n = Number(value)
      return isNaN(n) ? String(value) : (n % 1 === 0 ? String(n) : n.toFixed(2))
    },
    parser: (value: string | undefined) => (value ?? '').replace(/[^\d.]/g, '') as unknown as number,
  }

  return (
    <Drawer
      title={
        <span style={{ fontWeight: 600 }}>
          {editingId ? '编辑商品' : '新增商品'}
        </span>
      }
      open={open}
      onClose={onClose}
      width={680}
      destroyOnClose
      footer={
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Button onClick={onClose}>取消</Button>
          <Button type="primary" loading={submitting} onClick={handleSubmit}>
            {editingId ? '保存修改' : '提交'}
          </Button>
        </div>
      }
    >
      <Form form={form} layout="vertical">

        {/* ── 基本信息 ── */}
        <SectionLabel>基本信息</SectionLabel>

        <Form.Item
          name="title"
          label="商品标题"
          rules={[{ required: true, message: '请输入商品标题' }]}
        >
          <Input placeholder="请输入商品标题" maxLength={60} showCount />
        </Form.Item>

        <Form.Item name="subtitle" label="副标题">
          <Input placeholder="副标题，一句话概括商品卖点（选填）" maxLength={80} showCount />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="category" label="商品类目">
              <Select placeholder="请选择类目" allowClear options={categoryOptions} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="sku" label="项目编码">
              <Input placeholder="SKU 编码（选填）" />
            </Form.Item>
          </Col>
        </Row>

        <Divider style={{ margin: '4px 0 20px' }} />

        {/* ── 价格与佣金 ── */}
        <SectionLabel>价格与佣金</SectionLabel>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="price"
              label="售价（元）"
              rules={[{ required: true, message: '请输入售价' }]}
            >
              <InputNumber {...amountProps} placeholder="0.00" prefix="¥" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="commissionAmount"
              label="佣金金额（元）"
              rules={[{ required: true, message: '请输入佣金金额' }]}
            >
              <InputNumber {...amountProps} placeholder="0.00" prefix="¥" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item
          name="enableCustomCommission"
          label="自定义佣金分配"
          valuePropName="checked"
          style={{ marginBottom: enableCommission ? 16 : 0 }}
          extra={!enableCommission ? '开启后可自定义推广者与成交者的佣金比例' : undefined}
        >
          <Switch onChange={setEnableCommission} />
        </Form.Item>

        {enableCommission && (
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="promoterCommissionRate"
                label="推广佣金比例"
                rules={[{ required: true, message: '请输入推广佣金比例' }]}
              >
                <InputNumber {...amountProps} max={100} suffix="%" placeholder="0.00" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="closerCommissionRate"
                label="成交佣金比例"
                rules={[{ required: true, message: '请输入成交佣金比例' }]}
              >
                <InputNumber {...amountProps} max={100} style={{ width: '100%' }}
                  suffix="%"
                  placeholder="0.00"
                />
              </Form.Item>
            </Col>
          </Row>
        )}

        <Divider style={{ margin: '4px 0 20px' }} />

        {/* ── 商品图文 ── */}
        <SectionLabel>商品图文</SectionLabel>

        <Form.Item
          label="封面图"
          extra="建议尺寸 800×800，支持 JPG / PNG"
        >
          <Upload
            listType="picture-card"
            maxCount={1}
            fileList={coverFileList}
            customRequest={async ({ file, onSuccess, onError }: any) => {
              try {
                const result = await fileApi.upload(file as File, 'common')
                onSuccess(result)
              } catch (e) {
                onError(e)
              }
            }}
            onChange={({ fileList: fl }) => {
              setCoverFileList(fl)
              const done = fl.find((f) => f.status === 'done')
              setCoverFileId(done?.response?.id ?? null)
            }}
            onRemove={() => setCoverFileId(null)}
          >
            {coverFileList.length === 0 && (
              <div>
                <PlusOutlined />
                <div style={{ marginTop: 8, fontSize: 12 }}>上传封面</div>
              </div>
            )}
          </Upload>
        </Form.Item>

        <Form.Item
          name="introduction"
          label="商品介绍"
          rules={[{ required: true, message: '请填写商品介绍' }]}
        >
          <Input.TextArea
            rows={4}
            placeholder="请详细介绍商品的特点、使用说明或注意事项..."
            maxLength={500}
            showCount
          />
        </Form.Item>

        <Form.Item
          label="产品介绍图"
          extra="可上传多张，支持拖拽调整顺序"
        >
          <Upload
            listType="picture"
            fileList={introFileList}
            customRequest={async ({ file, onSuccess, onError }: any) => {
              try {
                const result = await fileApi.upload(file as File, 'common')
                onSuccess(result)
              } catch (e) {
                onError(e)
              }
            }}
            onChange={({ fileList: fl }) => {
              setIntroFileList(fl)
              const doneIds = fl
                .filter((f) => f.status === 'done' && f.response?.id)
                .map((f) => f.response.id as number)
              setIntroFileIds(doneIds)
            }}
          >
            <Button icon={<PlusOutlined />} size="small">添加介绍图</Button>
          </Upload>
        </Form.Item>

        <Divider style={{ margin: '4px 0 20px' }} />

        {/* ── 归属地 ── */}
        <SectionLabel>归属地</SectionLabel>

        <Form.Item label="服务城市" extra="选择城市后点击添加，可添加多个">
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <Select
              value={440000}
              disabled
              style={{ width: 110 }}
              options={[{ label: '广东省', value: 440000 }]}
            />
            <Select
              mode="multiple"
              placeholder="可多选城市"
              style={{ flex: 1 }}
              allowClear
              showSearch
              filterOption={(input, option) => String(option?.label ?? '').includes(input)}
              value={selectedCityIds}
              options={cities.map((c) => ({ label: c.name, value: c.id }))}
              onChange={(ids: number[]) => setSelectedCityIds(ids)}
              maxTagCount={3}
            />
            <Button icon={<PlusOutlined />} onClick={addLocation}>添加</Button>
          </div>
          {locationList.length > 0 && (
            <Space wrap style={{ marginTop: 4 }}>
              {locationList.map((loc) => (
                <Tag
                  key={loc}
                  closable
                  onClose={() => removeLocation(loc)}
                  color="blue"
                  style={{ fontSize: 13, padding: '3px 8px' }}
                >
                  {loc}
                </Tag>
              ))}
            </Space>
          )}
        </Form.Item>

      </Form>
    </Drawer>
  )
}

// ─── 商品中心主页面 ────────────────────────────────────────────────────────────

const STATUS_OPTIONS = [
  { label: '在售', value: 1 },
  { label: '停售', value: 0 },
]

export default function ProductPage() {
  const [searchForm] = Form.useForm()
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [flowProduct, setFlowProduct] = useState<BizProduct | null>(null)
  const [categoryOptions, setCategoryOptions] = useState<{ label: string; value: string }[]>([])

  const { loading, data, pagination, search, reload } = useTablePage<BizProduct, ProductSearchRequest>(
    productApi.search,
    { defaultPageSize: 10 },
  )

  useEffect(() => {
    reload()
    dictApi.searchData({ dictType: 'product_category', pageSize: 100 }).then((res) => {
      setCategoryOptions(
        (res.pageData ?? []).map((d) => ({ label: d.dictLabel, value: d.dictValue }))
      )
    })
  }, [])

  const openCreate = () => {
    setEditingId(null)
    setFormOpen(true)
  }

  const openEdit = (record: BizProduct) => {
    setEditingId(record.id)
    setFormOpen(true)
  }

  const handleDelete = async (id: number) => {
    await productApi.delete([String(id)])
    message.success('删除成功')
    reload()
  }

  const handleShelf = async (record: BizProduct) => {
    const newStatus = record.status === 1 ? 0 : 1
    await productApi.shelf(record.id, newStatus)
    message.success(newStatus === 1 ? '上架成功' : '下架成功')
    reload()
  }

  const columns: ColumnsType<BizProduct> = [
    {
      title: '商品',
      key: 'product',
      width: 280,
      render: (_, r) => (
        <Space size={10}>
          {r.coverFileUrl ? (
            <Image
              src={r.coverFileUrl}
              width={48} height={48}
              style={{ borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
              preview={false}
            />
          ) : (
            <ProductAvatar title={r.title} />
          )}
          <div>
            <div style={{ fontWeight: 500, fontSize: 13, lineHeight: '20px' }}>{r.title}</div>
            {r.sku && (
              <code style={{ fontSize: 11, color: '#6366f1', background: '#f3f4f6', padding: '1px 6px', borderRadius: 3 }}>
                {r.sku}
              </code>
            )}
          </div>
        </Space>
      ),
    },
    {
      title: '售价',
      dataIndex: 'price',
      key: 'price',
      width: 100,
      render: (v: number) => (
        <span style={{ fontWeight: 600, color: '#ef4444' }}>
          ¥{fmtAmount(v)}
        </span>
      ),
    },
    {
      title: '类目',
      dataIndex: 'categoryDesc',
      key: 'category',
      width: 100,
      render: (v: string) => v ? <Tag>{v}</Tag> : '—',
    },
    {
      title: '归属地',
      dataIndex: 'locationList',
      key: 'locations',
      width: 180,
      render: (list: string[] | undefined) => {
        if (!list?.length) return '—'
        const shown = list.slice(0, 3)
        const rest = list.length - 3
        return (
          <Space size={2} wrap>
            {shown.map((l) => <Tag key={l} style={{ marginBottom: 2 }}>{l}</Tag>)}
            {rest > 0 && <Tag>+{rest}</Tag>}
          </Space>
        )
      },
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: number) =>
        s === 1
          ? <span className="badge-active">在售</span>
          : <span className="badge-inactive">停售</span>,
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 155,
      render: (v: string) => v?.slice(0, 16) || '—',
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      fixed: 'right',
      render: (_, record) => (
        <Space size={2}>
          <Button type="link" size="small" icon={<UnorderedListOutlined />}
            onClick={() => setFlowProduct(record)}>
            流程配置
          </Button>
          <Button type="link" size="small" icon={<EditOutlined />}
            onClick={() => openEdit(record)}>
            编辑
          </Button>
          <Button type="link" size="small"
            style={{ color: record.status === 1 ? '#f59e0b' : '#10b981' }}
            onClick={() => handleShelf(record)}>
            {record.status === 1 ? '下架' : '上架'}
          </Button>
          <Popconfirm
            title="确认删除此商品？"
            onConfirm={() => handleDelete(record.id)}
            okText="确认"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="商品中心"
      subtitle="管理商品信息及流程配置"
      extra={
        <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
          新增商品
        </Button>
      }
    >
      {/* 搜索栏 */}
      <div className="search-bar">
        <Form
          form={searchForm}
          layout="inline"
          onFinish={(values) => search(values)}
        >
          <Form.Item name="keyword" style={{ marginBottom: 0 }}>
            <Input
              placeholder="商品标题 / SKU"
              allowClear
              prefix={<SearchOutlined />}
              style={{ width: 200 }}
            />
          </Form.Item>
          <Form.Item name="category" style={{ marginBottom: 0 }}>
            <Select
              placeholder="类目"
              allowClear
              options={categoryOptions}
              style={{ width: 130 }}
            />
          </Form.Item>
          <Form.Item name="status" style={{ marginBottom: 0 }}>
            <Select
              placeholder="状态"
              allowClear
              options={STATUS_OPTIONS}
              style={{ width: 100 }}
            />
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
        scroll={{ x: 1100 }}
        size="middle"
      />

      {/* 商品表单弹窗 */}
      <ProductFormModal
        open={formOpen}
        editingId={editingId}
        categoryOptions={categoryOptions}
        onClose={() => setFormOpen(false)}
        onSuccess={() => { setFormOpen(false); reload() }}
      />

      {/* 流程配置弹窗 */}
      {flowProduct && (
        <FlowStepModal
          product={flowProduct}
          onClose={() => setFlowProduct(null)}
        />
      )}
    </PageContainer>
  )
}
