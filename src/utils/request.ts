import axios, { AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { message } from 'antd'
import type { ApiResponse } from '@/types'

const request = axios.create({
  baseURL: '/api',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// ─── Request interceptor: inject JWT ─────────────────────────────────────────
request.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error),
)

// ─── Response interceptor: unwrap data / handle errors ───────────────────────
request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    const { data } = response

    // If the backend wraps with {code, data, message}
    if (data && typeof data === 'object' && 'code' in data) {
      if (data.code === 200 || data.code === 0) {
        // Auto-show backend success message for mutations (exclude search/query endpoints)
        const method = response.config.method?.toLowerCase()
        const url = response.config.url ?? ''
        const isMutation = method === 'post' || method === 'put' || method === 'delete'
        const isQuery = /\/(search|login|captcha|query)($|\/)/.test(url)
        if (isMutation && !isQuery && (data as any).msg) {
          message.success((data as any).msg)
        }
        return data.data as any
      }
      // Business error — 兼容 msg / message 两种字段名
      const errMsg = (data as any).msg || (data as any).message || '请求失败'
      message.error(errMsg)
      return Promise.reject(new Error(errMsg))
    }

    // Raw data (e.g., captcha image blob)
    return data as any
  },
  (error) => {
    const status = error.response?.status

    if (status === 401) {
      message.error('登录已过期，请重新登录')
      localStorage.removeItem('token')
      localStorage.removeItem('userInfo')
      window.location.href = '/login'
      return Promise.reject(error)
    }

    if (status === 403) {
      message.error('您没有权限执行此操作')
      return Promise.reject(error)
    }

    // 友好错误提示映射
    const friendlyMessages: Record<number, string> = {
      400: '请求参数有误，请检查后重试',
      404: '请求的资源不存在',
      500: '服务器开小差了，请稍后重试',
      502: '服务暂时不可用，请稍后重试',
      503: '服务维护中，请稍后重试',
      504: '服务器响应超时，请稍后重试',
    }

    let msg: string
    if (status && friendlyMessages[status]) {
      msg = friendlyMessages[status]
    } else if (!error.response) {
      // 网络层错误（后端未启动、断网等）
      msg = '无法连接到服务器，请检查网络或联系管理员'
    } else {
      msg = error.response?.data?.message || '操作失败，请稍后重试'
    }

    message.error(msg)
    return Promise.reject(error)
  },
)

export default request
