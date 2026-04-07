import type { SysMenu } from '@/types'

/**
 * 从后端菜单树中找到第一个可导航的路径（menuType !== 3 且有 path 的叶节点）
 */
export function getFirstMenuPath(menus: SysMenu[]): string | null {
  for (const m of menus) {
    if (m.status !== 1) continue
    if (m.menuType === 3) continue  // 跳过按钮权限项
    if (m.children?.length) {
      const child = getFirstMenuPath(m.children)
      if (child) return child
    } else if (m.path) {
      return m.path
    }
  }
  return null
}
