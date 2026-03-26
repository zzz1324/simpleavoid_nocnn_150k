import { create } from 'zustand'
import {
  buildExecutionFrames,
  createPhaseThreeRuntimeState,
  emulateTaskParsing,
  emulateVoiceTranscription,
} from '@/services/phaseThreeLocalBridge'
import type { MissionScenario, StrategyId } from '@/types/mission'
import type { PhaseThreeRuntimeState } from '@/types/phaseThree'

type ScenarioRecord = Partial<Record<StrategyId, MissionScenario>>
type RuntimeRecord = Partial<Record<StrategyId, PhaseThreeRuntimeState>>

const streamHandles: Partial<Record<StrategyId, number[]>> = {}

function timestamp() {
  return new Date().toISOString()
}

function cloneScenario(scenario: MissionScenario) {
  return structuredClone(scenario)
}

function clearStreamTimers(scenarioId: StrategyId) {
  streamHandles[scenarioId]?.forEach((handle) => window.clearTimeout(handle))
  streamHandles[scenarioId] = []
}

function selectRoutePoint(scenario: MissionScenario, progress: number) {
  const points = scenario.route.actual.length
    ? scenario.route.actual
    : scenario.route.planned

  if (!points.length) {
    return scenario.route.live
  }

  const index = Math.max(
    0,
    Math.min(points.length - 1, Math.round(progress * (points.length - 1))),
  )

  return points[index]
}

function syncControlStates(
  scenario: MissionScenario,
  streamStatus: PhaseThreeRuntimeState['streamStatus'],
) {
  return {
    ...scenario,
    controls: scenario.controls.map((action) => {
      if (action.id.endsWith('-start')) {
        if (streamStatus === 'streaming' || streamStatus === 'connecting') {
          return {
            ...action,
            label: '运行中',
            hint: '本地 execution stream 已接管状态更新',
            state: 'disabled' as const,
          }
        }

        if (streamStatus === 'paused') {
          return {
            ...action,
            label: '继续任务',
            hint: '恢复本地 execution stream',
            state: 'primary' as const,
          }
        }

        if (streamStatus === 'completed') {
          return {
            ...action,
            label: '已完成',
            hint: '当前执行链已完成前端侧演示',
            state: 'muted' as const,
          }
        }
      }

      if (action.id.endsWith('-stop') || action.id.endsWith('-hold')) {
        return {
          ...action,
          state:
            streamStatus === 'streaming' || streamStatus === 'connecting'
              ? ('secondary' as const)
              : ('muted' as const),
        }
      }

      return action
    }),
  }
}

function appendAssistantMessage(
  scenario: MissionScenario,
  title: string,
  body: string,
  tone: 'neutral' | 'highlight' | 'warning',
) {
  return {
    ...scenario,
    assistantMessages: [
      {
        id: `${scenario.id}-${title}-${Date.now()}`,
        role: 'system' as const,
        title,
        body,
        timestamp: new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        tone,
      },
      ...scenario.assistantMessages.slice(0, 3),
    ],
  }
}

interface MissionUiState {
  selectedScenarioId: StrategyId
  scenarios: ScenarioRecord
  phaseThreeRuntime: RuntimeRecord
  selectScenario: (scenarioId: StrategyId) => void
  primeScenario: (scenario: MissionScenario) => void
  resetScenario: (scenario: MissionScenario) => void
  updateDraftText: (scenario: MissionScenario, text: string) => void
  runTaskParse: (scenario: MissionScenario) => Promise<void>
  triggerVoiceTranscript: (scenario: MissionScenario) => Promise<void>
  handleControlAction: (scenario: MissionScenario, actionId: string) => void
}

