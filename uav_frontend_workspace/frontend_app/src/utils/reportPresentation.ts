import type { FactItem, MissionEvent, MissionReportMetric, MissionScenario } from '@/types/mission'

interface JudgeSummaryFact {
  label: string
  value: string
}

interface JudgeSummaryModel {
  statusLabel: string
  title: string
  summary: string
  facts: JudgeSummaryFact[]
  highlights: string[]
}

interface JudgeInsightModel {
  facts: FactItem[]
  narrative: string
  recommendation: string
}

interface JudgeHeroModel {
  eyebrow: string
  summary: string
  statusLabel: string
  currentTaskTitle: string
}

interface JudgeReportViewModel {
  hero: JudgeHeroModel
  summary: JudgeSummaryModel
  metrics: MissionReportMetric[]
  insight: JudgeInsightModel
  events: MissionEvent[]
}

const engineeringPattern =
  /(mock|adapter|bridge|emulator|\/api\/|formal poi|poi 来源|catalog|高度带|已接入|预留|规划中|第二阶段|第三阶段|ue4|pyqt|local|eval|results\.npy|traj_eval|planned_path|trajectory|report agent|fact layer|summary layer|latest run|connected|source path)/i

const hiddenEventPattern =
  /(real replay attached|latest run|mission report|外部视图已同步)/i

const titleMap: Record<string, string> = {
  ground_ready: '起飞准备完成',
  'takeoff -> climb_to_cruise': '起飞与爬升完成',
  rl_cruise: '自主巡航进行中',
  goal_reached: '接近目标区域',
  scripted_landing: '任务收尾中',
  '正式 POI catalog 已挂载': '任务目标已载入',
  'A* 走廊求解完成': '任务路径确认完成',
  'Mission Report 准备中': '任务结果整理中',
  'UE4 外部窗口就绪': '外部视图已同步',
}

function formatSeconds(value: number) {
  return `${value.toFixed(1)}s`
}

function formatMeters(value: number) {
  return `${value.toFixed(1)}m`
}

function flatTrend(value: number) {
  return Array.from({ length: 5 }, () => value)
}

function findMetric(
  scenario: MissionScenario,
  matchers: RegExp[],
) {
  return scenario.report.metrics.find((metric) =>
    matchers.some((matcher) => matcher.test(metric.label)),
  )
}

function getCurrentTaskTitle(scenario: MissionScenario) {
  return (
    scenario.parsedMission.tasks.find((task) => task.status === 'active')?.title ??
    scenario.parsedMission.tasks[0]?.title ??
    scenario.parsedMission.intent
  )
}

function getStatusLabel(scenario: MissionScenario) {
  if (scenario.report.success) {
    return '任务完成'
  }

  return scenario.id === 'hybrid' ? '能力预览' : '结果回放'
}

function getHeroSummary(scenario: MissionScenario, currentTaskTitle: string) {
  const heroSummaryMap: Record<MissionScenario['id'], string> = {
    astar: `系统已完成 ${currentTaskTitle} 的结果汇总，报告聚焦任务完成度、关键路径结果与任务结论。`,
    rl: `系统已整理 ${currentTaskTitle} 的执行结果，报告聚焦目标推进、关键结果与任务结论。`,
    simpleavoid: `系统已汇总 ${currentTaskTitle} 的关键结果，便于快速查看任务完成情况与核心结论。`,
    hybrid: `系统已整理当前展示任务的结果框架，用于统一查看任务摘要、关键结果与后续建议。`,
  }

  return heroSummaryMap[scenario.id]
}

function getSummaryCopy(scenario: MissionScenario) {
  const summaryMap: Record<MissionScenario['id'], string> = {
    astar: '本次任务以稳定路径规划为主线，重点呈现任务顺序、目标完成度与关键结果的一致性。',
    rl: '本次任务聚焦固定目标推进过程，重点呈现任务节奏、目标逼近与关键结果表现。',
    simpleavoid: '本次任务聚焦紧凑障碍场景中的任务完成情况，重点呈现结果摘要与避障表现。',
    hybrid: '本页用于汇总未来融合任务的展示框架，重点说明目标、结果与后续方向。',
  }

  return summaryMap[scenario.id]
}

