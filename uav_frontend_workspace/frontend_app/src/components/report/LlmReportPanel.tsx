import type { MissionScenario } from '@/types/mission'
import { buildJudgeReportViewModel } from '@/utils/reportPresentation'

interface LlmReportPanelProps {
  scenario: MissionScenario
}

export function LlmReportPanel({ scenario }: LlmReportPanelProps) {
  const presentation = buildJudgeReportViewModel(scenario)

  return (
    <section className="surface-card">
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">智能总结</p>
          <h2>任务结论</h2>
        </div>
        <span className="panel-meta">系统总结</span>
      </div>

      <div className="llm-report">
        <div className="llm-report__facts">
          {presentation.insight.facts.map((fact) => (
            <div key={fact.label} className="llm-report__fact">
              <span>{fact.label}</span>
              <strong>{fact.value}</strong>
            </div>
          ))}
        </div>

        <div className="llm-report__narrative">
          <p>{presentation.insight.narrative}</p>
          <small>{presentation.insight.recommendation}</small>
        </div>
      </div>
    </section>
  )
}