export const useMissionStore = create<MissionUiState>((set, get) => ({
  selectedScenarioId: 'astar',
  scenarios: {},
  phaseThreeRuntime: {},
  selectScenario: (selectedScenarioId) => set({ selectedScenarioId }),
  primeScenario: (scenario) =>
    set((state) => {
      if (state.scenarios[scenario.id]) {
        return state
      }

      return {
        scenarios: {
          ...state.scenarios,
          [scenario.id]: cloneScenario(scenario),
        },
        phaseThreeRuntime: {
          ...state.phaseThreeRuntime,
          [scenario.id]: createPhaseThreeRuntimeState(),
        },
      }
    }),
  resetScenario: (scenario) => {
    clearStreamTimers(scenario.id)

    set((state) => ({
      scenarios: {
        ...state.scenarios,
        [scenario.id]: cloneScenario(scenario),
      },
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...createPhaseThreeRuntimeState('Scenario reset to current deck snapshot.'),
          lastUpdatedAt: timestamp(),
        },
      },
    }))
  },
  updateDraftText: (scenario, text) =>
    set((state) => {
      const current = cloneScenario(state.scenarios[scenario.id] ?? scenario)
      current.taskInput.text = text
      current.assistantState = text.trim() ? 'parsing' : current.assistantState

      return {
        scenarios: {
          ...state.scenarios,
          [scenario.id]: current,
        },
      }
    }),
  runTaskParse: async (scenario) => {
    set((state) => ({
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...(state.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          parseStatus: 'parsing',
          lastUpdatedAt: timestamp(),
          lastNote: 'Local task parser is working on the current draft.',
        },
      },
    }))

    await new Promise((resolve) => {
      window.setTimeout(resolve, 420)
    })

    const current = get().scenarios[scenario.id] ?? scenario
    const result = emulateTaskParsing(current, current.taskInput.text)

    set((state) => ({
      scenarios: {
        ...state.scenarios,
        [scenario.id]: syncControlStates(result.scenario, state.phaseThreeRuntime[scenario.id]?.streamStatus ?? 'idle'),
      },
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...(state.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          parseStatus: 'ready',
          lastUpdatedAt: timestamp(),
          lastNote: result.note,
        },
      },
    }))
  },
  triggerVoiceTranscript: async (scenario) => {
    set((state) => ({
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...(state.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          voiceStatus: 'listening',
          lastUpdatedAt: timestamp(),
          lastNote: 'Local ASR emulator is listening.',
        },
      },
    }))

    await new Promise((resolve) => {
      window.setTimeout(resolve, 320)
    })

    set((state) => ({
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...(state.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          voiceStatus: 'transcribing',
          lastUpdatedAt: timestamp(),
          lastNote: 'Local ASR emulator is transcribing.',
        },
      },
    }))

    await new Promise((resolve) => {
      window.setTimeout(resolve, 380)
    })

    const current = get().scenarios[scenario.id] ?? scenario
    const result = emulateVoiceTranscription(current)

    set((state) => ({
      scenarios: {
        ...state.scenarios,
        [scenario.id]: syncControlStates(result.scenario, state.phaseThreeRuntime[scenario.id]?.streamStatus ?? 'idle'),
      },
      phaseThreeRuntime: {
        ...state.phaseThreeRuntime,
        [scenario.id]: {
          ...(state.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          voiceStatus: 'ready',
          lastUpdatedAt: timestamp(),
          lastNote: result.note,
        },
      },
    }))
  },
  handleControlAction: (scenario, actionId) => {
    const state = get()
    const current = cloneScenario(state.scenarios[scenario.id] ?? scenario)

    if (actionId.endsWith('-reset')) {
      get().resetScenario(scenario)
      return
    }

    if (actionId.endsWith('-stop') || actionId.endsWith('-hold')) {
      clearStreamTimers(scenario.id)

      set((store) => ({
        scenarios: {
          ...store.scenarios,
          [scenario.id]: appendAssistantMessage(
            syncControlStates(current, 'paused'),
            '执行流已暂停',
            '当前只暂停前端侧 local execution stream，不会影响任何真实训练或执行进程。',
            'warning',
          ),
        },
        phaseThreeRuntime: {
          ...store.phaseThreeRuntime,
          [scenario.id]: {
            ...(store.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
            streamStatus: 'paused',
            lastUpdatedAt: timestamp(),
            lastNote: 'Local execution stream paused.',
          },
        },
      }))
      return
    }

    if (actionId.endsWith('-start')) {
      const frames = buildExecutionFrames(current)

      if (!frames.length) {
        set((store) => ({
          scenarios: {
            ...store.scenarios,
            [scenario.id]: appendAssistantMessage(
              current,
              '执行链仍为预留',
              'Hybrid 目前只保留入口与架构位置，尚未进入真实执行链联调。',
              'warning',
            ),
          },
          phaseThreeRuntime: {
            ...store.phaseThreeRuntime,
            [scenario.id]: {
              ...(store.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
              streamStatus: 'idle',
              lastUpdatedAt: timestamp(),
              lastNote: 'This strategy keeps a reserved execution placeholder.',
            },
          },
        }))
        return
      }

      clearStreamTimers(scenario.id)

      set((store) => ({
        scenarios: {
          ...store.scenarios,
          [scenario.id]: syncControlStates(current, 'connecting'),
        },
        phaseThreeRuntime: {
          ...store.phaseThreeRuntime,
          [scenario.id]: {
            ...(store.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
            streamStatus: 'connecting',
            lastUpdatedAt: timestamp(),
            lastNote: 'Local execution stream is connecting.',
          },
        },
      }))

      streamHandles[scenario.id] = frames.map((frame, frameIndex) =>
        window.setTimeout(() => {
          const latest = cloneScenario(get().scenarios[scenario.id] ?? scenario)
          const livePoint = selectRoutePoint(latest, frame.progress)
          const nextScenario = syncControlStates(
            {
              ...latest,
              assistantState: 'planned',
              runtime: {
                ...latest.runtime,
                status: frame.taskStatus,
                executionPhase: frame.executionPhase,
                progress: frame.progress,
                goalDistance: frame.goalDistance,
                position: livePoint,
              },
              route: {
                ...latest.route,
                live: livePoint,
              },
              events: [
                {
                  id: `${scenario.id}-stream-${frame.executionPhase}-${frameIndex}`,
                  title: frame.executionPhase,
                  detail: frame.note,
                  timestamp: new Date().toLocaleTimeString('zh-CN', {
                    hour: '2-digit',
                    minute: '2-digit',
                  }),
                  severity: frame.taskStatus === 'completed' ? 'success' : 'info',
                  status: frame.taskStatus === 'completed' ? 'completed' : 'active',
                },
                ...latest.events.slice(0, 5),
              ],
              assistantMessages: [frame.message, ...latest.assistantMessages.slice(0, 3)],
              report: {
                ...latest.report,
                success: frame.taskStatus === 'completed' ? true : latest.report.success,
                nextStep:
                  frame.taskStatus === 'completed'
                    ? '下一步可把本地 execution stream 替换为真实 WebSocket / mission status backend。'
                    : latest.report.nextStep,
              },
            },
            frameIndex === frames.length - 1 ? 'completed' : 'streaming',
          )

          set((store) => ({
            scenarios: {
              ...store.scenarios,
              [scenario.id]: nextScenario,
            },
            phaseThreeRuntime: {
              ...store.phaseThreeRuntime,
              [scenario.id]: {
                ...(store.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
                streamStatus: frameIndex === frames.length - 1 ? 'completed' : 'streaming',
                lastUpdatedAt: timestamp(),
                lastNote: frame.note,
              },
            },
          }))
        }, frame.delayMs),
      )

      return
    }

    const noteScenario = appendAssistantMessage(
      current,
      '本地操作说明',
      `已记录 ${actionId}，当前仅更新前端侧说明与状态，不触发浏览器外部工具或真实执行接口。`,
      'neutral',
    )

    set((store) => ({
      scenarios: {
        ...store.scenarios,
        [scenario.id]: noteScenario,
      },
      phaseThreeRuntime: {
        ...store.phaseThreeRuntime,
        [scenario.id]: {
          ...(store.phaseThreeRuntime[scenario.id] ?? createPhaseThreeRuntimeState()),
          lastUpdatedAt: timestamp(),
          lastNote: `Handled local control action ${actionId}.`,
        },
      },
    }))
  },
}))
