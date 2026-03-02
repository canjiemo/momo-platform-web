interface PageContainerProps {
  title: string
  subtitle?: string
  extra?: React.ReactNode
  children: React.ReactNode
}

export default function PageContainer({
  title,
  subtitle,
  extra,
  children,
}: PageContainerProps) {
  return (
    <div>
      {/* Page header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: 20,
        }}
      >
        <div>
          <h2
            style={{
              margin: 0,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '-0.03em',
              color: '#111827',
            }}
          >
            {title}
          </h2>
          {subtitle && (
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#6b7280' }}>{subtitle}</p>
          )}
        </div>
        {extra && <div style={{ display: 'flex', gap: 8 }}>{extra}</div>}
      </div>

      {/* Content */}
      <div className="page-card">{children}</div>
    </div>
  )
}
