import { useState, useRef, useEffect, useCallback } from 'react'
import { Button, Input, Table, message as antMessage, Spin } from 'antd'
import {
  SendOutlined, PlusOutlined, RobotOutlined, DeleteOutlined,
  BarChartOutlined, TableOutlined, ThunderboltOutlined,
  MessageOutlined, StopOutlined, HistoryOutlined,
} from '@ant-design/icons'
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, Legend,
} from 'recharts'
import dayjs from 'dayjs'
import { aiApi } from '@/api/ai'
import type { AiQueryResponse, AiTableData, AiChartConfig, AiSessionDTO } from '@/types'

// ─── Local types ───────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  response?: AiQueryResponse  // 仅本次会话内的新消息有完整结构化数据
  loading?: boolean
}

// ─── Constants ─────────────────────────────────────────────────────────────────

const CHART_COLORS = ['#6366f1', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#14b8a6']
const EXAMPLE_PROMPTS = [
  { icon: '👥', text: '查询本月新增用户数量' },
  { icon: '🏢', text: '统计各租户的用户数量分布' },
  { icon: '📋', text: '查询最近7天的操作日志数量趋势' },
  { icon: '🔐', text: '列出所有启用的角色及权限数量' },
]

function genId() { return crypto.randomUUID() }

// ─── Chart ─────────────────────────────────────────────────────────────────────

function AiChart({ table, chart }: { table: AiTableData; chart: AiChartConfig }) {
  if (chart.type === 'none' || !chart.xField || !chart.yField || !table.rows.length) return null
  const xi = table.columns.indexOf(chart.xField)
  const yi = table.columns.indexOf(chart.yField)
  if (xi === -1 || yi === -1) return null

  const data = table.rows.map(row => ({
    [chart.xField]: String(row[xi] ?? ''),
    [chart.yField]: Number(row[yi] ?? 0),
  }))

  const commonProps = {
    data,
    margin: { top: 8, right: 20, left: 0, bottom: 4 },
  }
  const axisStyle = { tick: { fontSize: 12, fill: '#9ca3af' } }
  const tooltipStyle = { contentStyle: { borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 13 } }

  if (chart.type === 'pie') {
    return (
      <ResponsiveContainer width="100%" height={260}>
        <PieChart>
          <Pie
            data={data} dataKey={chart.yField} nameKey={chart.xField}
            cx="50%" cy="50%" outerRadius={100} paddingAngle={2}
            label={({ name, percent }: { name?: string; percent?: number }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
          >
            {data.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
          </Pie>
          <ReTooltip {...tooltipStyle} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    )
  }

  if (chart.type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={240}>
        <LineChart {...commonProps}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey={chart.xField} {...axisStyle} />
          <YAxis {...axisStyle} />
          <ReTooltip {...tooltipStyle} />
          <Line
            type="monotone" dataKey={chart.yField}
            stroke="#6366f1" strokeWidth={2.5}
            dot={{ r: 4, fill: '#6366f1' }} activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart {...commonProps}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
        <XAxis dataKey={chart.xField} {...axisStyle} />
        <YAxis {...axisStyle} />
        <ReTooltip {...tooltipStyle} cursor={{ fill: 'rgba(99,102,241,0.05)' }} />
        <Bar dataKey={chart.yField} fill="#6366f1" radius={[4, 4, 0, 0]} maxBarSize={48} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// ─── AI Avatar ─────────────────────────────────────────────────────────────────

function AiAvatar() {
  return (
    <div style={{
      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
      background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: '#fff', fontSize: 14,
      boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
    }}>
      <RobotOutlined />
    </div>
  )
}

// ─── Assistant message card ─────────────────────────────────────────────────────

function AssistantCard({ msg }: { msg: ChatMessage }) {
  const [activeTab, setActiveTab] = useState<'table' | 'chart'>('table')
  const r = msg.response

  const bubbleStyle: React.CSSProperties = {
    background: '#fff',
    border: '1px solid #e5e7eb',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
  }

  if (msg.loading) {
    return (
      <div style={{ display: 'flex', gap: 12, marginBottom: 24 }}>
        <AiAvatar />
        <div style={{ ...bubbleStyle, padding: '14px 18px' }}>
          <div className="ai-typing">
            <span /><span /><span />
          </div>
        </div>
      </div>
    )
  }

  const hasData = r && (r.table?.rows.length ?? 0) > 0
  const hasChart = r && r.chart != null && r.chart.type !== 'none'
    && r.table != null
    && r.table.columns.includes(r.chart.xField)
    && r.table.columns.includes(r.chart.yField)

  return (
    <div style={{ display: 'flex', gap: 12, marginBottom: 28 }}>
      <AiAvatar />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...bubbleStyle, overflow: 'hidden' }}>
          {/* Summary */}
          <div style={{ padding: '14px 18px', borderBottom: hasData ? '1px solid #f3f4f6' : 'none' }}>
            <p style={{ margin: 0, fontSize: 14, lineHeight: 1.75, color: '#374151' }}>
              {r?.summary || msg.content}
            </p>
          </div>

          {/* Tab bar */}
          {hasData && hasChart && (
            <div style={{ display: 'flex', borderBottom: '1px solid #f3f4f6', padding: '0 4px' }}>
              {(['table', 'chart'] as const).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  style={{
                    background: 'none', border: 'none', padding: '10px 14px', cursor: 'pointer',
                    fontSize: 13, fontWeight: 500,
                    color: activeTab === tab ? '#6366f1' : '#9ca3af',
                    borderBottom: activeTab === tab ? '2px solid #6366f1' : '2px solid transparent',
                    transition: 'all 0.15s', marginBottom: -1,
                  }}
                >
                  {tab === 'table'
                    ? <><TableOutlined style={{ marginRight: 6 }} />数据表格</>
                    : <><BarChartOutlined style={{ marginRight: 6 }} />图表</>
                  }
                </button>
              ))}
            </div>
          )}

          {/* Table */}
          {hasData && activeTab === 'table' && r?.table && (
            <Table
              size="small"
              dataSource={r.table.rows.map((row, i) => {
                const obj: Record<string, any> = { _key: i }
                r.table!.columns.forEach((col, ci) => { obj[col] = row[ci] })
                return obj
              })}
              columns={r.table.columns.map(col => ({
                title: col,
                dataIndex: col,
                key: col,
                ellipsis: true,
                render: (v: any) =>
                  v === null || v === undefined
                    ? <span style={{ color: '#d1d5db' }}>—</span>
                    : String(v),
              }))}
              rowKey="_key"
              pagination={r.table.rows.length > 10 ? { pageSize: 10, size: 'small' } : false}
              style={{ padding: '4px 0' }}
            />
          )}

          {/* Chart */}
          {hasData && activeTab === 'chart' && r?.table && r.chart != null && r.chart.type !== 'none' && (
            <div style={{ padding: '16px 16px 8px' }}>
              <AiChart table={r.table} chart={r.chart} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [sessions, setSessions] = useState<AiSessionDTO[]>([])
  const [loadingSessions, setLoadingSessions] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)   // sessionId (string)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loadingMessages, setLoadingMessages] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [hasMore, setHasMore] = useState(false)
  const [cursorId, setCursorId] = useState<number | null>(null)   // 当前已加载的最旧消息 id
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const abortRef = useRef<(() => void) | null>(null)
  const skipFetchRef = useRef(false)  // sendMessage 内新建会话时跳过 fetchMessages

  const activeSession = sessions.find(s => s.sessionId === activeId) ?? null

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  // 初始加载会话列表
  useEffect(() => { fetchSessions() }, [])

  // 切换会话时加载历史消息（sendMessage 内新建会话时跳过，避免清空乐观消息）
  useEffect(() => {
    if (!activeId) { setMessages([]); return }
    if (skipFetchRef.current) { skipFetchRef.current = false; return }
    fetchMessages(activeId)
  }, [activeId])

  const fetchSessions = async () => {
    setLoadingSessions(true)
    try {
      const list = await aiApi.listSessions()
      setSessions(list)
    } catch { /* handled */ } finally {
      setLoadingSessions(false)
    }
  }

  const fetchMessages = async (sessionId: string) => {
    setLoadingMessages(true)
    setMessages([])
    setHasMore(false)
    setCursorId(null)
    try {
      const res = await aiApi.historyPage(sessionId)
      setMessages(res.messages.map(conv => ({
        id: String(conv.id),
        role: conv.role,
        content: conv.content,
      })))
      setHasMore(res.hasMore)
      setCursorId(res.nextCursor)
    } catch { /* handled */ } finally {
      setLoadingMessages(false)
    }
  }

  const loadOlderMessages = useCallback(async () => {
    if (!activeId || cursorId === null || loadingMore) return
    setLoadingMore(true)
    try {
      const res = await aiApi.historyPage(activeId, cursorId)
      const older = res.messages.map(conv => ({
        id: String(conv.id),
        role: conv.role,
        content: conv.content,
      }))
      setMessages(prev => [...older, ...prev])
      setHasMore(res.hasMore)
      setCursorId(res.nextCursor)
    } catch { /* handled */ } finally {
      setLoadingMore(false)
    }
  }, [activeId, cursorId, loadingMore])

  const createSession = useCallback(async () => {
    try {
      const session = await aiApi.createSession()
      setSessions(prev => [session, ...prev])
      setActiveId(session.sessionId)
    } catch { /* handled */ }
  }, [])

  const deleteSession = useCallback(async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    try {
      await aiApi.deleteSession(sessionId)
      setSessions(prev => {
        const remaining = prev.filter(s => s.sessionId !== sessionId)
        if (activeId === sessionId) {
          setActiveId(remaining.length > 0 ? remaining[0].sessionId : null)
        }
        return remaining
      })
    } catch { /* handled */ }
  }, [activeId])

  const selectSession = useCallback((sessionId: string) => {
    if (activeId === sessionId) return
    abortRef.current?.()   // 停止当前进行中的请求
    setActiveId(sessionId)
  }, [activeId])

  const sendMessage = useCallback(async () => {
    const q = input.trim()
    if (!q || sending) return

    let sid = activeId

    // 若无会话，先创建（skipFetchRef 阻止 useEffect 触发 fetchMessages 覆盖乐观消息）
    if (!sid) {
      try {
        const session = await aiApi.createSession()
        skipFetchRef.current = true
        setSessions(prev => [session, ...prev])
        setActiveId(session.sessionId)
        sid = session.sessionId
      } catch { return }
    }

    const userMsg: ChatMessage = { id: genId(), role: 'user', content: q }
    const loadingMsg: ChatMessage = { id: genId(), role: 'assistant', content: '', loading: true }

    setMessages(prev => [...prev, userMsg, loadingMsg])
    setInput('')
    setSending(true)
    const currentSid = sid

    try {
      // Step 1: 提交任务
      const { taskId } = await aiApi.query({ sessionId: currentSid, question: q })

      // Step 2: 轮询结果
      const raw = await new Promise<AiQueryResponse>((resolve, reject) => {
        let stopped = false

        const interval = setInterval(async () => {
          if (stopped) return
          try {
            const res = await aiApi.queryResult(taskId)
            if (res.status === 'DONE' && res.result) {
              clearInterval(interval)
              abortRef.current = null
              resolve(res.result)
            } else if (res.status === 'FAILED') {
              clearInterval(interval)
              abortRef.current = null
              reject(new Error(res.errorMsg || '查询失败'))
            }
          } catch (err) {
            clearInterval(interval)
            abortRef.current = null
            reject(err)
          }
        }, 2000)

        abortRef.current = () => {
          stopped = true
          clearInterval(interval)
          abortRef.current = null
          reject(new Error('ERR_CANCELED'))
        }
      })

      const res: AiQueryResponse = {
        ...raw,
        summary: raw.summary ?? '',
        table: raw.table ?? { columns: [], rows: [] },
        chart: raw.chart ?? null,
      }

      setMessages(prev => prev.map(m =>
        m.id === loadingMsg.id
          ? { id: m.id, role: 'assistant' as const, content: res.summary!, response: res }
          : m
      ))

      // 刷新会话列表（后端 autoTitle 已更新标题和 updateTime）
      fetchSessions()
    } catch (err: any) {
      setMessages(prev => prev.filter(m => m.id !== loadingMsg.id))
      if (err?.message !== 'ERR_CANCELED') {
        antMessage.error(err?.message || '查询失败，请稍后重试')
      }
    } finally {
      setSending(false)
      abortRef.current = null
    }
  }, [input, sending, activeId])

  const stopMessage = useCallback(() => { abortRef.current?.() }, [])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <div style={{
      display: 'flex',
      height: 'calc(100vh - 100px)',
      margin: '-20px -24px -24px',
      overflow: 'hidden',
      background: '#fff',
    }}>
      {/* ── Session sidebar ──────────────────────────────────────────────── */}
      <div style={{
        width: 256, borderRight: '1px solid #e5e7eb',
        display: 'flex', flexDirection: 'column',
        background: '#fafafa', flexShrink: 0,
      }}>
        {/* Header */}
        <div style={{ padding: '16px 14px 12px', borderBottom: '1px solid #f0f0f0' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 12 }}>
            <div style={{
              width: 30, height: 30, borderRadius: 9,
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 14, flexShrink: 0,
              boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
            }}>
              <ThunderboltOutlined />
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#111827', lineHeight: 1.2 }}>AI 数据助手</div>
              <div style={{ fontSize: 11, color: '#9ca3af', letterSpacing: '0.02em' }}>Data Intelligence</div>
            </div>
          </div>
          <Button
            block
            icon={<PlusOutlined />}
            onClick={createSession}
            style={{
              background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
              border: 'none', color: '#fff', borderRadius: 8,
              fontWeight: 500, height: 34, fontSize: 13,
              boxShadow: '0 2px 8px rgba(99,102,241,0.25)',
            }}
          >
            新建对话
          </Button>
        </div>

        {/* Session list */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '8px 8px' }}>
          {loadingSessions ? (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 40 }}>
              <Spin size="small" />
            </div>
          ) : sessions.length === 0 ? (
            <div style={{ textAlign: 'center', color: '#d1d5db', fontSize: 12, marginTop: 48 }}>
              <MessageOutlined style={{ fontSize: 24, marginBottom: 8, display: 'block' }} />
              暂无对话记录
            </div>
          ) : (
            sessions.map(s => (
              <div
                key={s.sessionId}
                onClick={() => selectSession(s.sessionId)}
                className="session-item"
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  cursor: 'pointer',
                  background: activeId === s.sessionId ? '#ede9fe' : 'transparent',
                  border: activeId === s.sessionId ? '1px solid rgba(99,102,241,0.2)' : '1px solid transparent',
                  marginBottom: 2,
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  transition: 'all 0.15s',
                  userSelect: 'none',
                }}
              >
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontSize: 13, fontWeight: 500,
                    color: activeId === s.sessionId ? '#4f46e5' : '#374151',
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    lineHeight: 1.4,
                  }}>
                    {s.title || '新对话'}
                  </div>
                  <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>
                    {dayjs(s.updateTime).format('MM/DD HH:mm')}
                  </div>
                </div>
                <button
                  onClick={(e) => deleteSession(s.sessionId, e)}
                  className="session-delete-btn"
                  style={{
                    background: 'none', border: 'none', cursor: 'pointer',
                    color: '#d1d5db', padding: '3px 5px', borderRadius: 5,
                    fontSize: 12, opacity: 0, transition: 'all 0.15s', flexShrink: 0,
                  }}
                >
                  <DeleteOutlined />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Chat area ────────────────────────────────────────────────────── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: '#f8f9fc', minWidth: 0 }}>
        {/* Messages */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 36px' }}>
          {loadingMessages ? (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 60 }}>
              <Spin />
            </div>
          ) : !activeSession || messages.length === 0 ? (
            /* Empty state */
            <div style={{ maxWidth: 580, margin: '56px auto 0', textAlign: 'center' }}>
              <div style={{
                width: 68, height: 68, borderRadius: 22, margin: '0 auto 20px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 30, color: '#fff',
                boxShadow: '0 8px 32px rgba(99,102,241,0.3)',
              }}>
                <RobotOutlined />
              </div>
              <h2 style={{
                margin: '0 0 8px', fontSize: 22, fontWeight: 700,
                color: '#111827', letterSpacing: '-0.03em',
              }}>
                Ask anything about your data
              </h2>
              <p style={{ color: '#9ca3af', fontSize: 14, lineHeight: 1.6, margin: '0 0 32px' }}>
                用自然语言提问，AI 自动生成 SQL 并返回结构化数据与图表
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, textAlign: 'left' }}>
                {EXAMPLE_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => setInput(p.text)}
                    className="example-prompt-btn"
                    style={{
                      background: '#fff', border: '1px solid #e5e7eb', borderRadius: 12,
                      padding: '12px 14px', cursor: 'pointer', textAlign: 'left',
                      transition: 'all 0.15s', fontSize: 13, color: '#374151',
                      display: 'flex', alignItems: 'flex-start', gap: 10,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                    }}
                  >
                    <span style={{ fontSize: 18, lineHeight: 1, flexShrink: 0 }}>{p.icon}</span>
                    <span style={{ lineHeight: 1.5 }}>{p.text}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ maxWidth: 860, margin: '0 auto' }}>
              {/* 加载更多历史消息 */}
              {hasMore && (
                <div style={{ textAlign: 'center', marginBottom: 20 }}>
                  <Button
                    size="small"
                    icon={<HistoryOutlined />}
                    loading={loadingMore}
                    onClick={loadOlderMessages}
                    style={{
                      color: '#9ca3af', borderColor: '#e5e7eb',
                      fontSize: 12, borderRadius: 20,
                    }}
                  >
                    加载更多历史消息
                  </Button>
                </div>
              )}
              {messages.map(msg =>
                msg.role === 'user' ? (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 24 }}>
                    <div style={{
                      maxWidth: '68%',
                      background: 'linear-gradient(135deg, #6366f1, #7c3aed)',
                      color: '#fff', borderRadius: 16, borderBottomRightRadius: 4,
                      padding: '12px 16px', fontSize: 14, lineHeight: 1.65,
                      boxShadow: '0 2px 12px rgba(99,102,241,0.25)',
                    }}>
                      {msg.content}
                    </div>
                  </div>
                ) : (
                  <AssistantCard key={msg.id} msg={msg} />
                )
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div style={{
          padding: '14px 36px 20px',
          borderTop: '1px solid #e5e7eb',
          background: '#fff',
        }}>
          <div style={{ maxWidth: 860, margin: '0 auto', position: 'relative' }}>
            <Input.TextArea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="输入问题，按 Enter 发送，Shift+Enter 换行..."
              autoSize={{ minRows: 1, maxRows: 5 }}
              style={{
                borderRadius: 12, paddingRight: 52, paddingTop: 12, paddingBottom: 12,
                fontSize: 14, border: '1px solid #e5e7eb', resize: 'none',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)', lineHeight: 1.6,
              }}
              disabled={sending}
            />
            {sending ? (
              <button
                onClick={stopMessage}
                className="stop-btn"
                style={{
                  position: 'absolute', right: 10, bottom: 10,
                  width: 34, height: 34, borderRadius: 8, border: 'none',
                  background: '#fef2f2', color: '#ef4444',
                  cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, transition: 'all 0.15s',
                  boxShadow: '0 2px 8px rgba(239,68,68,0.2)',
                }}
              >
                <StopOutlined />
              </button>
            ) : (
              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                className="send-btn"
                style={{
                  position: 'absolute', right: 10, bottom: 10,
                  width: 34, height: 34, borderRadius: 8, border: 'none',
                  background: !input.trim() ? '#e5e7eb' : 'linear-gradient(135deg, #6366f1, #7c3aed)',
                  color: !input.trim() ? '#9ca3af' : '#fff',
                  cursor: !input.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 14, transition: 'all 0.15s',
                  boxShadow: !input.trim() ? 'none' : '0 2px 8px rgba(99,102,241,0.3)',
                }}
              >
                <SendOutlined />
              </button>
            )}
          </div>
          <div style={{ maxWidth: 860, margin: '8px auto 0', textAlign: 'center', color: '#d1d5db', fontSize: 11 }}>
            AI 生成的结果仅供参考，请结合实际情况判断
          </div>
        </div>
      </div>

      <style>{`
        .session-item:hover { background: #f3f4f6 !important; border-color: transparent !important; }
        .session-item:hover .session-delete-btn { opacity: 1 !important; }
        .session-delete-btn:hover { color: #ef4444 !important; background: rgba(239,68,68,0.08) !important; }
        .example-prompt-btn:hover {
          border-color: #c4b5fd !important;
          background: #faf5ff !important;
          box-shadow: 0 4px 12px rgba(99,102,241,0.1) !important;
        }
        .ai-typing { display: flex; gap: 5px; align-items: center; padding: 4px 0; }
        .ai-typing span {
          width: 7px; height: 7px; border-radius: 50%;
          background: #6366f1;
          animation: ai-bounce 1.2s infinite;
        }
        .ai-typing span:nth-child(2) { animation-delay: 0.2s; }
        .ai-typing span:nth-child(3) { animation-delay: 0.4s; }
        @keyframes ai-bounce {
          0%, 60%, 100% { transform: translateY(0); opacity: 0.35; }
          30% { transform: translateY(-7px); opacity: 1; }
        }
      `}</style>
    </div>
  )
}
