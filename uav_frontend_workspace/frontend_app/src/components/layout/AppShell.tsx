import { useEffect } from 'react'
import { Outlet } from 'react-router-dom'
import { TopStatusBar } from '@/components/layout/TopStatusBar'
import { useMissionDeck } from '@/hooks/useMissionDeck'
import { useMissionStore } from '@/stores/missionStore'
import type { MissionDeckSnapshot, MissionScenario } from '@/types/mission'

export interface AppShellContext {
  snapshot: MissionDeckSnapshot
  activeScenario: MissionScenario
}

export function AppShell() {
  const { data, isLoading, error } = useMissionDeck()
  const selectedScenarioId = useMissionStore((state) => state.selectedScenarioId)
  const storedScenario = useMissionStore((state) => state.scenarios[selectedScenarioId])
  const primeScenario = useMissionStore((state) => state.primeScenario)
  const baseScenario = data?.scenarios[selectedScenarioId]

  useEffect(() => {
    if (baseScenario) {
      primeScenario(baseScenario)
    }
  }, [baseScenario, primeScenario])

  if (isLoading || !data) {
    return (
      <div className="app-shell app-shell--state">
        <div className="app-shell__state-card">
          <p className="page-eyebrow">正在加载任务控制台</p>
          <h2>Mission Control 正在准备展示界面</h2>
          <p>系统正在整理城市任务视图与当前任务上下文，请稍候进入主界面。</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="app-shell app-shell--state">
        <div className="app-shell__state-card">
          <p className="page-eyebrow">任务面板不可用</p>
          <h2>无法加载任务数据</h2>
          <p>{error instanceof Error ? error.message : '未知加载错误'}</p>
        </div>
      </div>
    )
  }

  const activeScenario = storedScenario ?? baseScenario!

  return (
    <div className="app-shell">
      <div className="app-shell__backdrop" />
      <TopStatusBar activeScenario={activeScenario} snapshot={data} />
      <main className="app-shell__content">
        <Outlet context={{ snapshot: data, activeScenario }} />
      </main>
    </div>
  )
}
