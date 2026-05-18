import { useState, useEffect } from 'react'
import type { Key } from 'react'
import {
  Table, Button, Space, Tag, Form, Input, Select,
  Popconfirm, message, Modal, Upload, Image, Tooltip,
} from 'antd'
import {
  UploadOutlined, DeleteOutlined, CopyOutlined,
  EyeOutlined, FileOutlined, FileImageOutlined, FilePdfOutlined,
} from '@ant-design/icons'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import PageContainer from '@/components/PageContainer'
import { useTablePage } from '@/hooks/useTablePage'
import { fileApi } from '@/api/file'
import type { SysFileDTO, FileSearchRequest } from '@/types'

// ─── 工具函数 ──────────────────────────────────────────────────────────────────

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function isImage(contentType: string): boolean {
  return contentType?.startsWith('image/')
}

function FileIcon({ contentType }: { contentType: string }) {
  if (isImage(contentType)) return <FileImageOutlined style={{ color: '#6366f1' }} />
  if (contentType === 'application/pdf') return <FilePdfOutlined style={{ color: '#ef4444' }} />
  return <FileOutlined style={{ color: '#9ca3af' }} />
}

const BIZ_TYPE_OPTIONS = [
  { label: '通用', value: 'common' },
  { label: '头像', value: 'avatar' },
  { label: '文档', value: 'document' },
]

// ─── 主页面 ────────────────────────────────────────────────────────────────────

