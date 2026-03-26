import { Layers3, Play, Shield, Square } from 'lucide-react'
import { createPhaseThreeRuntimeState } from '@/services/phaseThreeLocalBridge'
import { useMissionStore } from '@/stores/missionStore'
import type { LocalDemoAdapterReservation } from '@/types/integration'
import type { MissionScenario } from '@/types/mission'
import { formatWindowState } from '@/utils/uiText'

interface ExecutionControlPanelProps {
  scenario: MissionScenario
  phaseTwoAdapters: LocalDemoAdapterReservation[]
  presentationMode?: boolean
}

const adapterStatusLabel = {
  connected: '已接入',
  reserved: '预留',
} as const

const streamStatusLabel = {
  idle: '未启动',
  connecting: '连接中',
  streaming: '执行中',
  paused: '已暂停',
  completed: '已完成',
} as const

export function ExecutionControlPanel({
  scenario,
  phaseTwoAdapters,
  presentationMode = false,
}: ExecutionControlPanelProps) {
  const runtime =
    useMissionStore((state) => state.phaseThreeRuntime[scenario.id]) ??
    createPhaseThreeRuntimeState()
  const handleControlAction = useMissionStore((state) => state.handleControlAction)
  const currentTask =
    scenario.parsedMission.tasks.find((task) => task.status === 'active') ??
    scenario.parsedMission.tasks[0]
  const presentationStatus =
    runtime.streamStatus === 'streaming' || runtime.streamStatus === 'completed'
      ? '执行链已连接'
      : '系统待命'

  return (
    <section className={`surface-card execution-panel ${presentationMode ? 'execution-panel--presentation' : ''}`}>
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">执行控制</p>
          <h2>启动与联动</h2>
        </div>
        <span className="panel-meta">
          {presentationMode ? presentationStatus : formatWindowState(scenario.runtime.windowState.ue4)}
        </span>
      </div>

      <div className="control-actions">
        {scenario.controls.map((action) => (
          <button
            key={action.id}
            className={`control-button control-button--${action.state}`}
            disabled={action.state === 'disabled'}
            onClick={() => handleControlAction(scenario, action.id)}
            type="button"
          >
            {action.state === 'primary' ? <Play size={16} /> : <Square size={16} />}
            <span>{action.label}</span>
            <small>{action.hint}</small>
          </button>
        ))}
      </div>

      <div className="control-notes">
        <div className="summary-card">
          <span>{presentationMode ? '当前策略' : 'UE4 窗口'}</span>
          <strong>{presentationMode ? scenario.label : formatWindowState(scenario.runtime.windowState.ue4)}</strong>
        </div>
        <div className="summary-card">
          <span>{presentationMode ? '当前任务' : '执行链状态'}</span>
          <strong>{presentationMode ? currentTask?.title ?? '待命' : streamStatusLabel[runtime.streamStatus]}</strong>
        </div>
      </div>

      <div className={`reserved-banner ${presentationMode ? 'reserved-banner--presentation' : ''}`}>
        <Shield size={16} />
        {presentationMode
          ? '执行控制区默认展示任务状态与外部视图入口，技术细节已收纳。'
          : scenario.runtime.autoFlowNote ?? '当前执行仍保持在本地演示边界内。'}
      </div>

      {presentationMode ? (
        <details className="presentation-details">
          <summary>
            <Layers3 size={16} />
            技术详情
          </summary>
          <div className="reserved-list">
            <ul>
              {phaseTwoAdapters.map((adapter) => (
                <li key={adapter.id}>
                  <div className="adapter-item__row">
                    <span>{adapter.title}</span>
                    <strong className={`inline-status-tag inline-status-tag--${adapter.status}`}>
                      {adapterStatusLabel[adapter.status]}
                    </strong>
                  </div>
                  <small>{adapter.sourcePath}</small>
                  <small>{adapter.boundary}</small>
                </li>
              ))}
            </ul>
          </div>
        </details>
      ) : (
        <>
          <div className="reserved-list">
            <div className="panel-inline-title">
              <Layers3 size={16} />
              <strong>第二阶段本地 adapter</strong>
            </div>
            <ul>
              {phaseTwoAdapters.map((adapter) => (
                <li key={adapter.id}>
                  <div className="adapter-item__row">
                    <span>{adapter.title}</span>
                    <strong className={`inline-status-tag inline-status-tag--${adapter.status}`}>
                      {adapterStatusLabel[adapter.status]}
                    </strong>
                  </div>
                  <small>{adapter.sourcePath}</small>
                  <small>{adapter.boundary}</small>
                </li>
              ))}
            </ul>
          </div>
          <div className="reserved-banner">
            <Shield size={16} />
            {runtime.lastNote}
          </div>
        </>
      )}
    </section>
  )
}
