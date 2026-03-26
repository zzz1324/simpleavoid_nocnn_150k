import type { MissionScenario } from '@/types/mission'
import { Sparkline } from '@/components/telemetry/Sparkline'
import { buildJudgeReportViewModel } from '@/utils/reportPresentation'

interface MetricsPanelProps {
  scenario: MissionScenario
}

export function MetricsPanel({ scenario }: MetricsPanelProps) {
  const presentation = buildJudgeReportViewModel(scenario)

  return (
    <section className="surface-card">
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">关键结果</p>
          <h2>任务关键指标</h2>
        </div>
        <span className="panel-meta">任务结果概览</span>
      </div>

      <div className="metrics-grid">
        {presentation.metrics.map((metric) => (
          <article key={metric.label} className="metric-card">
            <span>{metric.label}</span>
            <strong>{metric.value}</strong>
            <small>{metric.note}</small>
            <Sparkline values={metric.trend} />
          </article>
        ))}
      </div>
    </section>
  )
}