export default function FilePage() {
  const [searchForm] = Form.useForm()
  const [uploadForm] = Form.useForm()
  const [uploadOpen, setUploadOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [previewVisible, setPreviewVisible] = useState(false)
  const [selectedRowKeys, setSelectedRowKeys] = useState<Key[]>([])
  const [batchDeleting, setBatchDeleting] = useState(false)

  const { loading, data, pagination, search, reload } = useTablePage<SysFileDTO, FileSearchRequest>(
    fileApi.search,
  )

  useEffect(() => { reload() }, [])

  const handleSearch = () => {
    search(searchForm.getFieldsValue())
  }

  const handleReset = () => {
    searchForm.resetFields()
    search({})
  }

  const handleDelete = async (id: number) => {
    await fileApi.delete(id)
    setSelectedRowKeys((keys) => keys.filter((k) => k !== id))
    reload()
  }

  const handleBatchDelete = async () => {
    if (selectedRowKeys.length === 0) return
    setBatchDeleting(true)
    try {
      const count = await fileApi.batchDelete(selectedRowKeys.map(Number))
      message.success(`已删除 ${count} 个文件`)
      setSelectedRowKeys([])
      reload()
    } finally {
      setBatchDeleting(false)
    }
  }

  const handleCopy = (url: string) => {
    navigator.clipboard.writeText(url).then(
      () => message.success('链接已复制'),
      () => message.error('复制失败，请手动复制'),
    )
  }

  const handlePreview = (url: string) => {
    setPreviewUrl(url)
    setPreviewVisible(true)
  }

  const handleUploadSubmit = async () => {
    if (!uploadFile) {
      message.warning('请先选择文件')
      return
    }
    try {
      const values = await uploadForm.validateFields()
      setUploading(true)
      await fileApi.upload(uploadFile, values.bizType)
      setUploadOpen(false)
      uploadForm.resetFields()
      setUploadFile(null)
      reload()
    } finally {
      setUploading(false)
    }
  }

  const handleUploadCancel = () => {
    setUploadOpen(false)
    uploadForm.resetFields()
    setUploadFile(null)
  }

  const columns: ColumnsType<SysFileDTO> = [
    {
      title: '文件名',
      dataIndex: 'fileName',
      key: 'fileName',
      ellipsis: true,
      render: (name: string, record) => (
        <Space size={6}>
          <FileIcon contentType={record.contentType} />
          <span>{name}</span>
        </Space>
      ),
    },
    {
      title: '大小',
      dataIndex: 'fileSize',
      key: 'fileSize',
      width: 100,
      render: (size: number) => formatFileSize(size),
    },
    {
      title: '业务类型',
      dataIndex: 'bizType',
      key: 'bizType',
      width: 110,
      render: (type: string) => (
        <Tag style={{ borderRadius: 4 }}>{type}</Tag>
      ),
    },
    {
      title: '存储类型',
      dataIndex: 'storageType',
      key: 'storageType',
      width: 100,
      render: (type: string) => (
        <Tag color={type === 'local' ? 'blue' : 'orange'} style={{ borderRadius: 4 }}>
          {type === 'local' ? '本地' : 'MinIO'}
        </Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      key: 'createTime',
      width: 155,
      render: (t: string) => t ? dayjs(t).format('YYYY-MM-DD HH:mm') : '-',
    },
    {
      title: '操作',
      key: 'actions',
      width: 130,
      fixed: 'right',
      render: (_, record) => (
        <Space size={2}>
          {isImage(record.contentType) && (
            <Tooltip title="预览">
              <Button
                type="text" size="small" icon={<EyeOutlined />}
                onClick={() => handlePreview(record.fileUrl)}
              />
            </Tooltip>
          )}
          <Tooltip title="复制链接">
            <Button
              type="text" size="small" icon={<CopyOutlined />}
              onClick={() => handleCopy(record.fileUrl)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Popconfirm
              title="确定删除该文件？"
              onConfirm={() => handleDelete(record.id)}
            >
              <Button type="text" size="small" icon={<DeleteOutlined />} danger />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ]

  return (
    <PageContainer
      title="文件管理"
      subtitle="管理租户文件，支持上传、预览与删除"
    >
      <div style={{ padding: '16px 20px 20px' }}>
        {/* 搜索栏 */}
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
          <Form form={searchForm} layout="inline">
            <Form.Item name="bizType">
              <Select
                placeholder="业务类型" allowClear style={{ width: 130 }}
                options={BIZ_TYPE_OPTIONS}
              />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button type="primary" onClick={handleSearch}>查询</Button>
                <Button onClick={handleReset}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
          <Space>
            <Popconfirm
              title={`确定删除选中的 ${selectedRowKeys.length} 个文件？`}
              onConfirm={handleBatchDelete}
              disabled={selectedRowKeys.length === 0}
            >
              <Button
                danger icon={<DeleteOutlined />}
                disabled={selectedRowKeys.length === 0}
                loading={batchDeleting}
              >
                批量删除{selectedRowKeys.length > 0 && ` (${selectedRowKeys.length})`}
              </Button>
            </Popconfirm>
            <Button
              type="primary" icon={<UploadOutlined />}
              onClick={() => setUploadOpen(true)}
            >
              上传文件
            </Button>
          </Space>
        </div>

        {/* 文件列表 */}
        <Table
          columns={columns}
          dataSource={data}
          loading={loading}
          pagination={pagination}
          rowKey="id"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          scroll={{ x: 'max-content' }}
          size="middle"
        />

        {/* 图片预览 */}
        <Image
          style={{ display: 'none' }}
          src={previewUrl ?? ''}
          preview={{
            visible: previewVisible,
            src: previewUrl ?? '',
            onVisibleChange: (v) => {
              setPreviewVisible(v)
              if (!v) setPreviewUrl(null)
            },
          }}
        />

        {/* 上传 Modal */}
        <Modal
          title="上传文件"
          open={uploadOpen}
          onCancel={handleUploadCancel}
          footer={
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <Button onClick={handleUploadCancel}>取消</Button>
              <Button type="primary" loading={uploading} onClick={handleUploadSubmit}>
                上传
              </Button>
            </div>
          }
          destroyOnClose
          width={480}
        >
          <Form form={uploadForm} layout="vertical" style={{ marginTop: 16 }}>
            <Form.Item
              name="bizType"
              label="业务类型"
              initialValue="common"
              rules={[{ required: true, message: '请选择业务类型' }]}
            >
              <Select options={BIZ_TYPE_OPTIONS} />
            </Form.Item>
            <Form.Item label="选择文件" required>
              <Upload.Dragger
                maxCount={1}
                beforeUpload={(file) => {
                  setUploadFile(file)
                  return false
                }}
                onRemove={() => setUploadFile(null)}
                disabled={uploading}
              >
                <p className="ant-upload-drag-icon">
                  <UploadOutlined style={{ fontSize: 32, color: '#6366f1' }} />
                </p>
                <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
                <p className="ant-upload-hint">支持任意格式，单次上传一个文件</p>
              </Upload.Dragger>
            </Form.Item>
          </Form>
        </Modal>
      </div>
    </PageContainer>
  )
}
