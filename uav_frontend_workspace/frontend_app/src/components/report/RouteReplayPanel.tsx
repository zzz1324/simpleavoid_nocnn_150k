import type { PoiCatalog, MissionScenario } from '@/types/mission'
import { MissionMapPanel } from '@/components/map/MissionMapPanel'

interface RouteReplayPanelProps {
  scenario: MissionScenario
  catalog: PoiCatalog
}

export function RouteReplayPanel({ scenario, catalog }: RouteReplayPanelProps) {
  return (
    <div className="route-replay-panel">
      <MissionMapPanel
        catalog={catalog}
        presentation="report"
        presentationMode
        scenario={scenario}
      />
    </div>
  )
}
