// ─── Common ───────────────────────────────────────────────────────────────────

export interface ApiResponse<T = unknown> {
  code: number
  data: T
  msg?: string
  message?: string
}

export interface PageResult<T> {
  pageData: T[]
  totalRows: number
  pageNum: number
  pageSize: number
}

export interface PageRequest {
  pageNum?: number
  pageSize?: number
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface CaptchaResponse {
  captchaId: string
  captchaImage: string
}

export interface LoginRequest {
  username: string
  password: string
  captchaId: string
  captcha: string
  tenantCode?: string
}

export interface LoginResponse {
  token: string
  userId: number
  username: string
  realName: string
  adminFlag: number
  tenantId?: number
  tenantCode?: string
}

export interface UserInfo extends LoginResponse {}

// ─── User ─────────────────────────────────────────────────────────────────────

export interface SysUser {
  id: number
  username: string
  realName: string
  email?: string
  phone?: string
  status: number
  adminFlag?: number
  tenantId?: number
  organizationId?: number
  createTime: string
  roles?: { id: number; roleName: string }[]
}

export interface UserSearchRequest extends PageRequest {
  username?: string
  realName?: string
  status?: number
  organizationId?: number
  tenantId?: number
  roleId?: number
}

export interface UserCreateRequest {
  username: string
  password: string
  realName: string
  email?: string
  phone?: string
  status?: number
  organizationId?: number
  roleIds?: string[]
}

export interface UserUpdateRequest {
  id: number
  realName: string
  email?: string
  phone?: string
  status?: number
  organizationId?: number
  roleIds?: string[]
}

// ─── Role ─────────────────────────────────────────────────────────────────────

export interface SysRole {
  id: number
  roleCode: string
  roleName: string
  description?: string
  status: number
  roleType?: number      // 1=平台角色 2=租户模板角色
  featureLevel?: number  // 1=基础版 2=标准版 3=企业版
  tenantId?: number
  createTime: string
}

export interface RoleSearchRequest extends PageRequest {
  roleName?: string
  roleCode?: string
  status?: number
  tenantId?: number
}

export interface RoleCreateRequest {
  roleCode: string        // 大写字母开头，只含大写字母/数字/下划线
  roleName: string
  roleType: number        // 1=平台角色 2=租户模板角色（必填，前端按 mode 自动注入）
  description?: string
  featureLevel?: number   // 1=基础版 2=标准版 3=企业版（可选）
  status: number
  menuIds?: string[]
}

export interface RoleUpdateRequest {
  id: number
  roleCode: string
  roleName: string
  roleType?: number
  description?: string
  featureLevel?: number
  status: number
  menuIds?: string[]
}

// ─── Menu ─────────────────────────────────────────────────────────────────────

export interface SysMenu {
  id: number
  parentId?: number
  menuName: string
  menuType: number // 1=目录 2=菜单 3=按钮
  path?: string
  icon?: string
  permission?: string
  sortOrder: number
  status: number
  tenantId?: number
  children?: SysMenu[]
}

export interface MenuCreateRequest {
  parentId?: number
  menuName: string
  menuType: number
  path?: string
  icon?: string
  permission?: string
  sortOrder?: number
  status?: number
}

export interface MenuUpdateRequest extends MenuCreateRequest {
  id: number
}

// ─── Organization ─────────────────────────────────────────────────────────────

export interface SysOrganization {
  id: number
  parentId?: number
  orgName: string
  orgCode: string
  leaderId?: number
  leaderName?: string
  sortOrder: number
  status: number
  tenantId?: number
  children?: SysOrganization[]
}

export interface OrgSearchRequest extends PageRequest {
  orgName?: string
  status?: number
  tenantId?: number
}

export interface OrgCreateRequest {
  parentId?: number
  orgName: string
  orgCode: string
  leaderId?: number
  sortOrder?: number
  status?: number
}

export interface OrgUpdateRequest extends OrgCreateRequest {
  id: number
}

// ─── Tenant ───────────────────────────────────────────────────────────────────

export interface SysTenant {
  id: number
  tenantCode: string
  tenantName: string    // 管理员登录账号
  realName?: string     // 租户名称
  contactPhone?: string
  contactEmail?: string
  address?: string
  description?: string
  status: number        // 0=待激活 1=正常 2=已禁用 3=已过期
  statusText?: string
  maxUsers?: number
  expiredAt?: string
  activatedAt?: string
  createTime: string
}

export interface TenantSearchRequest extends PageRequest {
  tenantCode?: string
  tenantName?: string
  status?: number
  contactPhone?: string
}

export interface TenantCreateRequest {
  tenantCode: string
  tenantName: string    // 管理员登录账号
  realName?: string     // 租户名称
  contactPhone?: string
  contactEmail?: string
  address?: string
  description?: string
  maxUsers?: number
  expiredAt?: string
  roleIds: number[]     // 授权给租户的平台角色ID列表（必填）
}

export interface TenantUpdateRequest {
  id: number
  realName?: string
  contactPhone?: string
  contactEmail?: string
  address?: string
  description?: string
  maxUsers?: number
  expiredAt?: string
}

// ─── Operation Log ────────────────────────────────────────────────────────────

export interface SysOperationLog {
  id: number
  userId: number
  username: string
  realName?: string
  operationDesc: string
  method?: string
  params?: string
  result?: string
  ip?: string
  duration?: number
  status?: number
  tenantId?: number
  createTime: string
}

export interface LogSearchRequest extends PageRequest {
  username?: string
  operationDesc?: string
  startTime?: string
  endTime?: string
}

// ─── Job (定时任务) ────────────────────────────────────────────────────────────

export interface SysJob {
  id: number
  jobName: string
  jobGroup: string
  handlerName: string
  cronExpression: string
  jobParams?: string
  status: number        // 0=禁用 1=启用
  remark?: string
  createTime: string
  updateTime?: string
}

export interface JobSearchRequest extends PageRequest {
  jobName?: string
  jobGroup?: string
  handlerName?: string
  status?: number
}

export interface JobCreateRequest {
  jobName: string
  jobGroup?: string
  handlerName: string
  cronExpression: string
  jobParams?: string
  status: number
  remark?: string
}

export interface JobUpdateRequest extends JobCreateRequest {
  id: number
}

// ─── JobLog (执行历史) ─────────────────────────────────────────────────────────

export interface SysJobLog {
  id: number
  jobId: number
  jobName: string
  handlerName: string
  triggerType: number   // 0=定时触发 1=手动触发
  startTime: string
  endTime?: string
  durationMs?: number
  status: number        // 0=失败 1=成功
  errorMsg?: string
  operatorId?: number
}

export interface JobLogSearchRequest extends PageRequest {
  jobId?: number
  triggerType?: number
  status?: number
  startTimeBegin?: string
  startTimeEnd?: string
}

// ─── FileConfig (存储配置) ─────────────────────────────────────────────────────

export type StorageType = 'local' | 'minio'

export interface SysFileConfig {
  id: number
  configName: string
  storageType: StorageType
  isActive: number           // 0=未激活 1=已激活
  config: string             // JSON 字符串，内含存储参数
  remark?: string
  createTime: string
  updateTime?: string
}

export interface SysFileConfigCreateRequest {
  configName: string
  storageType: StorageType
  config: string             // 序列化后的 JSON 字符串
  remark?: string
}

export interface SysFileConfigUpdateRequest {
  id: number
  configName?: string
  config?: string
  remark?: string
}

// 本地存储配置字段（config JSON 解析后的结构）
export interface LocalStorageConfig {
  basePath: string
  urlPrefix: string
}

// MinIO 存储配置字段（config JSON 解析后的结构）
export interface MinioStorageConfig {
  endpoint: string          // 内网地址，应用服务器上传用
  bucket: string
  accessKey: string
  secretKey: string
  publicUrl?: string        // 外网访问地址，为空时回退到 endpoint
  publicBucket?: boolean    // 默认 true
  presignedExpireSeconds?: number  // 默认 3600，仅私有桶生效
}

// ─── File (文件管理) ───────────────────────────────────────────────────────────

export interface SysFileDTO {
  id: number
  fileName: string       // 原始文件名
  fileKey: string        // 存储 key
  fileUrl: string        // 访问 URL
  fileSize: number       // 字节数
  contentType: string    // MIME 类型（如 image/png）
  storageType: string    // 'local' | 'minio'
  bizType: string        // 业务类型
  createTime: string
}

export interface FileSearchRequest extends PageRequest {
  bizType?: string
}

// ─── SysConfig (系统配置) ──────────────────────────────────────────────────────

export interface SysConfigDTO {
  id: number
  configKey: string
  configValue?: string
  configName: string
  configType?: number
  remark?: string
  updateBy?: string
  updateTime?: string
}

export interface SysConfigQueryParam extends PageRequest {
  configKey?: string
  configName?: string
  configType?: number
}

export interface SysConfigCreateRequest {
  configKey: string
  configValue?: string
  configName: string
  remark?: string
}

export interface SysConfigUpdateRequest {
  id: number
  configValue?: string
  configName?: string
  remark?: string
}

// ─── AI Provider Config ────────────────────────────────────────────────────────

export interface AiProviderConfig {
  id?: number
  configName: string
  provider: string           // 'ollama'
  chatModel: string
  embedModel: string
  baseUrl: string
  apiKey?: string
  isActive?: number          // 0=未激活 1=已激活
  config?: string
  remark?: string
  createTime?: string
  updateTime?: string
}

// ─── AI Catalog ────────────────────────────────────────────────────────────────

export interface AiTableCatalog {
  id?: number
  tableName: string
  displayName?: string
  description?: string
  isEnabled?: number         // 0=禁用 1=启用
  sortOrder?: number
}

export interface AiFieldCatalog {
  id?: number
  tableId?: number
  tableName?: string
  fieldName: string
  fieldType?: string
  displayName?: string
  description?: string
  isEnabled?: number
  sortOrder?: number
}

export interface AiTableCatalogDTO extends AiTableCatalog {
  fields?: AiFieldCatalog[]
}

// ─── AI Query ──────────────────────────────────────────────────────────────────

export interface AiQueryRequest {
  sessionId: string
  question: string
}

export interface AiTableData {
  columns: string[]
  rows: any[][]
}

export interface AiChartConfig {
  type: 'bar' | 'line' | 'pie' | 'none'
  xField: string
  yField: string
}

export interface AiQueryResponse {
  sessionId: string
  summary?: string
  table?: AiTableData | null
  chart?: AiChartConfig | null
}

// 会话（后端持久化）
export interface AiSessionDTO {
  id: number
  sessionId: string
  title: string
  createTime: string
  updateTime: string
}

// POST /system/ai/query 立即返回
export interface AiQueryTaskResponse {
  taskId: string
}

// GET /system/ai/query/result/{taskId} 轮询返回
export interface AiTaskResult {
  status: 'PENDING' | 'DONE' | 'FAILED'
  result?: AiQueryResponse
  errorMsg?: string
}

// GET /system/ai/conversation/{sessionId}?cursor=&size= 游标分页
export interface AiConversationItem {
  id: number
  role: 'user' | 'assistant'
  content: string
}

export interface AiConversationPageResult {
  messages: AiConversationItem[]
  hasMore: boolean
  nextCursor: number | null
}

// ─── 商品模块 ─────────────────────────────────────────────────────────────────

export interface BizProduct {
  id: number
  title: string
  subtitle?: string
  sku?: string
  price: number
  category?: string
  categoryDesc?: string
  locationList?: string[]
  coverFileId?: number
  coverFileUrl?: string
  introduction?: string
  commissionAmount: number
  enableCustomCommission: number
  promoterCommissionRate?: number
  closerCommissionRate?: number
  status: number
  statusDesc?: string
  createTime: string
  introImages?: ProductIntroImageDTO[]
}

export interface ProductIntroImageDTO {
  id: number
  fileId: number
  sortOrder: number
  fileUrl?: string
}

export interface ProductSearchRequest extends PageRequest {
  keyword?: string
  category?: string
  status?: number
}

export interface ProductCreateRequest {
  title: string
  subtitle?: string
  sku?: string
  commissionAmount: number
  price: number
  category?: string
  locationList?: string[]
  coverFileId?: number
  introduction?: string
  introImageFileIds?: number[]
  enableCustomCommission?: number
  promoterCommissionRate?: number
  closerCommissionRate?: number
}

export interface ProductUpdateRequest extends ProductCreateRequest {
  id: number
}

export interface FlowStepDTO {
  id: number
  productId: number
  title: string
  description?: string
  images: string[]   // 步骤图片 URL 列表
  requireSms: number
  sortOrder: number
  createTime: string
}

export interface FlowStepCreateRequest {
  productId: number
  title: string
  description?: string
  fileIds?: number[]   // 多图，不传=无图
  requireSms?: number
}

export interface FlowStepUpdateRequest {
  id: number
  title?: string
  description?: string
  fileIds?: number[]   // 不传=不改图；[]= 清空；有值=替换
  requireSms?: number
}

export interface SysRegion {
  id: number
  parentId: number
  name: string
  code?: string
  level: number
  sortOrder: number
}

// ─── CommissionConfig ─────────────────────────────────────────────────────────

export interface CommissionConfigDTO {
  closerRate: number
  promoterRate: number
  referralExpireDays: number
}

export interface CommissionRateSaveRequest {
  closerRate: number
  promoterRate: number
}

export interface CommissionReferralSaveRequest {
  referralExpireDays: number
}

// ─── Withdrawal ──────────────────────────────────────────────────────────────

export interface WithdrawalDTO {
  id: number
  salespersonId: number
  userId: number
  salespersonCode: string
  realName: string
  amount: number
  paymentMethod: number
  paymentMethodDesc: string   // @MyDict(type="withdrawal_payment_method") 自动生成
  status: number
  statusDesc: string          // @MyDict(type="withdrawal_status") 自动生成
  rejectReason?: string
  reviewerName?: string
  reviewedAt?: string
  createTime: string
}

export interface WithdrawalQueryParam extends PageRequest {
  keyword?: string
  status?: number
  paymentMethod?: number
}

export interface WithdrawalTrendDTO {
  date: string
  amount: number
}

export interface WithdrawalStatsDTO {
  todayApprovedAmount: number
  todayApprovedCount: number
  pendingAmount: number
  pendingCount: number
  trend: WithdrawalTrendDTO[]
}

export interface WithdrawalReviewRequest {
  ids: number[]
  rejectReason?: string
}

export interface WithdrawalApplyRequest {
  salespersonId: number
  amount: number
  paymentMethod?: number
}

// ─── Commission ──────────────────────────────────────────────────────────────

export interface CommissionOverviewDTO {
  totalCommission: number
  monthGrowthRate: number | null
  withdrawableCommission: number
  withdrawableRate: number | null
  pendingCommission: number
  withdrawnCommission: number
}

export interface CommissionTrendDTO {
  date: string
  commission: number
}

export interface CommissionRankingDTO {
  rank: number
  realName: string
  commission: number
}

export interface CommissionDetailDTO {
  orderNo: string
  salespersonName: string
  commissionType: number
  commissionTypeDesc: string    // @MyDict(type="commission_type") 编译期自动生成
  commissionAmount: number
  commissionStatus: number
  commissionStatusDesc: string  // @MyDict(type="commission_withdraw_status") 编译期自动生成
  createTime: string
}

export interface CommissionDetailQueryParam extends PageRequest {
  salespersonName?: string
  orderNo?: string
  commissionType?: number
  commissionStatus?: number
}

// ─── Salesperson ─────────────────────────────────────────────────────────────

export interface SalespersonDTO {
  id: number
  salespersonCode: string
  realName: string
  phone: string
  wechatOpenid?: string
  status: number
  statusDesc: string              // @MyDict(type="salesperson_status") 编译期自动生成
  promoterSalespersonId?: number
  promoterName?: string
  totalCommission: number
  withdrawnCommission: number
  pendingCommission: number
  createTime: string
}

export interface SalespersonQueryParam extends PageRequest {
  keyword?: string
  promoterSalespersonId?: number
  status?: number
}

export interface SalespersonCreateRequest {
  realName: string
  phone?: string
  wechatOpenid?: string
  promoterSalespersonId?: number
}

export interface SalespersonUpdateRequest {
  id: number
  promoterSalespersonId?: number
}

export interface SalespersonStatsDTO {
  totalCount: number
  activeCount: number
  activeRate: number
  countGrowthRate: number
  avgCommission: number
  commissionGrowthRate: number
}

// ─── Customer ────────────────────────────────────────────────────────────────

export interface CustomerDTO {
  id: number
  realName: string
  phone: string
  level: string
  levelDesc: string   // @MyDict(type="customer_level") 编译期自动生成
  salespersonId?: number
  salespersonName?: string
  createTime: string
}

export interface CustomerQueryParam extends PageRequest {
  realName?: string
  phone?: string
  startTime?: string
  endTime?: string
}

export interface CustomerCreateRequest {
  realName: string
  phone: string
  level?: string
  salespersonId?: number
}

export interface CustomerUpdateRequest {
  id: number
  realName?: string
  phone?: string
  level?: string
  salespersonId?: number
}

export interface CustomerStatsDTO {
  monthCount: number
  growthRate: number
}

// ─── Order ────────────────────────────────────────────────────────────────────

export interface BizOrder {
  id: number
  orderNo: string
  productId: number
  productTitle: string
  customerName: string
  customerPhone: string
  amount: number
  closerUserId: number
  closerUserName: string
  closerCommissionRate: number
  closerCommission: number
  promoterUserId?: number
  promoterUserName?: string
  promoterCommissionRate?: number
  promoterCommission?: number
  totalCommission: number
  commissionStatus: number
  commissionStatusDesc?: string
  createTime: string
}

export interface OrderQueryParam extends PageRequest {
  keyword?: string
  productId?: number
  closerUserId?: number
  commissionStatus?: number
  startTime?: string
  endTime?: string
}

export interface OrderStatsDTO {
  todayCount: number
  todaySales: number
  pendingCommission: number
}