function getSummaryHighlights(scenario: MissionScenario) {
  const pathMetric = findMetric(scenario, [/路径长度/, /规划路径长度/])
  const safetyMetric = findMetric(scenario, [/最小障碍/, /安全余量/])
  const rewardMetric = findMetric(scenario, [/Episode reward/i, /Average reward/i, /平均 reward/i])
  const stepMetric = findMetric(scenario, [/平均成功步数/, /^步数$/])

  const highlightMap: Record<MissionScenario['id'], string[]> = {
    astar: [
      `任务目标按既定顺序完成，完成 ${scenario.report.completedTargets} 个目标。`,
      pathMetric
        ? `任务路径覆盖 ${pathMetric.value}，执行过程保持稳定。`
        : '任务路径保持稳定，关键阶段推进清晰。',
      safetyMetric
        ? `关键路段安全余量保持 ${safetyMetric.value}。`
        : '关键路段始终保持清晰的安全余量。',
    ],
    rl: [
      `固定目标演示已完成 ${scenario.report.completedTargets} 个目标，任务推进过程清晰可见。`,
      rewardMetric
        ? `综合表现达到 ${rewardMetric.value}，适合用于说明实时响应能力。`
        : '中段巡航与目标逼近保持连贯，任务响应表现稳定。',
      stepMetric
        ? `关键任务响应长度为 ${stepMetric.value}，目标逼近过程清晰可见。`
        : '关键路段的任务响应与结果回放保持一致。',
    ],
    simpleavoid: [
      `紧凑障碍场景已完成 ${scenario.report.completedTargets} 个目标，结果摘要简洁清晰。`,
      rewardMetric
        ? `综合表现达到 ${rewardMetric.value}，有利于说明避障展示效果。`
        : '关键结果聚焦于目标完成情况与避障表现。',
      '整页结果表达聚焦任务结论，便于作为补充展示页面使用。',
    ],
    hybrid: [
      '当前报告用于展示未来融合任务的结果框架。',
      '主页面聚焦目标、结果与整体演示语言的一致性。',
      '工程实现细节已默认收起，不参与当前展示。',
    ],
  }

  return highlightMap[scenario.id]
}

function createMetric(
  label: string,
  value: string,
  note: string,
  trend: number[],
): MissionReportMetric {
  return { label, value, note, trend }
}

function getJudgeMetrics(scenario: MissionScenario) {
  const report = scenario.report
  const totalTargets = Math.max(
    scenario.parsedMission.tasks.length,
    report.completedTargets + report.failedTargets,
    1,
  )
  const pathMetric = findMetric(scenario, [/路径长度/, /规划路径长度/])
  const safetyMetric = findMetric(scenario, [/最小障碍/, /安全余量/])
  const replanMetric = findMetric(scenario, [/重规划次数/])
  const rewardMetric = findMetric(scenario, [/Episode reward/i, /Average reward/i, /平均 reward/i])
  const stepMetric = findMetric(scenario, [/平均成功步数/, /^步数$/])
  const timeoutMetric = findMetric(scenario, [/超时率/])

  const baseMetrics: MissionReportMetric[] = [
    createMetric('总耗时', formatSeconds(report.durationSec), '任务全程', flatTrend(report.durationSec)),
    createMetric(
      '目标完成度',
      `${report.completedTargets}/${totalTargets}`,
      '已完成任务目标',
      flatTrend(report.completedTargets),
    ),
  ]

  const scenarioMetrics: Record<MissionScenario['id'], MissionReportMetric[]> = {
    astar: [
      ...(pathMetric
        ? [createMetric('任务路径', pathMetric.value, '回放结果', pathMetric.trend)]
        : []),
      ...(safetyMetric
        ? [createMetric('安全余量', safetyMetric.value, '关键路段', safetyMetric.trend)]
        : []),
      ...(replanMetric
        ? [createMetric('路径调整次数', replanMetric.value, '执行过程', replanMetric.trend)]
        : []),
    ],
    rl: [
      createMetric(
        '最近安全余量',
        formatMeters(scenario.runtime.nearestObstacleM),
        '关键路段',
        flatTrend(Number(scenario.runtime.nearestObstacleM.toFixed(1))),
      ),
      ...(rewardMetric
        ? [createMetric('综合表现', rewardMetric.value, '关键结果', rewardMetric.trend)]
        : []),
      ...(stepMetric
        ? [createMetric('响应步数', stepMetric.value, '目标逼近过程', stepMetric.trend)]
        : []),
    ],
    simpleavoid: [
      ...(rewardMetric
        ? [createMetric('综合表现', rewardMetric.value, '关键结果', rewardMetric.trend)]
        : []),
      ...(timeoutMetric
        ? [createMetric('超时占比', timeoutMetric.value, '任务收尾情况', timeoutMetric.trend)]
        : []),
      createMetric(
        '最近安全余量',
        formatMeters(scenario.runtime.nearestObstacleM),
        '障碍环境',
        flatTrend(Number(scenario.runtime.nearestObstacleM.toFixed(1))),
      ),
    ],
    hybrid: [
      createMetric('总耗时', formatSeconds(report.durationSec), '结果框架', flatTrend(report.durationSec)),
      createMetric('目标完成度', `${report.completedTargets}`, '当前展示任务', flatTrend(report.completedTargets)),
    ],
  }

  return [...baseMetrics, ...scenarioMetrics[scenario.id]]
    .filter((metric) => !engineeringPattern.test(`${metric.label} ${metric.note}`))
    .slice(0, 5)
}

