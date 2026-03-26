import { Radar, ShieldCheck } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import type { MissionDeckSnapshot, MissionScenario } from '@/types/mission'
import { formatLifecycle } from '@/utils/uiText'

interface TopStatusBarProps {
  snapshot: MissionDeckSnapshot
  activeScenario: MissionScenario
}

export function TopStatusBar({
  activeScenario,
}: TopStatusBarProps) {
  return (
    <header className="top-status-bar">
      <div className="top-status-bar__brand">
        <div className="top-status-bar__logo">AU</div>
        <div>
          <div className="top-status-bar__eyebrow">人工智能赋能无人机导航</div>
          <strong>AUTMS 任务控制台</strong>
        </div>
      </div>

      <nav className="top-status-bar__nav">
        <NavLink
          className={({ isActive }) =>
            `top-status-bar__link ${isActive ? 'top-status-bar__link--active' : ''}`
          }
          to="/mission-control"
        >
          任务总控
        </NavLink>
        <NavLink
          className={({ isActive }) =>
            `top-status-bar__link ${isActive ? 'top-status-bar__link--active' : ''}`
          }
          to="/mission-report"
        >
          任务报告
        </NavLink>
      </nav>

      <div className="top-status-bar__status">
        <div className="status-chip">
          <Radar size={14} />
          {activeScenario.label}
        </div>
        <div className="status-chip">
          <ShieldCheck size={14} />
          {formatLifecycle(activeScenario.runtime.status)}
        </div>
      </div>
    </header>
  )
}
