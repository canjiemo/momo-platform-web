# 文件管理页设计文档

**日期**：2026-03-15
**路由**：`/system/file`

---

## 需求概述

实现租户级文件管理页，供租户用户查看、上传、预览、删除文件。租户隔离由后端自动处理。

---

## 设计决策

| 问题 | 决策 |
|------|------|
| 是否包含上传功能 | 是，Modal 弹窗上传 |
| 图片预览 | 是，Ant Design Image 组件 |
| 筛选条件 | 文件名（模糊）+ bizType 下拉 |
| 列表样式 | 标准分页 Table |

---

## 后端接口

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/system/file/upload` | 上传文件（multipart: file, bizType, bizId）|
| POST | `/system/file/search` | 分页搜索（bizType, bizId, Pager）|
| GET  | `/system/file/{id}` | 获取文件详情 |
| POST | `/system/file/delete/{id}` | 删除文件（需 file:delete 权限）|

---

## 页面结构

```
PageContainer（标题：文件管理）
└── 搜索栏（文件名 + bizType 下拉 + 查询/重置）+ 右侧上传按钮
└── Table（分页）
    列：文件名(图标+名称) | 大小 | 业务类型 | 存储类型 | 创建时间 | 操作
    操作：预览(仅图片) | 复制链接 | 删除(Popconfirm)
└── Upload Modal
    ├── Upload.Dragger（单文件）
    ├── bizType Select（默认 common）
    └── bizId Input（可选）
```

---

## 类型定义

```typescript
// SysFileDTO（后端已有）
interface SysFileDTO {
  id: number
  fileName: string
  fileKey: string
  fileUrl: string
  fileSize: number       // 字节数
  contentType: string    // MIME 类型
  storageType: string    // 'local' | 'minio'
  bizType: string
  bizId?: string
  createTime: string
}

// FileSearchRequest
interface FileSearchRequest extends PageRequest {
  bizType?: string
  bizId?: string
}
```

---

## 交互细节

- **文件大小格式化**：< 1024B 显示 B，< 1MB 显示 KB，否则 MB（保留 1 位小数）
- **文件类型图标**：image/* → `FileImageOutlined`；application/pdf → `FilePdfOutlined`；其他 → `FileOutlined`
- **图片预览**：用隐藏的 `<Image>` + `preview.visible` 触发，不直接渲染缩略图（表格中只显示图标）
- **复制链接**：`navigator.clipboard.writeText(fileUrl)`，成功后 `message.success('链接已复制')`
- **上传**：`Upload` 组件 `customRequest` 调用 `fileApi.upload`，上传完成后关闭 Modal 并刷新列表
- **bizType 预设值**：`common`（通用）、`avatar`（头像）、`document`（文档）

---

## 文件结构

```
src/
├── api/file.ts
├── types/index.ts              # 追加 SysFileDTO、FileSearchRequest
└── pages/system/FilePage.tsx
App.tsx                         # 新增路由 system/file
```
