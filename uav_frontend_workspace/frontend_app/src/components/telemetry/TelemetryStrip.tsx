import { Sparkline } from '@/components/telemetry/Sparkline'
import type { LightMetricSummary, TelemetryMetric } from '@/types/mission'

interface PresentationSummaryItem {
  label: string
  value: string
  helper: string
}

interface TelemetryStripProps {
  telemetry: TelemetryMetric[]
  historyMetrics: LightMetricSummary[]
  presentationMode?: boolean
  presentationSummary?: PresentationSummaryItem[]
}

export function TelemetryStrip({
  telemetry,
  historyMetrics,
  presentationMode = false,
  presentationSummary = [],
}: TelemetryStripProps) {
  return (
    <section className={`surface-card telemetry-strip ${presentationMode ? 'telemetry-strip--presentation' : ''}`}>
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">{presentationMode ? '任务概览' : '轻量遥测'}</p>
          <h2>{presentationMode ? '高层仪表' : '实时仪表'}</h2>
        </div>
        <span className="panel-meta">{presentationMode ? '展示摘要' : '不替代 PyQt 细节界面'}</span>
      </div>

      <div className="telemetry-strip__grid">
        {presentationMode
          ? presentationSummary.map((item) => (
              <article key={item.label} className="telemetry-card telemetry-card--presentation">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <em>{item.helper}</em>
              </article>
            ))
          : telemetry.map((item) => (
              <article key={item.id} className={`telemetry-card telemetry-card--${item.accent}`}>
                <span>{item.label}</span>
                <strong>
                  {item.value}
                  <small>{item.unit}</small>
                </strong>
                <em>{item.change}</em>
                <Sparkline values={item.trend} />
              </article>
            ))}
      </div>

      {!presentationMode && (
        <div className="telemetry-strip__history">
          {historyMetrics.map((item) => (
            <article key={item.label} className="history-card">
              <div>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </div>
              <small>{item.helper}</small>
              <Sparkline values={item.trend} />
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
