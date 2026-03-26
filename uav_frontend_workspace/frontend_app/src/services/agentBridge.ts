import type { AgentBridgeReservation } from '@/types/integration'

export const phaseThreeBridges: AgentBridgeReservation[] = [
  {
    id: 'phase3-llm-parse',
    title: '任务解析 bridge',
    endpoint: '/api/task/parse',
    method: 'POST',
    status: 'reserved',
    purpose: '待第一阶段 UI 稳定后，再接入真实的 LLM 任务解析与优先级规划。',
  },
  {
    id: 'phase3-voice-transcribe',
    title: '语音转写 bridge',
    endpoint: '/api/voice/transcribe',
    method: 'POST',
    status: 'reserved',
    purpose: '后续接入 ASR 流程，但不暴露凭证，也不让语音绕过用户确认。',
  },
  {
    id: 'phase3-mission-stream',
    title: '执行状态 WebSocket',
    endpoint: '/ws/mission/:id',
    method: 'WS',
    status: 'reserved',
    purpose: '待执行侧编排准备完成后，再流式同步任务状态、无人机位置与回放标记。',
  },
]
