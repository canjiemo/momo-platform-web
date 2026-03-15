import { useState, useEffect, useCallback } from 'react'
import {
  Row, Col, Card, Badge, Tag, Button, Space, Popconfirm,
  message, Empty, Spin, Typography,
} from 'antd'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CheckCircleOutlined,
} from '@ant-design/icons'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { fileConfigApi } from '@/api/fileConfig'
import type { SysFileConfig } from '@/types'

const { Text } = Typography

const STORAGE_TYPE_LABELS: Record<string, { label: string; color: string }> = {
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

  useEffect(() => { loadList() }, [loadList])

  const handleActivate = async (id: number) => {
    await fileConfigApi.activate(id)
    message.success('已激活')
    loadList()
  }

  const handleDelete = async (id: number) => {
    await fileConfigApi.delete(id)
    message.success('删除成功')
    loadList()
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

        {/* Drawer 占位（Task 4 实现） */}
      </div>
    </PageContainer>
  )
}
