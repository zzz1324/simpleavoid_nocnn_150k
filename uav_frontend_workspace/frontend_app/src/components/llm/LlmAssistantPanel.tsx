import { AudioLines, BrainCircuit, Mic, Sparkles } from 'lucide-react'
import { createPhaseThreeRuntimeState } from '@/services/phaseThreeLocalBridge'
import { useMissionStore } from '@/stores/missionStore'
import type { AgentBridgeReservation } from '@/types/integration'
import type { MissionScenario } from '@/types/mission'
import { formatAssistantRole, formatAssistantState } from '@/utils/uiText'

interface LlmAssistantPanelProps {
  scenario: MissionScenario
  phaseThreeBridges: AgentBridgeReservation[]
  presentationMode?: boolean
}

const assistantLabels = [
  'Interaction Agent',
  'Planning Agent',
  'Priority Agent',
  'Report Agent',
]

const parseStatusLabel = {
  idle: '待命',
  parsing: '解析中',
  ready: '就绪',
} as const

const voiceStatusLabel = {
  idle: '待命',
  listening: '监听中',
  transcribing: '转写中',
  ready: '已生成',
} as const

const streamStatusLabel = {
  idle: '未启动',
  connecting: '连接中',
  streaming: '流式更新',
  paused: '已暂停',
  completed: '已完成',
} as const

const presentationRoleLabelMap = {
  user: '任务输入',
  agent: '任务助手',
  system: '系统播报',
} as const

const presentationMessageMap: Record<
  string,
  {
    title: string
    body: string
  }
> = {
  'astar-user': {
    title: '任务输入已确认',
    body: '优先保证巡检顺序清晰和执行节奏稳定，先完成设备巡检，再转入重点道路观察。',
  },
  'astar-plan': {
    title: '任务顺序已生成',
    body: '系统已按城市巡检目标完成任务排序，当前展示路径更适合稳定答辩演示。',
  },
  'rl-user': {
    title: '展示目标已确认',
    body: '本模式强调实时巡航与避障能力，重点说明局部自主响应而非完整自动化闭环。',
  },
  'rl-agent': {
    title: '执行节奏说明',
    body: '系统会清晰展示当前所处阶段，让评委更容易理解任务推进过程。',
  },
  'simple-user': {
    title: '补充展示请求',
    body: '该入口用于补充说明避障能力，保持紧凑呈现，不与城市主展示争夺视觉中心。',
  },
  'simple-agent': {
    title: '展示定位已确认',
    body: '本视图会保留简洁结果摘要，重点说明轻量场景下的避障表现。',
  },
  'hybrid-system': {
    title: '未来能力预览',
    body: '该入口用于说明后续系统扩展方向，当前仅展示未来能力轮廓。',
  },
  'hybrid-agent': {
    title: '后续协同方向',
    body: '后续将围绕全局规划与局部响应的协同关系继续完善执行链路。',
  },
}

const presentationMessagePattern =
  /(mock|adapter|bridge|emulator|formal poi|catalog|\/api\/|execution stream|local|eval|ue4|pyqt|results\.npy|traj_eval|planned_path|trajectory)/i

function getPresentationMessageCopy(message: MissionScenario['assistantMessages'][number], scenario: MissionScenario) {
  const mapped = presentationMessageMap[message.id]

  if (mapped) {
    return mapped
  }

  if (!presentationMessagePattern.test(`${message.title} ${message.body}`)) {
    return {
      title: message.title,
      body: message.body,
    }
  }

  const fallbackByScenario: Record<MissionScenario['id'], { title: string; body: string }> = {
    astar: {
      title: '任务状态已更新',
      body: '系统已同步最新任务状态与结果摘要，当前展示继续聚焦路径稳定性与任务顺序。',
    },
    rl: {
      title: '执行状态已更新',
      body: '系统已同步当前阶段与结果摘要，当前展示继续聚焦固定目标推进与任务节奏。',
    },
    simpleavoid: {
      title: '展示状态已更新',
      body: '系统已同步补充展示结果，当前页面继续保持轻量、简洁的结果呈现。',
    },
    hybrid: {
      title: '能力说明已更新',
      body: '系统已同步当前展示说明，继续以未来能力方向作为主要表达。',
    },
  }

  return fallbackByScenario[scenario.id]
}

