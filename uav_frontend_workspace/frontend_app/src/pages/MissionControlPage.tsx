import { useOutletContext } from 'react-router-dom'
import { HardwareReadinessCard } from '@/components/hardware/HardwareReadinessCard'
import type { AppShellContext } from '@/components/layout/AppShell'
import { LlmAssistantPanel } from '@/components/llm/LlmAssistantPanel'
import { MissionMapPanel } from '@/components/map/MissionMapPanel'
import { EventTimeline } from '@/components/mission/EventTimeline'
import { ExecutionControlPanel } from '@/components/mission/ExecutionControlPanel'
import { MissionModeCardStrip } from '@/components/mission/MissionModeCardStrip'
import { MissionPlanPanel } from '@/components/mission/MissionPlanPanel'
import { TelemetryStrip } from '@/components/telemetry/TelemetryStrip'
import { useMissionStore } from '@/stores/missionStore'
import { buildJudgeControlEvents, buildJudgeControlSummary } from '@/utils/controlPresentation'
import { formatLifecycle } from '@/utils/uiText'

export function MissionControlPage() {
  const { snapshot, activeScenario } = useOutletContext<AppShellContext>()
  const selectScenario = useMissionStore((state) => state.selectScenario)
  const selectedScenarioId = useMissionStore((state) => state.selectedScenarioId)
  const currentTask =
    activeScenario.parsedMission.tasks.find((task) => task.status === 'active') ??
    activeScenario.parsedMission.tasks[0]
  const visibleEvents = buildJudgeControlEvents(activeScenario)
  const presentationSummary = buildJudgeControlSummary(activeScenario)

  return (
    <div className="page-shell mission-control-page">
      <section className="page-hero mission-control-page__hero">
        <div className="mission-control-page__hero-copy">
          <p className="page-eyebrow">城市任务中枢</p>
          <h1>任务总控 Mission Control</h1>
          <p className="page-copy">
            以自然语言任务输入为起点，统一完成任务解析、优先级排序、任务视图展示与执行控制，
            让评委能够直接理解当前任务目标、执行顺序与系统状态。
          </p>
        </div>
        <div className="mission-control-page__hero-summary">
          <article className="mission-control-page__hero-card">
            <span>当前模式</span>
            <strong>{activeScenario.label}</strong>
          </article>
          <article className="mission-control-page__hero-card">
            <span>当前任务</span>
            <strong>{currentTask?.title ?? '待命'}</strong>
          </article>
          <article className="mission-control-page__hero-card">
            <span>执行状态</span>
            <strong>{formatLifecycle(activeScenario.runtime.status)}</strong>
          </article>
        </div>
      </section>

      <MissionModeCardStrip
        onSelect={selectScenario}
        presentationMode
        scenarios={snapshot.scenarios}
        selectedId={selectedScenarioId}
      />

      <section className="mission-control-page__stage">
        <aside className="mission-control-page__assistant">
          <LlmAssistantPanel
            phaseThreeBridges={snapshot.integrations.phaseThreeBridges}
            presentationMode
            scenario={activeScenario}
          />
          <MissionPlanPanel presentationMode scenario={activeScenario} />
        </aside>

        <section className="mission-control-page__main">
          <MissionMapPanel
            catalog={snapshot.poiCatalog}
            presentation="live"
            presentationMode
            scenario={activeScenario}
          />

          <div className="mission-control-page__main-lower">
            <div className="mission-control-page__main-controls">
              <ExecutionControlPanel
                phaseTwoAdapters={snapshot.integrations.phaseTwoAdapters}
                presentationMode
                scenario={activeScenario}
              />
              <TelemetryStrip
                historyMetrics={[]}
                presentationMode
                presentationSummary={presentationSummary}
                telemetry={activeScenario.telemetry}
              />
            </div>
            <EventTimeline presentationMode events={visibleEvents} title="任务进展" />
          </div>

          <details className="presentation-details presentation-details--page">
            <summary>技术详情</summary>
            <HardwareReadinessCard bridgeStatus={activeScenario.bridgeStatus} />
          </details>
        </section>
      </section>
    </div>
  )
}
