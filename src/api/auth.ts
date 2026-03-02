import request from '@/utils/request'
import type { CaptchaResponse, LoginRequest, LoginResponse, SysMenu } from '@/types'

export const authApi = {
  getCaptcha: (): Promise<CaptchaResponse> => request.get('/auth/captcha'),

  login: (data: LoginRequest): Promise<LoginResponse> => request.post('/auth/login', data),

  getUserMenus: (): Promise<SysMenu[]> => request.get('/system/menu/user-menus'),
}
