# MoMo Platform Web

MoMo 开发基础平台前端，基于 React + TypeScript + Ant Design 构建的中后台管理系统。

## 技术栈

- **框架**：React 18 + TypeScript
- **构建工具**：Vite 5
- **UI 组件库**：Ant Design 5
- **路由**：React Router 6
- **状态管理**：Zustand
- **图表**：Recharts
- **HTTP 客户端**：Axios

## 功能模块

| 模块 | 路径 | 说明 |
|------|------|------|
| AI 数据助手 | `/dashboard` | AI 对话与数据分析 |
| 用户管理 | `/system/user` | 系统用户增删改查 |
| 角色管理 | `/system/role` | 权限角色配置 |
| 组织管理 | `/system/organization` | 组织架构管理 |
| 文件管理 | `/system/file` | 系统文件上传与管理 |
| 字典管理 | `/dict/type` `/dict/data` | 数据字典维护 |
| 租户管理 | `/platform/tenant` | 多租户管理（平台管理员） |
| 菜单管理 | `/platform/menu` | 动态菜单配置 |
| 定时任务 | `/platform/job` | 任务调度管理 |
| 文件存储配置 | `/platform/file-config` | OSS/对象存储配置 |
| 系统配置 | `/platform/config` | 平台参数配置 |
| AI 提供者 | `/platform/ai/provider` | AI 模型接入配置 |
| 数据目录 | `/platform/ai/catalog` | AI 数据目录管理 |
| 操作日志 | `/log/operation` | 系统操作审计日志 |

## 快速开始

### 环境要求

- Node.js >= 18
- 后端服务运行在 `http://localhost:8070`

### 安装依赖

```bash
npm install
```

### 启动开发服务器

```bash
npm run dev
```

访问 [http://localhost:3000](http://localhost:3000)

### 构建生产包

```bash
npm run build
```

### 预览构建产物

```bash
npm run preview
```

## 代理配置

开发环境下，前端 `/api` 请求会被代理到 `http://localhost:8070`，无需手动处理跨域。

如需修改后端地址，编辑 `vite.config.ts` 中的 `server.proxy.target`。

## 项目结构

```
src/
├── api/          # 接口请求层
├── components/   # 公共组件
├── layouts/      # 布局组件
├── pages/        # 页面组件
│   ├── auth/     # 登录
│   ├── dashboard/# AI 助手
│   ├── system/   # 系统管理
│   ├── platform/ # 平台管理
│   └── log/      # 日志
├── store/        # 状态管理
└── types/        # 类型定义
```
