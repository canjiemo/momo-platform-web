import { useState, useEffect } from 'react'
import {
  Button, Table, Switch, Input, Modal, message, Spin, Tag, Tooltip, Empty,
} from 'antd'
import type { TableRowSelection } from 'antd/es/table/interface'
import {
  ScanOutlined, SyncOutlined, EditOutlined, CheckOutlined, CloseOutlined,
  DatabaseOutlined, TableOutlined, ReloadOutlined,
} from '@ant-design/icons'
import { aiApi } from '@/api/ai'
import type { AiTableCatalogDTO, AiFieldCatalog, AiTableCatalog } from '@/types'

export default function AiCatalogPage() {
  const [tables, setTables] = useState<AiTableCatalogDTO[]>([])
  const [fields, setFields] = useState<AiFieldCatalog[]>([])
  const [selectedTable, setSelectedTable] = useState<AiTableCatalogDTO | null>(null)
  const [checkedKeys, setCheckedKeys] = useState<number[]>([])   // 多选刷新勾选的 tableId
  const [loadingTables, setLoadingTables] = useState(true)
  const [loadingFields, setLoadingFields] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [syncing, setSyncing] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [scanResult, setScanResult] = useState<AiTableCatalogDTO[]>([])
  const [scanModalOpen, setScanModalOpen] = useState(false)
  const [savingIds, setSavingIds] = useState<Set<string>>(new Set())
  const [editingField, setEditingField] = useState<{
    id: number | string; field: 'displayName' | 'description'; value: string
  } | null>(null)

  const loadTables = async () => {
    try {
      const list = await aiApi.listTables()
      setTables(list)
    } catch {
      message.error('加载表目录失败')
    } finally {
      setLoadingTables(false)
    }
  }

  const loadFields = async (table: AiTableCatalogDTO) => {
    if (!table.id) return
    setLoadingFields(true)
    setFields([])
    try {
      const list = await aiApi.listFields(table.id)
      setFields(list)
    } catch {
      message.error('加载字段列表失败')
    } finally {
      setLoadingFields(false)
    }
  }

  useEffect(() => { loadTables() }, [])

  const handleSelectTable = (t: AiTableCatalogDTO) => {
    setSelectedTable(t)
    loadFields(t)
    setEditingField(null)
  }

  const handleTableEnable = async (t: AiTableCatalogDTO, isEnabled: number) => {
    try {
      await aiApi.saveTable({ id: t.id, tableName: t.tableName, isEnabled })
      setTables(prev => prev.map(x => x.id === t.id ? { ...x, isEnabled } : x))
    } catch { /* handled */ }
  }

  const handleFieldEnable = async (f: AiFieldCatalog, isEnabled: number) => {
    try {
      await aiApi.saveField({ ...f, isEnabled })
      setFields(prev => prev.map(x => x.id === f.id ? { ...x, isEnabled } : x))
    } catch { /* handled */ }
  }

  const saveFieldInline = async (f: AiFieldCatalog, patch: Partial<AiFieldCatalog>) => {
    const key = String(f.id ?? f.fieldName)
    setSavingIds(prev => new Set(prev).add(key))
    try {
      const updated = { ...f, ...patch }
      await aiApi.saveField(updated)
      setFields(prev => prev.map(x => x.id === f.id ? updated : x))
      setEditingField(null)
    } catch { /* handled */ } finally {
      setSavingIds(prev => { const s = new Set(prev); s.delete(key); return s })
    }
  }

  // 刷新字段结构：勾选了则只刷新勾选的，否则刷新全部
  const handleRefreshFields = async () => {
    const ids = checkedKeys.length > 0
      ? checkedKeys
      : tables.map(t => t.id!).filter(Boolean)

    if (ids.length === 0) {
      message.warning('暂无可刷新的表')
      return
    }

    setRefreshing(true)
    try {
      const res = await aiApi.refreshFields(ids)
      const scope = checkedKeys.length > 0
        ? `已选 ${checkedKeys.length} 张表`
        : `全部 ${ids.length} 张表`
      message.success(`刷新完成（${scope}），新增字段 ${res.added} 个`)
      setCheckedKeys([])
      // 若当前有选中的表，刷新其字段列表
      if (selectedTable?.id && ids.includes(selectedTable.id)) {
        loadFields(selectedTable)
      }
    } catch { /* handled */ } finally {
      setRefreshing(false)
    }
  }

  const handleScan = async () => {
    setScanning(true)
    try {
      const result = await aiApi.scanDatabase()
      setScanResult(result)
      setScanModalOpen(true)
    } catch {
      message.error('扫描失败')
    } finally {
      setScanning(false)
    }
  }

  const handleSyncVectors = async () => {
    setSyncing(true)
    try {
      await aiApi.syncVectors()
      message.success('向量同步完成')
    } catch { /* handled */ } finally {
      setSyncing(false)
    }
  }

  const handleSaveScanTable = async (t: AiTableCatalogDTO) => {
    const key = `scan-${t.tableName}`
    setSavingIds(prev => new Set(prev).add(key))
    try {
      await aiApi.saveTable({ id: t.id, tableName: t.tableName, displayName: t.displayName, isEnabled: 1 })
      message.success(`已保存「${t.tableName}」`)
      setScanResult(prev => prev.map(x =>
        x.tableName === t.tableName ? { ...x, id: -1 } : x
      ))
      loadTables()
    } catch { /* handled */ } finally {
      setSavingIds(prev => { const s = new Set(prev); s.delete(key); return s })
    }
  }

  // ── Row selection (checkbox) ─────────────────────────────────────────────────

  const rowSelection: TableRowSelection<AiTableCatalogDTO> = {
    selectedRowKeys: checkedKeys,
    onChange: keys => setCheckedKeys(keys as number[]),
    columnWidth: 36,
  }

  // ── Table columns ────────────────────────────────────────────────────────────

  const tableColumns = [
    {
      title: '表名',
      dataIndex: 'tableName',
      key: 'tableName',
      render: (v: string, record: AiTableCatalogDTO) => (
        <div>
          <div style={{
            fontFamily: 'Consolas, monospace', fontSize: 13, fontWeight: 600,
            color: selectedTable?.id === record.id ? '#6366f1' : '#374151',
          }}>
            {v}
          </div>
          {record.description && (
            <div style={{ fontSize: 11, color: '#9ca3af', marginTop: 2 }}>{record.description}</div>
          )}
        </div>
      ),
    },
    {
      title: '启用',
      key: 'isEnabled',
      width: 74,
      render: (_: any, record: AiTableCatalogDTO) => (
        <div onClick={e => e.stopPropagation()}>
          <Switch
            size="small"
            checked={record.isEnabled === 1}
            onChange={checked => handleTableEnable(record, checked ? 1 : 0)}
          />
        </div>
      ),
    },
  ]

  const fieldColumns = [
    {
      title: '字段',
      key: 'fieldName',
      width: 140,
      render: (_: any, f: AiFieldCatalog) => (
        <div>
          <div style={{ fontFamily: 'Consolas, monospace', fontSize: 12, fontWeight: 600, color: '#374151' }}>
            {f.fieldName}
          </div>
          <Tag color="default" style={{ marginTop: 3, fontSize: 10, borderRadius: 4 }}>
            {f.fieldType}
          </Tag>
        </div>
      ),
    },
    {
      title: '显示名称',
      key: 'displayName',
      width: 140,
      render: (_: any, f: AiFieldCatalog) => {
        const isEditing = editingField?.id === f.id && editingField?.field === 'displayName'
        if (isEditing && editingField) {
          return (
            <Input
              size="small" autoFocus defaultValue={editingField.value}
              onPressEnter={e => saveFieldInline(f, { displayName: (e.target as HTMLInputElement).value })}
              onBlur={e => saveFieldInline(f, { displayName: e.target.value })}
              suffix={<CloseOutlined style={{ fontSize: 10, color: '#9ca3af', cursor: 'pointer' }} onClick={() => setEditingField(null)} />}
              style={{ borderRadius: 6, fontSize: 12 }}
            />
          )
        }
        return (
          <div className="editable-cell" onClick={() => setEditingField({ id: f.id!, field: 'displayName', value: f.displayName || '' })}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, minHeight: 22 }}>
            <span style={{ fontSize: 12, color: f.displayName ? '#374151' : '#d1d5db' }}>
              {f.displayName || '点击设置'}
            </span>
            <EditOutlined className="edit-icon" style={{ fontSize: 10, color: '#d1d5db', opacity: 0 }} />
          </div>
        )
      },
    },
    {
      title: '描述（向量化）',
      key: 'description',
      render: (_: any, f: AiFieldCatalog) => {
        const isEditing = editingField?.id === f.id && editingField?.field === 'description'
        if (isEditing && editingField) {
          return (
            <Input
              size="small" autoFocus defaultValue={editingField.value}
              onPressEnter={e => saveFieldInline(f, { description: (e.target as HTMLInputElement).value })}
              onBlur={e => saveFieldInline(f, { description: e.target.value })}
              suffix={<CloseOutlined style={{ fontSize: 10, color: '#9ca3af', cursor: 'pointer' }} onClick={() => setEditingField(null)} />}
              style={{ borderRadius: 6, fontSize: 12 }}
            />
          )
        }
        return (
          <div className="editable-cell" onClick={() => setEditingField({ id: f.id!, field: 'description', value: f.description || '' })}
            style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, minHeight: 22 }}>
            <span style={{ fontSize: 12, color: f.description ? '#374151' : '#d1d5db' }}>
              {f.description || '点击添加描述（用于向量化）'}
            </span>
            <EditOutlined className="edit-icon" style={{ fontSize: 10, color: '#d1d5db', opacity: 0 }} />
          </div>
        )
      },
    },
    {
      title: '启用',
      key: 'isEnabled',
      width: 72,
      render: (_: any, f: AiFieldCatalog) => (
        <Switch
          size="small"
          checked={f.isEnabled === 1}
          onChange={checked => handleFieldEnable(f, checked ? 1 : 0)}
        />
      ),
    },
  ]

  const refreshLabel = checkedKeys.length > 0
    ? `刷新已选 (${checkedKeys.length})`
    : '刷新字段结构'

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>
            数据目录配置
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: '#9ca3af' }}>
            Configure which tables and fields are available to the AI query engine
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Button
            icon={<ScanOutlined />}
            loading={scanning}
            onClick={handleScan}
            style={{ borderRadius: 8, fontWeight: 500 }}
          >
            扫描数据库
          </Button>
          <Tooltip title={checkedKeys.length === 0 ? '刷新全部表的字段结构（同步新增/删除的字段）' : `仅刷新勾选的 ${checkedKeys.length} 张表`}>
            <Button
              icon={<ReloadOutlined spin={refreshing} />}
              loading={refreshing}
              onClick={handleRefreshFields}
              style={{
                borderRadius: 8, fontWeight: 500,
                borderColor: checkedKeys.length > 0 ? '#6366f1' : undefined,
                color: checkedKeys.length > 0 ? '#6366f1' : undefined,
                background: checkedKeys.length > 0 ? '#faf5ff' : undefined,
              }}
            >
              {refreshLabel}
            </Button>
          </Tooltip>
          <Button
            icon={<SyncOutlined spin={syncing} />}
            loading={syncing}
            onClick={handleSyncVectors}
            style={{ borderRadius: 8, fontWeight: 500, borderColor: '#6366f1', color: '#6366f1' }}
          >
            同步向量
          </Button>
        </div>
      </div>

      {/* Split panel */}
      <div style={{ display: 'flex', gap: 16, height: 'calc(100vh - 220px)' }}>
        {/* Left: table list */}
        <div style={{
          width: 340, flexShrink: 0,
          background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #f3f4f6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <DatabaseOutlined style={{ color: '#6366f1', fontSize: 14 }} />
              <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>表目录</span>
              {checkedKeys.length > 0 && (
                <span style={{
                  fontSize: 11, color: '#6366f1', background: '#ede9fe',
                  padding: '1px 8px', borderRadius: 10, fontWeight: 500,
                }}>
                  {checkedKeys.length} 已选
                </span>
              )}
              <span style={{
                marginLeft: 'auto', fontSize: 11, color: '#9ca3af',
                background: '#f3f4f6', padding: '1px 8px', borderRadius: 10,
              }}>
                {tables.length}
              </span>
            </div>
          </div>
          <div style={{ flex: 1, overflow: 'auto' }}>
            {loadingTables ? (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 40 }}><Spin /></div>
            ) : (
              <Table
                size="small"
                dataSource={tables}
                columns={tableColumns}
                rowKey={r => r.id!}
                rowSelection={rowSelection}
                pagination={false}
                showHeader
                onRow={record => ({
                  onClick: () => handleSelectTable(record),
                  style: {
                    cursor: 'pointer',
                    background: selectedTable?.id === record.id ? '#faf5ff' : undefined,
                  },
                })}
              />
            )}
          </div>
        </div>

        {/* Right: field list */}
        <div style={{
          flex: 1,
          background: '#fff', borderRadius: 10, border: '1px solid #e5e7eb',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
          display: 'flex', flexDirection: 'column', overflow: 'hidden',
        }}>
          <div style={{ padding: '10px 14px', borderBottom: '1px solid #f3f4f6' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <TableOutlined style={{ color: '#6366f1', fontSize: 14 }} />
              <span style={{ fontWeight: 600, fontSize: 13, color: '#374151' }}>
                {selectedTable ? (
                  <>
                    <span style={{ fontFamily: 'Consolas, monospace' }}>{selectedTable.tableName}</span>
                    {selectedTable.displayName && selectedTable.displayName !== selectedTable.tableName && (
                      <span style={{ color: '#9ca3af', fontWeight: 400, marginLeft: 8 }}>
                        {selectedTable.displayName}
                      </span>
                    )}
                    {selectedTable.description && (
                      <span style={{ color: '#9ca3af', fontWeight: 400, marginLeft: 8, fontSize: 12 }}>
                        {selectedTable.description}
                      </span>
                    )}
                  </>
                ) : '字段配置'}
              </span>
              {fields.length > 0 && (
                <span style={{
                  marginLeft: 'auto', fontSize: 11, color: '#9ca3af',
                  background: '#f3f4f6', padding: '1px 8px', borderRadius: 10,
                }}>
                  {fields.filter(f => f.isEnabled === 1).length} / {fields.length} enabled
                </span>
              )}
            </div>
          </div>

          <div style={{ flex: 1, overflow: 'auto' }}>
            {!selectedTable ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="选择左侧表查看字段配置" style={{ marginTop: 60 }} />
            ) : loadingFields ? (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 40 }}><Spin /></div>
            ) : (
              <Table
                size="small"
                dataSource={fields}
                columns={fieldColumns}
                rowKey={r => String(r.id ?? r.fieldName)}
                pagination={false}
                showHeader
              />
            )}
          </div>
        </div>
      </div>

      {/* Scan Modal */}
      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <ScanOutlined style={{ color: '#6366f1' }} />
            <span>数据库扫描结果</span>
            <span style={{ fontSize: 12, color: '#9ca3af', fontWeight: 400 }}>共 {scanResult.length} 张表</span>
          </div>
        }
        open={scanModalOpen}
        onCancel={() => setScanModalOpen(false)}
        footer={null}
        width={700}
        styles={{ body: { maxHeight: '60vh', overflowY: 'auto' } }}
      >
        <p style={{ color: '#6b7280', fontSize: 13, margin: '0 0 16px' }}>
          点击「保存」将表加入 AI 数据目录并启用；已存在的表会标记
        </p>
        {scanResult.map(t => (
          <div key={t.tableName} style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 0', borderBottom: '1px solid #f3f4f6',
          }}>
            <div>
              <div style={{ fontFamily: 'Consolas, monospace', fontSize: 13, fontWeight: 600, color: '#374151' }}>
                {t.tableName}
              </div>
              <div style={{ fontSize: 12, color: '#9ca3af', marginTop: 2 }}>
                {t.fields?.length ?? 0} 个字段
                {t.id && <Tag color="green" style={{ marginLeft: 8, borderRadius: 10, fontSize: 10 }}>已配置</Tag>}
              </div>
              {t.description && (
                <div style={{ fontSize: 12, color: '#6b7280', marginTop: 3 }}>{t.description}</div>
              )}
            </div>
            {!t.id && (
              <Button
                size="small" icon={<CheckOutlined />}
                loading={savingIds.has(`scan-${t.tableName}`)}
                onClick={() => handleSaveScanTable(t)}
                style={{ borderRadius: 6, borderColor: '#6366f1', color: '#6366f1', fontSize: 12 }}
              >
                保存
              </Button>
            )}
          </div>
        ))}
      </Modal>

      <style>{`
        .editable-cell:hover .edit-icon { opacity: 1 !important; }
      `}</style>
    </div>
  )
}