export function LlmAssistantPanel({
  scenario,
  phaseThreeBridges,
  presentationMode = false,
}: LlmAssistantPanelProps) {
  const runtime =
    useMissionStore((state) => state.phaseThreeRuntime[scenario.id]) ??
    createPhaseThreeRuntimeState()
  const updateDraftText = useMissionStore((state) => state.updateDraftText)
  const runTaskParse = useMissionStore((state) => state.runTaskParse)
  const triggerVoiceTranscript = useMissionStore((state) => state.triggerVoiceTranscript)
  const currentTask =
    scenario.parsedMission.tasks.find((task) => task.status === 'active') ??
    scenario.parsedMission.tasks[0]
  const visibleMessages = presentationMode
    ? scenario.assistantMessages.slice(0, 2)
    : scenario.assistantMessages

  return (
    <section className={`surface-card assistant-panel ${presentationMode ? 'assistant-panel--presentation' : ''}`}>
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">{presentationMode ? '任务助手' : 'LLM / Agent 面板'}</p>
          <h2>{presentationMode ? '任务输入与解析' : '任务助手'}</h2>
        </div>
        <span className="panel-meta">
          {presentationMode ? '任务助手已就绪' : formatAssistantState(scenario.assistantState)}
        </span>
      </div>

      {!presentationMode && (
        <div className="assistant-panel__agents">
          {assistantLabels.map((label) => (
            <span key={label} className="agent-pill">
              <BrainCircuit size={14} />
              {label}
            </span>
          ))}
        </div>
      )}

      <div className="assistant-panel__summary">
        <div className="summary-card">
          <span>{presentationMode ? '当前策略' : '任务意图'}</span>
          <strong>{presentationMode ? scenario.label : scenario.parsedMission.intent}</strong>
        </div>
        <div className="summary-card">
          <span>{presentationMode ? '当前任务' : 'Phase 3 解析'}</span>
          <strong>{presentationMode ? currentTask?.title ?? '待命' : parseStatusLabel[runtime.parseStatus]}</strong>
        </div>
      </div>

      {presentationMode && (
        <div className="assistant-panel__focus">
          <span>当前任务说明</span>
          <strong>{currentTask?.title ?? scenario.parsedMission.intent}</strong>
          <p>{currentTask?.reason ?? scenario.parsedMission.reasoningSummary}</p>
          <em>{`当前已整理 ${scenario.parsedMission.tasks.length} 个任务节点，按优先级依次执行。`}</em>
        </div>
      )}

      <div className="assistant-panel__composer">
        <label htmlFor="mission-input">任务简报</label>
        <textarea
          id="mission-input"
          onChange={(event) => updateDraftText(scenario, event.target.value)}
          value={scenario.taskInput.text}
        />
        <div className="assistant-panel__composer-actions">
          <button
            className="primary-button"
            onClick={() => void runTaskParse(scenario)}
            type="button"
          >
            <Sparkles size={16} />
            {presentationMode ? '解析任务' : '本地解析任务'}
          </button>
          <button
            className="secondary-button"
            onClick={() => void triggerVoiceTranscript(scenario)}
            type="button"
          >
            <Mic size={16} />
            {presentationMode ? '语音输入' : '生成语音转写'}
          </button>
        </div>
      </div>

      <div className="assistant-panel__summary">
        <div className="summary-card">
          <span>{presentationMode ? '语音入口' : '语音状态'}</span>
          <strong>{presentationMode ? '支持任务转写' : voiceStatusLabel[runtime.voiceStatus]}</strong>
        </div>
        <div className="summary-card">
          <span>{presentationMode ? '执行联动' : '执行链'}</span>
          <strong>{presentationMode ? '系统待命' : streamStatusLabel[runtime.streamStatus]}</strong>
        </div>
      </div>

      {presentationMode && (
        <div className="assistant-panel__task-brief">
          {scenario.parsedMission.tasks.slice(0, 3).map((task) => (
            <article
              key={task.id}
              className={`assistant-task-card assistant-task-card--${task.status}`}
            >
              <span>{task.priority}</span>
              <div>
                <strong>{task.title}</strong>
                <p>{task.reason}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="assistant-panel__messages">
        {visibleMessages.map((message) => (
          <article key={message.id} className={`assistant-message assistant-message--${message.tone}`}>
            <div className="assistant-message__topline">
              <strong>
                {presentationMode ? getPresentationMessageCopy(message, scenario).title : message.title}
              </strong>
              <span>{message.timestamp}</span>
            </div>
            <div className="assistant-message__role">
              {presentationMode
                ? presentationRoleLabelMap[message.role]
                : formatAssistantRole(message.role)}
            </div>
            <p>
              {presentationMode ? getPresentationMessageCopy(message, scenario).body : message.body}
            </p>
          </article>
        ))}
      </div>

      {!presentationMode && (
        <div className="assistant-panel__reserved">
          <div className="panel-inline-title">
            <AudioLines size={16} />
            <strong>第三阶段接口与本地模拟</strong>
          </div>
          <ul>
            {phaseThreeBridges.map((bridge) => (
              <li key={bridge.id}>
                <span>{bridge.title}</span>
                <strong>{bridge.endpoint}</strong>
              </li>
            ))}
          </ul>
          <small>{runtime.lastNote}</small>
        </div>
      )}
    </section>
  )
}