function getJudgeInsight(scenario: MissionScenario, currentTaskTitle: string): JudgeInsightModel {
  const report = scenario.report
  const pathMetric = findMetric(scenario, [/路径长度/, /规划路径长度/])
  const safetyMetric = findMetric(scenario, [/最小障碍/, /安全余量/])
  const rewardMetric = findMetric(scenario, [/Episode reward/i, /Average reward/i, /平均 reward/i])
  const stepMetric = findMetric(scenario, [/平均成功步数/, /^步数$/])

  const narrativeMap: Record<MissionScenario['id'], string> = {
    astar: `本次任务以稳定规划为主线，系统按既定顺序完成城市巡检目标。报告显示总耗时 ${formatSeconds(report.durationSec)}${
      pathMetric ? `，任务路径 ${pathMetric.value}` : ''
    }${safetyMetric ? `，关键路段安全余量 ${safetyMetric.value}` : ''}。`,
    rl: `本次任务聚焦固定目标演示与实时巡航过程。报告显示总耗时 ${formatSeconds(report.durationSec)}，已完成 ${report.completedTargets} 个目标${
      rewardMetric ? `，综合表现 ${rewardMetric.value}` : ''
    }${stepMetric ? `，关键响应长度 ${stepMetric.value}` : ''}。`,
    simpleavoid: `本次任务聚焦紧凑障碍场景下的结果回顾。报告显示总耗时 ${formatSeconds(report.durationSec)}，已完成 ${report.completedTargets} 个目标${
      rewardMetric ? `，综合表现 ${rewardMetric.value}` : ''
    }。`,
    hybrid: '本次报告用于展示未来融合任务的结果框架，当前重点是统一任务摘要、关键结果与演示语言。',
  }

  const recommendationMap: Record<MissionScenario['id'], string> = {
    astar: '后续建议：答辩时可继续强调任务顺序、路径稳定性和关键目标完成度。',
    rl: '后续建议：答辩时可继续强调固定目标推进过程与复杂环境中的动态响应。',
    simpleavoid: '后续建议：可结合障碍场景截图，补充说明避障过程与结果表现。',
    hybrid: '后续建议：继续把这一页作为未来能力展望，不必展开工程实现细节。',
  }

  return {
    facts: [
      { label: '策略', value: scenario.label },
      { label: '当前任务', value: currentTaskTitle },
      { label: '任务状态', value: getStatusLabel(scenario) },
      { label: '总耗时', value: formatSeconds(report.durationSec) },
    ],
    narrative: narrativeMap[scenario.id],
    recommendation: recommendationMap[scenario.id],
  }
}

function getJudgeEvents(scenario: MissionScenario) {
  const detailMap: Record<string, string> = {
    '任务目标已载入': '任务目标已完成整理，报告将围绕这些目标输出关键结果。',
    '优先级序列已确认': '任务顺序已完成整理，执行重点保持清晰。',
    '任务路径确认完成': '任务路径已确认，执行过程保持稳定。',
    '外部视图已同步': '任务相关视图已同步到当前展示界面。',
    '调度中心塔飞越中': '当前任务仍在推进，系统持续记录关键结果。',
    '任务结果整理中': '系统正在汇总最终结果与任务结论。',
    '起飞准备完成': '任务已完成起飞前准备，等待进入演示流程。',
    '起飞与爬升完成': '起飞与爬升阶段已完成，任务进入主要航段。',
    '自主巡航进行中': '系统正沿固定目标方向推进，并持续保持任务反馈。',
    '接近目标区域': '系统已接近目标区域，准备整理最终结果。',
    '任务收尾中': '系统正在完成任务收尾与结果整理。',
  }

  return scenario.events
    .map((event) => {
      const title = titleMap[event.title] ?? event.title

      return {
        ...event,
        title,
        detail: detailMap[title] ?? event.detail,
      }
    })
    .filter(
      (event) =>
        !engineeringPattern.test(`${event.title} ${event.detail}`) &&
        !hiddenEventPattern.test(`${event.title} ${event.detail}`),
    )
    .slice(0, 4)
}

export function buildJudgeReportViewModel(scenario: MissionScenario): JudgeReportViewModel {
  const currentTaskTitle = getCurrentTaskTitle(scenario)

  return {
    hero: {
      eyebrow: '任务执行报告',
      summary: getHeroSummary(scenario, currentTaskTitle),
      statusLabel: getStatusLabel(scenario),
      currentTaskTitle,
    },
    summary: {
      statusLabel: getStatusLabel(scenario),
      title: scenario.label,
      summary: getSummaryCopy(scenario),
      facts: [
        { label: '总耗时', value: formatSeconds(scenario.report.durationSec) },
        { label: '完成目标', value: String(scenario.report.completedTargets) },
        { label: '未完成目标', value: String(scenario.report.failedTargets) },
      ],
      highlights: getSummaryHighlights(scenario),
    },
    metrics: getJudgeMetrics(scenario),
    insight: getJudgeInsight(scenario, currentTaskTitle),
    events: getJudgeEvents(scenario),
  }
}
