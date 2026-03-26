import type {
  AssistantMessage,
  AssistantState,
  DeployMode,
  MissionTaskStatus,
  RuntimePhase,
  SceneId,
  TaskLifecycle,
  WindowSurfaceState,
} from '@/types/mission'

const sceneLabelMap: Record<SceneId, string> = {
  CityEnviron: 'CityEnviron 城市场景',
  SimpleAvoid: 'SimpleAvoid 避障场景',
}

const lifecycleLabelMap: Record<TaskLifecycle, string> = {
  idle: '待命',
  parsing: '解析中',
  planned: '已规划',
  running: '运行中',
  completed: '已完成',
  failed: '执行失败',
}

const assistantStateLabelMap: Record<AssistantState, string> = {
  idle: '待命',
  listening: '监听中',
  parsing: '解析中',
  clarification_needed: '待澄清',
  planned: '已规划',
}

const taskStatusLabelMap: Record<MissionTaskStatus, string> = {
  queued: '待执行',
  active: '进行中',
  completed: '已完成',
  reserved: '预留',
}

const signalLabelMap: Record<'stable' | 'adaptive' | 'preview', string> = {
  stable: '稳定',
  adaptive: '自适应',
  preview: '预览',
}

const windowStateLabelMap: Record<WindowSurfaceState, string> = {
  hidden: '隐藏',
  optional: '可选',
  requested: '已请求',
  live: '已开启',
  reserved: '预留',
}

const executionPhaseLabelMap: Record<RuntimePhase, string> = {
  route_locked: 'route_locked / 路径已锁定',
  monitoring: 'monitoring / 监测中',
  showcase: 'showcase / 展示中',
  planned: 'planned / 预留',
  ground_ready: 'ground_ready / 地面就绪',
  takeoff: 'takeoff / 起飞',
  climb_to_cruise: 'climb_to_cruise / 爬升至巡航',
  rl_cruise: 'rl_cruise / RL 巡航',
  goal_reached: 'goal_reached / 到达目标',
  scripted_landing: 'scripted_landing / 脚本降落',
  completed: 'completed / 完成',
}

const roleLabelMap: Record<AssistantMessage['role'], string> = {
  user: '用户',
  agent: '任务助手',
  system: '系统',
}

const deployModeLabelMap: Record<DeployMode, string> = {
  Simulation: 'Simulation 仿真',
  HITL: 'HITL 半实物',
  'Real-Ready': 'Real-Ready 真机预留',
}

export function formatScene(scene: SceneId) {
  return sceneLabelMap[scene]
}

export function formatLifecycle(status: TaskLifecycle) {
  return lifecycleLabelMap[status]
}

export function formatAssistantState(state: AssistantState) {
  return assistantStateLabelMap[state]
}

export function formatTaskStatus(status: MissionTaskStatus) {
  return taskStatusLabelMap[status]
}

export function formatSignal(signal: 'stable' | 'adaptive' | 'preview') {
  return signalLabelMap[signal]
}

export function formatWindowState(state: WindowSurfaceState) {
  return windowStateLabelMap[state]
}

export function formatExecutionPhase(phase: RuntimePhase) {
  return executionPhaseLabelMap[phase]
}

export function formatAssistantRole(role: AssistantMessage['role']) {
  return roleLabelMap[role]
}

export function formatDeployMode(mode: DeployMode) {
  return deployModeLabelMap[mode]
}
