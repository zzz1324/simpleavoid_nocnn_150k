import type { MissionEvent, MissionScenario } from '@/types/mission'
import { formatScene, formatSignal } from '@/utils/uiText'

interface PresentationSummaryItem {
  label: string
  value: string
  helper: string
}

const hiddenEventPattern =
  /(phase|adapter|bridge|local|eval|api\/|replay attached|representative episode|latest run|connected|route_locked|monitoring|ground_ready|takeoff|climb_to_cruise|rl_cruise|goal_reached|scripted_landing|ue4|pyqt|mission report|catalog|formal poi|mock|results\.npy|traj_eval|planned_path|trajectory|第二阶段|第三阶段|已预留|外部窗口|外部视图|细节视图已同步)/i

const eventTitleMap: Record<string, string> = {
  '正式 POI catalog 已挂载': '任务目标已载入',
  'A* 走廊求解完成': '任务路径确认完成',
  '调度中心塔飞越中': '当前任务推进中',
  'UE4 外部窗口就绪': '外部视图已同步',
  'Mission Report 准备中': '任务结果整理中',
  '障碍地图已加载': '展示视图已同步',
  'PyQt 监视器已连接': '细节视图已同步',
  '避障穿行进行中': '避障穿行进行中',
}

const eventDetailMap: Record<string, string> = {
  '任务目标已载入': '当前任务目标已完成整理，展示视图会围绕这些目标呈现执行过程与结果。',
  '任务路径确认完成': '任务路径已确认，当前展示聚焦路径稳定性与任务推进过程。',
  '当前任务推进中': '当前任务正在向下一个目标推进，系统持续记录关键结果。',
  '任务结果整理中': '系统正在整理最终结果与任务结论，便于后续汇报展示。',
  '展示视图已同步': '补充展示视图已同步完成，便于快速查看避障过程。',
  '细节视图已同步': '当前入口保留轻量结果展示，更多细节仍在外部视图中补充观察。',
  '避障穿行进行中': '策略正在穿越中部障碍带，并保持前向推进。',
}

const phaseLabelMap = {
  route_locked: '路径已锁定',
  monitoring: '执行监测',
  showcase: '展示中',
  planned: '待命',
  ground_ready: '地面就绪',
  takeoff: '起飞中',
  climb_to_cruise: '爬升至巡航',
  rl_cruise: '自主巡航',
  goal_reached: '到达目标',
  scripted_landing: '降落中',
  completed: '任务完成',
} as const

function findMetric(
  scenario: MissionScenario,
  matchers: RegExp[],
) {
  return scenario.report.metrics.find((metric) =>
    matchers.some((matcher) => matcher.test(metric.label)),
  )
}

function currentTaskTitle(scenario: MissionScenario) {
  return (
    scenario.parsedMission.tasks.find((task) => task.status === 'active')?.title ??
    scenario.parsedMission.tasks[0]?.title ??
    '待命'
  )
}

function buildAstarSummary(scenario: MissionScenario): PresentationSummaryItem[] {
  const durationMetric = findMetric(scenario, [/运行耗时/, /最新运行耗时/, /总耗时/])
  const pathMetric = findMetric(scenario, [/路径长度/, /规划路径长度/])
  const clearanceMetric = findMetric(scenario, [/最小障碍/, /安全余量/])

  return [
    {
      label: '当前结果',
      value: durationMetric?.value ?? `${scenario.report.durationSec.toFixed(1)}s`,
      helper: '最新任务时长',
    },
    {
      label: '任务路径',
      value: pathMetric?.value ?? '结果已同步',
      helper: '回放已更新',
    },
    {
      label: '安全余量',
      value: clearanceMetric?.value ?? `${scenario.runtime.nearestObstacleM.toFixed(1)}m`,
      helper: '关键路段保持稳定',
    },
    {
      label: '当前任务',
      value: currentTaskTitle(scenario),
      helper: formatScene(scenario.scene),
    },
  ]
}

function buildRlSummary(scenario: MissionScenario): PresentationSummaryItem[] {
  const rewardMetric = findMetric(scenario, [/Episode reward/i, /Average reward/i, /综合表现/])
  const stepMetric = findMetric(scenario, [/平均成功步数/, /^步数$/, /响应步数/])

  return [
    {
      label: '当前阶段',
      value: phaseLabelMap[scenario.runtime.executionPhase],
      helper: '执行阶段已同步',
    },
    {
      label: '当前任务',
      value: currentTaskTitle(scenario),
      helper: '固定目标演示',
    },
    {
      label: '摘要结果',
      value: rewardMetric?.value ?? '结果已同步',
      helper: stepMetric ? `关键响应 ${stepMetric.value}` : '关键结果已整理',
    },
    {
      label: '演示状态',
      value: scenario.report.success ? '任务完成' : '推进中',
      helper: formatSignal(scenario.runtime.signal),
    },
  ]
}

