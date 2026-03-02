import React from 'react'
import ReactDOM from 'react-dom/client'
import { ConfigProvider, theme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
import App from './App'
import './index.css'

dayjs.locale('zh-cn')

const antdTheme = {
  token: {
    colorPrimary: '#6366f1',
    colorPrimaryHover: '#4f46e5',
    fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
    borderRadius: 8,
    fontSize: 14,
    colorBgContainer: '#ffffff',
    colorBgLayout: '#f8f9fc',
    boxShadow: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  },
  components: {
    Layout: {
      siderBg: '#ffffff',
      headerBg: '#ffffff',
      bodyBg: '#f8f9fc',
    },
    Menu: {
      itemBg: 'transparent',
      subMenuItemBg: 'transparent',
      itemSelectedBg: '#ede9fe',
      itemSelectedColor: '#6366f1',
      itemHoverBg: '#f3f4f6',
      itemHoverColor: '#111827',
    },
    Table: {
      headerBg: '#f9fafb',
      borderColor: '#e5e7eb',
    },
    Card: {
      borderRadiusLG: 10,
    },
    Modal: {
      borderRadiusLG: 12,
    },
  },
  algorithm: theme.defaultAlgorithm,
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <ConfigProvider locale={zhCN} theme={antdTheme}>
    <App />
  </ConfigProvider>,
)
