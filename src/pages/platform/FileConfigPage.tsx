import { useState, useEffect, useCallback } from 'react'
import {
  Row, Col, Card, Badge, Tag, Button, Space, Popconfirm,
  message, Empty, Spin, Typography,
  Drawer, Form, Input, Select, Switch, InputNumber, Divider,
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { fileConfigApi } from '@/api/fileConfig'
import type { SysFileConfig, MinioStorageConfig, StorageType } from '@/types'

const { Text } = Typography

const STORAGE_TYPE_LABELS: Record<StorageType, { label: string; color: string }> = {
  local: { label: '本地存储', color: 'blue' },
  minio: { label: 'MinIO', color: 'orange' },
}

export default function FileConfigPage() {
  const [list, setList] = useState<SysFileConfig[]>([])
  const [loading, setLoading] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<SysFileConfig | null>(null)

  const loadList = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fileConfigApi.list()
      setList(data)
    } catch {
      message.error('加载配置列表失败')
    } finally {
      setLoading(false)
    }
  }, [])

  const [form] = Form.useForm()
  const [submitting, setSubmitting] = useState(false)
  const [storageType, setStorageType] = useState<StorageType>('local')
  const [publicBucket, setPublicBucket] = useState(true)

  useEffect(() => { loadList() }, [loadList])

  const handleDrawerClose = () => {
    setDrawerOpen(false)
    setEditingRecord(null)
    form.resetFields()
    setStorageType('local')
    setPublicBucket(true)
  }

  const handleDrawerOpen = () => {
    if (editingRecord) {
      const type = editingRecord.storageType
      setStorageType(type)
      let configFields: Record<string, unknown> = {}
      try {
        configFields = JSON.parse(editingRecord.config)
      } catch {
        // ignore
      }
      if (type === 'minio') {
        const cfg = configFields as unknown as MinioStorageConfig
        setPublicBucket(cfg.publicBucket ?? true)
      }
      form.setFieldsValue({
        configName: editingRecord.configName,
        storageType: type,
        remark: editingRecord.remark,
        ...configFields,
      })
    } else {
      setStorageType('local')
      setPublicBucket(true)
      form.setFieldsValue({ storageType: 'local' })
    }
  }

  const handleSubmit = async () => {
    let values: Record<string, unknown>
    try {
      values = await form.validateFields()
    } catch {
      return // 表单校验失败，Ant Design 已自动标红，无需额外提示
    }
    setSubmitting(true)
    try {
      const { configName, storageType: type, remark, ...configFields } = values
      const cleanConfig = Object.fromEntries(
        Object.entries(configFields).filter(([, v]) => v !== undefined)
      )
      const configJson = JSON.stringify(cleanConfig)
      if (editingRecord) {
        await fileConfigApi.update({
          id: editingRecord.id,
          configName: configName as string,
          config: configJson,
          remark: remark as string | undefined,
        })
        message.success('更新成功')
      } else {
        await fileConfigApi.create({
          configName: configName as string,
          storageType: type as StorageType,
          config: configJson,
          remark: remark as string | undefined,
        })
        message.success('创建成功')
      }
      handleDrawerClose()
      loadList()
    } catch {
      message.error('操作失败，请重试')
    } finally {
      setSubmitting(false)
    }
  }

  const handleActivate = async (id: number) => {
    try {
      await fileConfigApi.activate(id)
      message.success('已激活')
      loadList()
    } catch {
      message.error('激活失败')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      await fileConfigApi.delete(id)
      message.success('删除成功')
      loadList()
    } catch {
      message.error('删除失败')
    }
  }

  const openCreate = () => {
    setEditingRecord(null)
    setDrawerOpen(true)
  }

  const openEdit = (record: SysFileConfig) => {
    setEditingRecord(record)
    setDrawerOpen(true)
  }

  return (
    <PageContainer
      title="存储配置"
      subtitle="管理文件存储后端，支持本地存储与 MinIO 对象存储"
    >
      <div style={{ padding: '16px 20px 20px' }}>
        {/* 顶部操作栏 */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 20 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            新建配置
          </Button>
        </div>

        {/* 卡片网格 */}
        <Spin spinning={loading}>
          {list.length === 0 && !loading ? (
            <Empty description="暂无存储配置" />
          ) : (
            <Row gutter={[16, 16]}>
              {list.map((item) => {
                const typeInfo = STORAGE_TYPE_LABELS[item.storageType] ?? { label: item.storageType, color: 'default' }
                const isActive = item.isActive === 1

                return (
                  <Col key={item.id} xs={24} sm={12} lg={8}>
                    <Card
                      style={{
                        borderRadius: 12,
                        border: isActive ? '1.5px solid #6366f1' : '1px solid #e5e7eb',
                        boxShadow: isActive ? '0 0 0 3px rgba(99,102,241,0.08)' : '0 1px 3px rgba(0,0,0,0.06)',
                      }}
                      styles={{ body: { padding: '20px 20px 16px' } }}
                    >
                      {/* 标题行 */}
                      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 8 }}>
                        <Text strong style={{ fontSize: 15, flex: 1, marginRight: 8 }}>
                          {item.configName}
                        </Text>
                        {isActive
                          ? <Badge status="success" text="已激活" />
                          : <Badge status="default" text="未激活" />}
                      </div>

                      {/* 类型标签 */}
                      <Tag color={typeInfo.color} style={{ borderRadius: 4, marginBottom: 8 }}>
                        {typeInfo.label}
                      </Tag>

                      {/* 备注 */}
                      {item.remark && (
                        <div style={{ marginBottom: 8 }}>
                          <Text type="secondary" style={{ fontSize: 13 }}>{item.remark}</Text>
                        </div>
                      )}

                      {/* 创建时间 */}
                      <div style={{ marginBottom: 12 }}>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {dayjs(item.createTime).format('YYYY-MM-DD HH:mm')}
                        </Text>
                      </div>

                      {/* 操作 */}
                      <div style={{ borderTop: '1px solid #f3f4f6', paddingTop: 12 }}>
                        <Space size={4}>
                          <Button
                            type="text" size="small" icon={<EditOutlined />}
                            onClick={() => openEdit(item)}
                          >
                            编辑
                          </Button>
                          {!isActive && (
                            <Popconfirm
                              title={`确定激活「${item.configName}」？激活后其他配置将自动失效。`}
                              onConfirm={() => handleActivate(item.id)}
                            >
                              <Button
                                type="text" size="small" icon={<CheckCircleOutlined />}
                                style={{ color: '#6366f1' }}
                              >
                                激活
                              </Button>
                            </Popconfirm>
                          )}
                          <Popconfirm
                            title="确定删除该存储配置？"
                            onConfirm={() => handleDelete(item.id)}
                            disabled={isActive}
                          >
                            <Button
                              type="text" size="small" icon={<DeleteOutlined />}
                              danger disabled={isActive}
                            >
                              删除
                            </Button>
                          </Popconfirm>
                        </Space>
                      </div>
                    </Card>
                  </Col>
                )
              })}
            </Row>
          )}
        </Spin>

        <Drawer
          title={editingRecord ? '编辑存储配置' : '新建存储配置'}
          open={drawerOpen}
          onClose={handleDrawerClose}
          afterOpenChange={(open) => { if (open) handleDrawerOpen() }}
          width={480}
          destroyOnClose
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={handleDrawerClose}>取消</Button>
              <Button type="primary" loading={submitting} onClick={handleSubmit}>
                {editingRecord ? '保存' : '创建'}
              </Button>
            </div>
          }
        >
          <Form form={form} layout="vertical">
            <Form.Item
              name="configName"
              label="配置名称"
              rules={[{ required: true, message: '请输入配置名称' }]}
            >
              <Input placeholder="如：本地存储、生产MinIO" maxLength={100} />
            </Form.Item>

            <Form.Item
              name="storageType"
              label="存储类型"
              rules={[{ required: true }]}
            >
              <Select
                disabled={!!editingRecord}
                onChange={(val) => {
                  setStorageType(val)
                  const base = { configName: form.getFieldValue('configName'), storageType: val, remark: form.getFieldValue('remark') }
                  form.resetFields()
                  form.setFieldsValue(base)
                  setPublicBucket(true)
                }}
              >
                <Select.Option value="local">本地存储</Select.Option>
                <Select.Option value="minio">MinIO</Select.Option>
              </Select>
            </Form.Item>

            <Divider style={{ margin: '4px 0 16px' }} />

            {storageType === 'local' && (
              <>
                <Form.Item
                  name="basePath"
                  label="存储路径（basePath）"
                  rules={[{ required: true, message: '请输入本地存储路径' }]}
                  extra="服务器本地目录，如 ./uploads 或 /data/files"
                >
                  <Input placeholder="./uploads" />
                </Form.Item>
                <Form.Item
                  name="urlPrefix"
                  label="访问 URL 前缀（urlPrefix）"
                  rules={[{ required: true, message: '请输入访问 URL 前缀' }]}
                  extra="文件访问的 HTTP 前缀，如 http://localhost:8070/system/file/local"
                >
                  <Input placeholder="http://localhost:8070/system/file/local" />
                </Form.Item>
              </>
            )}

            {storageType === 'minio' && (
              <>
                <Form.Item
                  name="endpoint"
                  label="服务端点（endpoint）"
                  rules={[{ required: true, message: '请输入 MinIO 端点' }]}
                >
                  <Input placeholder="http://minio:9000" />
                </Form.Item>
                <Form.Item
                  name="bucket"
                  label="桶名称（bucket）"
                  rules={[{ required: true, message: '请输入桶名称' }]}
                >
                  <Input placeholder="momo-platform" />
                </Form.Item>
                <Form.Item
                  name="accessKey"
                  label="Access Key"
                  rules={[{ required: true, message: '请输入 accessKey' }]}
                >
                  <Input placeholder="minioadmin" />
                </Form.Item>
                <Form.Item
                  name="secretKey"
                  label="Secret Key"
                  rules={[{ required: true, message: '请输入 secretKey' }]}
                >
                  <Input.Password placeholder="minioadmin" />
                </Form.Item>
                <Form.Item name="publicBucket" label="公开桶" valuePropName="checked">
                  <Switch
                    checkedChildren="公开" unCheckedChildren="私有"
                    onChange={(checked) => setPublicBucket(checked)}
                  />
                </Form.Item>
                {!publicBucket && (
                  <Form.Item
                    name="presignedExpireSeconds"
                    label="预签名 URL 有效期（秒）"
                    rules={[{ required: true, message: '请输入有效期' }]}
                  >
                    <InputNumber min={60} max={604800} style={{ width: '100%' }} placeholder="3600" />
                  </Form.Item>
                )}
              </>
            )}

            <Divider style={{ margin: '4px 0 16px' }} />

            <Form.Item name="remark" label="备注">
              <Input.TextArea placeholder="配置说明" rows={2} maxLength={500} />
            </Form.Item>
          </Form>
        </Drawer>
      </div>
    </PageContainer>
  )
}