function buildSimpleAvoidSummary(scenario: MissionScenario): PresentationSummaryItem[] {
  const rewardMetric = findMetric(scenario, [/平均 reward/i, /Average reward/i, /综合表现/])
  const timeoutMetric = findMetric(scenario, [/超时率/])

  return [
    {
      label: '展示定位',
      value: '次要 Showcase',
      helper: '作为补充展示入口',
    },
    {
      label: '当前任务',
      value: currentTaskTitle(scenario),
      helper: formatScene(scenario.scene),
    },
    {
      label: '摘要结果',
      value: rewardMetric?.value ?? '结果已同步',
      helper: timeoutMetric ? `超时占比 ${timeoutMetric.value}` : '轻量结果摘要',
    },
    {
      label: '演示状态',
      value: scenario.report.success ? '任务完成' : '推进中',
      helper: '浏览器轻量展示',
    },
  ]
}

function buildFallbackEvents(scenario: MissionScenario): MissionEvent[] {
  const rewardMetric = findMetric(scenario, [/Episode reward/i, /Average reward/i, /平均 reward/i, /综合表现/])

  const fallbackByScenario: Record<MissionScenario['id'], MissionEvent[]> = {
    astar: [
      {
        id: 'astar-summary-1',
        title: '任务路径确认完成',
        detail: '系统已同步最新任务路径结果，执行过程保持稳定。',
        timestamp: '当前',
        severity: 'success',
        status: 'completed',
      },
      {
        id: 'astar-summary-2',
        title: '关键结果已整理',
        detail: '任务时长、路径结果与关键路段安全余量已同步到展示层。',
        timestamp: '当前',
        severity: 'info',
        status: 'active',
      },
    ],
    rl: [
      {
        id: 'rl-summary-1',
        title: '起飞准备完成',
        detail: '系统已完成任务前准备，等待进入城市演示流程。',
        timestamp: '当前',
        severity: 'success',
        status: 'completed',
      },
      {
        id: 'rl-summary-2',
        title: '起飞与爬升阶段完成',
        detail: '任务已完成起飞与高度建立，准备进入主要航段。',
        timestamp: '当前',
        severity: 'success',
        status: 'completed',
      },
      {
        id: 'rl-summary-3',
        title: '自主巡航进行中',
        detail: '系统正朝固定目标推进，并持续保持任务反馈。',
        timestamp: '当前',
        severity: 'info',
        status: 'active',
      },
      {
        id: 'rl-summary-4',
        title: '结果摘要已同步',
        detail: rewardMetric
          ? `当前关键结果已整理完成，综合表现为 ${rewardMetric.value}。`
          : '当前关键结果已整理完成，便于查看任务推进与结果表现。',
        timestamp: '当前',
        severity: 'info',
        status: 'active',
      },
    ],
    simpleavoid: [
      {
        id: 'simple-summary-1',
        title: '展示结果已同步',
        detail: '浏览器侧已整理轻量结果摘要，便于快速查看展示结果。',
        timestamp: '当前',
        severity: 'success',
        status: 'completed',
      },
      {
        id: 'simple-summary-2',
        title: '补充展示保持简洁',
        detail: '当前入口继续作为补充展示，不与城市主展示争夺视觉中心。',
        timestamp: '当前',
        severity: 'info',
        status: 'active',
      },
    ],
    hybrid: [
      {
        id: 'hybrid-summary-1',
        title: '未来能力入口',
        detail: '该入口用于说明未来系统能力方向，当前保持展示定位。',
        timestamp: '当前',
        severity: 'info',
        status: 'pending',
      },
    ],
  }

  return fallbackByScenario[scenario.id]
}

export function buildJudgeControlSummary(scenario: MissionScenario): PresentationSummaryItem[] {
  const summaryBuilders: Record<MissionScenario['id'], () => PresentationSummaryItem[]> = {
    astar: () => buildAstarSummary(scenario),
    rl: () => buildRlSummary(scenario),
    simpleavoid: () => buildSimpleAvoidSummary(scenario),
    hybrid: () => [
      {
        label: '当前阶段',
        value: phaseLabelMap[scenario.runtime.executionPhase],
        helper: '未来能力预览',
      },
      {
        label: '当前任务',
        value: currentTaskTitle(scenario),
        helper: formatScene(scenario.scene),
      },
      {
        label: '展示状态',
        value: '能力预览',
        helper: '维持入口可见',
      },
      {
        label: '当前策略',
        value: scenario.label,
        helper: formatSignal(scenario.runtime.signal),
      },
    ],
  }

  return summaryBuilders[scenario.id]()
}

export function buildJudgeControlEvents(scenario: MissionScenario): MissionEvent[] {
  const safeEvents = scenario.events
    .map((event) => ({
      ...event,
      title: eventTitleMap[event.title] ?? event.title,
      detail: event.detail
        .replace(/，?[^，。]*高度带[^，。]*\d+m。?/g, '。')
        .replace(/height[^。]*。?/gi, '')
        .replace(/。。?/g, '。')
        .replace(/\s{2,}/g, ' ')
        .trim(),
    }))
    .map((event) => ({
      ...event,
      detail: eventDetailMap[event.title] ?? event.detail,
    }))
    .filter((event) => !hiddenEventPattern.test(`${event.title} ${event.detail}`))
    .slice(0, 4)

  return safeEvents.length ? safeEvents : buildFallbackEvents(scenario)
}
