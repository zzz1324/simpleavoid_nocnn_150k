import { useOutletContext } from 'react-router-dom'
import type { AppShellContext } from '@/components/layout/AppShell'
import { EventTimeline } from '@/components/mission/EventTimeline'
import { MissionModeCardStrip } from '@/components/mission/MissionModeCardStrip'
import { LlmReportPanel } from '@/components/report/LlmReportPanel'
import { MetricsPanel } from '@/components/report/MetricsPanel'
import { MissionSummaryCard } from '@/components/report/MissionSummaryCard'
import { RouteReplayPanel } from '@/components/report/RouteReplayPanel'
import { useMissionStore } from '@/stores/missionStore'
import { buildJudgeReportViewModel } from '@/utils/reportPresentation'

export function MissionReportPage() {
  const { snapshot, activeScenario } = useOutletContext<AppShellContext>()
  const selectScenario = useMissionStore((state) => state.selectScenario)
  const selectedScenarioId = useMissionStore((state) => state.selectedScenarioId)
  const presentation = buildJudgeReportViewModel(activeScenario)

  return (
    <div className="page-shell">
      <section className="page-hero">
        <div>
          <p className="page-eyebrow">{presentation.hero.eyebrow}</p>
          <h1>任务报告 Mission Report</h1>
          <p className="page-copy">{presentation.hero.summary}</p>
        </div>
        <div className="page-hero__meta">
          <span>策略：{activeScenario.label}</span>
          <span>任务：{presentation.hero.currentTaskTitle}</span>
          <span>结果：{presentation.hero.statusLabel}</span>
          <span>时长：{activeScenario.report.durationSec.toFixed(1)}s</span>
        </div>
      </section>

      <MissionModeCardStrip
        onSelect={selectScenario}
        presentationMode
        scenarios={snapshot.scenarios}
        selectedId={selectedScenarioId}
      />

      <div className="report-layout">
        <section className="report-layout__main">
          <RouteReplayPanel catalog={snapshot.poiCatalog} scenario={activeScenario} />
          <MetricsPanel scenario={activeScenario} />
          <EventTimeline presentationMode events={presentation.events} title="执行纪要" />
        </section>

        <aside className="report-layout__side">
          <MissionSummaryCard scenario={activeScenario} />
          <LlmReportPanel scenario={activeScenario} />
        </aside>
      </div>
    </div>
  )
}
