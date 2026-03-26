import { getFormalPoiCatalog } from '@/services/poiCatalog'
import type { MissionScenario, MissionTask, PoiCatalogEntry } from '@/types/mission'
import type {
  PhaseThreeExecutionFrame,
  PhaseThreeParseResult,
  PhaseThreeRuntimeState,
  PhaseThreeVoiceResult,
} from '@/types/phaseThree'

function nowLabel() {
  return new Date().toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function cloneScenario(scenario: MissionScenario) {
  return structuredClone(scenario)
}

function toTask(
  poi: PoiCatalogEntry,
  priority: number,
  strategy: MissionScenario['id'],
): MissionTask {
  const altitude =
    strategy === 'rl' ? poi.altitudeProfiles.rl : poi.altitudeProfiles.astar

  return {
    id: `phase3-${poi.id}`,
    title: `前往 ${poi.displayName}`,
    priority,
    poiId: poi.id,
    coord: [poi.coordXyM[0], poi.coordXyM[1], altitude],
    reason: `Local parser matched formal POI catalog entry ${poi.id}.`,
    status: priority === 1 ? 'active' : 'queued',
  }
}

function findMatchedPois(inputText: string) {
  const catalog = getFormalPoiCatalog()
  const normalized = inputText.toLowerCase()

  return catalog.formalPois.filter((poi) => {
    const candidates = [poi.displayName, poi.scenarioName, poi.id, ...poi.aliases]
    return candidates.some((candidate) => normalized.includes(candidate.toLowerCase()))
  })
}

function inferIntent(inputText: string, fallback: string) {
  if (inputText.includes('配送') || inputText.includes('delivery')) {
    return '城市配送任务'
  }

  if (inputText.includes('交通') || inputText.includes('巡检') || inputText.includes('inspection')) {
    return '城市巡检任务'
  }

  if (inputText.includes('演示') || inputText.includes('demo')) {
    return '城市演示任务'
  }

  return fallback
}

export function createPhaseThreeRuntimeState(
  note = 'Phase 3 local emulator ready.',
): PhaseThreeRuntimeState {
  return {
    parseStatus: 'idle',
    voiceStatus: 'idle',
    streamStatus: 'idle',
    sourceMode: 'local_emulator',
    lastUpdatedAt: null,
    lastNote: note,
  }
}

export function emulateTaskParsing(
  scenario: MissionScenario,
  draftText: string,
): PhaseThreeParseResult {
  const next = cloneScenario(scenario)
  const matchedPois = findMatchedPois(draftText)
  const limitedPois =
    scenario.id === 'rl' ? matchedPois.slice(0, 1) : matchedPois.slice(0, 3)
  const nextTasks =
    limitedPois.length > 0
      ? limitedPois.map((poi, index) => toTask(poi, index + 1, scenario.id))
      : next.parsedMission.tasks

  next.taskInput.text = draftText
  next.assistantState = 'planned'
  next.parsedMission.intent = inferIntent(draftText, next.parsedMission.intent)
  next.parsedMission.tasks = nextTasks.map((task, index) => ({
    ...task,
    status: index === 0 ? 'active' : 'queued',
  }))
  next.parsedMission.clarificationNeeded = limitedPois.length === 0 && draftText.length < 8
  next.parsedMission.reasoningSummary =
    limitedPois.length > 0
      ? `Local parser matched ${limitedPois.length} formal POI entries from the official catalog and rebuilt the task sequence for ${scenario.label}.`
      : 'Local parser kept the existing task list because no explicit formal POI alias was detected in the current draft.'
  next.parsedMission.commandHint =
    scenario.id === 'rl'
      ? '解析完成 -> 保持 phase chain 可见 -> 进入本地 execution stream'
      : '解析完成 -> 保持正式 POI 任务序列 -> 进入本地 execution stream'
  next.assistantMessages = [
    {
      id: `${scenario.id}-phase3-parse`,
      role: 'agent',
      title: '本地任务解析完成',
      body:
        limitedPois.length > 0
          ? `已从正式 POI catalog 中提取 ${limitedPois
              .map((poi) => poi.displayName)
              .join(' / ')}，并更新当前任务序列。`
          : '当前草稿未命中正式 POI 别名，已保留现有任务序列并等待后续真实 LLM bridge 接入。',
      timestamp: nowLabel(),
      tone: limitedPois.length > 0 ? 'highlight' : 'warning',
    },
    ...next.assistantMessages.slice(0, 3),
  ]
  next.report.llmSummary = `${next.report.llmSummary} 当前报告会同步反映最新任务输入对应的目标顺序与任务结论。`
  next.report.nextStep =
    '后续建议继续围绕任务顺序、关键目标与执行结果展开说明。'

  return {
    scenario: next,
    note: limitedPois.length > 0
      ? `Local parse matched ${limitedPois.length} formal POIs.`
      : 'Local parse completed with fallback task list.',
  }
}

export function emulateVoiceTranscription(
  scenario: MissionScenario,
): PhaseThreeVoiceResult {
  const next = cloneScenario(scenario)
  const transcript = next.taskInput.voiceText || next.taskInput.text

  next.taskInput.voiceText = transcript
  next.assistantState = 'planned'
  next.assistantMessages = [
    {
      id: `${scenario.id}-phase3-voice`,
      role: 'system',
      title: '本地语音转写已生成',
      body: `当前 transcript 已写回任务输入区，可继续走解析与执行链演示。`,
      timestamp: nowLabel(),
      tone: 'neutral',
    },
    ...next.assistantMessages.slice(0, 3),
  ]

  return {
    scenario: next,
    note: 'Local ASR transcript ready.',
  }
}

export function buildExecutionFrames(
  scenario: MissionScenario,
): PhaseThreeExecutionFrame[] {
  const sequences: Record<MissionScenario['id'], PhaseThreeExecutionFrame[]> = {
    astar: [
      {
        delayMs: 150,
        executionPhase: 'route_locked',
        taskStatus: 'planned',
        progress: 0.74,
        goalDistance: 24,
        note: 'A* route locked by local execution emulator.',
        message: {
          id: 'astar-phase3-stream-1',
          role: 'system',
          title: 'A* 执行流已连接',
          body: 'Local execution stream 已接管 Mission Control 的任务状态更新，但仍不连接真实训练或执行进程。',
          timestamp: nowLabel(),
          tone: 'neutral',
        },
      },
      {
        delayMs: 1100,
        executionPhase: 'monitoring',
        taskStatus: 'running',
        progress: 0.88,
        goalDistance: 8.2,
        note: 'A* monitoring phase is active.',
        message: {
          id: 'astar-phase3-stream-2',
          role: 'agent',
          title: 'A* 路径执行推进',
          body: '前端执行链正在把路径锁定、监测和结果回写串成连续状态机。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
      {
        delayMs: 2200,
        executionPhase: 'completed',
        taskStatus: 'completed',
        progress: 1,
        goalDistance: 0.4,
        note: 'A* local execution stream completed.',
        message: {
          id: 'astar-phase3-stream-3',
          role: 'agent',
          title: 'A* 本地执行闭环完成',
          body: 'Mission Control 与 Mission Report 现可在前端侧共享同一条执行状态链。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
    ],
    rl: [
      {
        delayMs: 150,
        executionPhase: 'ground_ready',
        taskStatus: 'planned',
        progress: 0.14,
        goalDistance: 58,
        note: 'RL stream entered ground_ready.',
        message: {
          id: 'rl-phase3-stream-1',
          role: 'system',
          title: 'ground_ready',
          body: '本地执行流已进入 ground_ready，保持对真实 auto takeoff / landing 的保守表达。',
          timestamp: nowLabel(),
          tone: 'neutral',
        },
      },
      {
        delayMs: 900,
        executionPhase: 'takeoff',
        taskStatus: 'running',
        progress: 0.26,
        goalDistance: 52,
        note: 'RL stream entered takeoff.',
        message: {
          id: 'rl-phase3-stream-2',
          role: 'agent',
          title: 'takeoff',
          body: '前端状态机已开始表达起飞阶段，但这仍是本地 emulator，不代表真实执行侧闭环已完成。',
          timestamp: nowLabel(),
          tone: 'warning',
        },
      },
      {
        delayMs: 1700,
        executionPhase: 'climb_to_cruise',
        taskStatus: 'running',
        progress: 0.39,
        goalDistance: 44,
        note: 'RL stream entered climb_to_cruise.',
        message: {
          id: 'rl-phase3-stream-3',
          role: 'agent',
          title: 'climb_to_cruise',
          body: 'RL Live 的起飞后爬升阶段已被纳入前端统一状态机。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
      {
        delayMs: 2500,
        executionPhase: 'rl_cruise',
        taskStatus: 'running',
        progress: 0.63,
        goalDistance: 21,
        note: 'RL stream entered rl_cruise.',
        message: {
          id: 'rl-phase3-stream-4',
          role: 'agent',
          title: 'rl_cruise',
          body: '本地执行流正在演示 RL 中段巡航与避障状态回写。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
      {
        delayMs: 3300,
        executionPhase: 'goal_reached',
        taskStatus: 'running',
        progress: 0.82,
        goalDistance: 4.6,
        note: 'RL stream entered goal_reached.',
        message: {
          id: 'rl-phase3-stream-5',
          role: 'system',
          title: 'goal_reached',
          body: '目标已到达，前端已准备承接后续 scripted landing 的真实执行反馈。',
          timestamp: nowLabel(),
          tone: 'neutral',
        },
      },
      {
        delayMs: 4100,
        executionPhase: 'scripted_landing',
        taskStatus: 'running',
        progress: 0.94,
        goalDistance: 1.2,
        note: 'RL stream entered scripted_landing.',
        message: {
          id: 'rl-phase3-stream-6',
          role: 'agent',
          title: 'scripted_landing',
          body: '前端执行链已具备 landing 阶段容器，后续可以直接接真实执行侧反馈。',
          timestamp: nowLabel(),
          tone: 'warning',
        },
      },
      {
        delayMs: 5000,
        executionPhase: 'completed',
        taskStatus: 'completed',
        progress: 1,
        goalDistance: 0.2,
        note: 'RL stream completed in local emulator.',
        message: {
          id: 'rl-phase3-stream-7',
          role: 'agent',
          title: 'RL 本地执行闭环完成',
          body: '当前是前端侧完整 phase chain 演示，等真实执行链 ready 后可直接替换数据源。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
    ],
    simpleavoid: [
      {
        delayMs: 200,
        executionPhase: 'showcase',
        taskStatus: 'running',
        progress: 0.7,
        goalDistance: 18,
        note: 'SimpleAvoid showcase stream running.',
        message: {
          id: 'simple-phase3-stream-1',
          role: 'system',
          title: 'SimpleAvoid showcase',
          body: '本地执行流已接管 SimpleAvoid 的轻量演示状态。',
          timestamp: nowLabel(),
          tone: 'neutral',
        },
      },
      {
        delayMs: 1500,
        executionPhase: 'completed',
        taskStatus: 'completed',
        progress: 1,
        goalDistance: 0.6,
        note: 'SimpleAvoid showcase completed.',
        message: {
          id: 'simple-phase3-stream-2',
          role: 'agent',
          title: 'SimpleAvoid 本地演示完成',
          body: '执行流、评估摘要与结果页现已共享同一条前端状态链。',
          timestamp: nowLabel(),
          tone: 'highlight',
        },
      },
    ],
    hybrid: [],
  }

  return sequences[scenario.id]
}
