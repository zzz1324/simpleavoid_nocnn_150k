import clsx from 'clsx'
import type { GeoPoint, MissionScenario, PoiCatalog, PoiCatalogEntry } from '@/types/mission'
import { formatExecutionPhase } from '@/utils/uiText'
import { MissionMapBackground } from './MissionMapBackground'
import { getMissionMapBackground } from './mapBackgrounds'

interface MissionMapPanelProps {
  scenario: MissionScenario
  catalog: PoiCatalog
  presentation: 'live' | 'report'
  presentationMode?: boolean
}

interface Bounds {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

interface PositionOptions {
  isSimpleAvoid: boolean
  presentationMode: boolean
  scene: MissionScenario['scene']
}

const CITY_ENVIRON_PRESENTATION_BOUNDS: Bounds = {
  minX: -240,
  maxX: 340,
  minY: -240,
  maxY: 240,
}

const CITY_ENVIRON_ART_DIRECTION = {
  centerX: 50,
  centerY: 50,
  scaleX: 0.82,
  scaleY: 0.84,
}

function getBounds(
  catalog: PoiCatalog,
  scenario: MissionScenario,
  presentationMode: boolean,
): Bounds {
  if (presentationMode && scenario.scene === 'CityEnviron') {
    return CITY_ENVIRON_PRESENTATION_BOUNDS
  }

  const routePoints = [
    ...scenario.route.planned,
    ...scenario.route.actual,
    scenario.route.live,
    scenario.route.start,
    scenario.route.goal,
  ]
  const xs = [
    ...catalog.formalPois.map((poi) => poi.coordXyM[0]),
    ...routePoints.map((point) => point.x),
  ]
  const ys = [
    ...catalog.formalPois.map((poi) => poi.coordXyM[1]),
    ...routePoints.map((point) => point.y),
  ]
  const padding = 36

  return {
    minX: Math.min(...xs) - padding,
    maxX: Math.max(...xs) + padding,
    minY: Math.min(...ys) - padding,
    maxY: Math.max(...ys) + padding,
  }
}

function formatPresentationPhase(phase: MissionScenario['runtime']['executionPhase']) {
  const phaseLabelMap = {
    route_locked: '路径锁定',
    monitoring: '执行监测',
    showcase: '展示中',
    planned: '待命',
    ground_ready: '地面就绪',
    takeoff: '起飞阶段',
    climb_to_cruise: '爬升至巡航',
    rl_cruise: '自主巡航',
    goal_reached: '到达目标',
    scripted_landing: '降落阶段',
    completed: '任务完成',
  } as const

  return phaseLabelMap[phase]
}

function normalizePoint(point: GeoPoint, bounds: Bounds) {
  const width = bounds.maxX - bounds.minX || 1
  const height = bounds.maxY - bounds.minY || 1

  return {
    x: ((point.x - bounds.minX) / width) * 100,
    y: 100 - ((point.y - bounds.minY) / height) * 100,
  }
}

function applyArtDirection(
  position: { x: number; y: number },
  presentationMode: boolean,
  scene: MissionScenario['scene'],
) {
  if (!presentationMode || scene !== 'CityEnviron') {
    return position
  }

  return {
    x:
      CITY_ENVIRON_ART_DIRECTION.centerX +
      (position.x - 50) * CITY_ENVIRON_ART_DIRECTION.scaleX,
    y:
      CITY_ENVIRON_ART_DIRECTION.centerY +
      (position.y - 50) * CITY_ENVIRON_ART_DIRECTION.scaleY,
  }
}

function pointToPosition(
  point: GeoPoint,
  bounds: Bounds,
  options: PositionOptions,
) {
  if (options.isSimpleAvoid) {
    return { x: point.x, y: 100 - point.y }
  }

  return applyArtDirection(
    normalizePoint(point, bounds),
    options.presentationMode,
    options.scene,
  )
}

function pointsToPolyline(
  points: GeoPoint[],
  bounds: Bounds,
  options: PositionOptions,
) {
  return points
    .map((point) => {
      const position = pointToPosition(point, bounds, options)
      return `${position.x},${position.y}`
    })
    .join(' ')
}

function getVisiblePois(
  catalog: PoiCatalog,
  taskPoiIds: Set<string>,
  options: PositionOptions,
) {
  if (options.isSimpleAvoid) {
    return [] as PoiCatalogEntry[]
  }

  if (options.presentationMode && options.scene === 'CityEnviron') {
    return catalog.formalPois.filter((poi) => taskPoiIds.has(poi.id))
  }

  return catalog.formalPois
}

export function MissionMapPanel({
  scenario,
  catalog,
  presentation,
  presentationMode = false,
}: MissionMapPanelProps) {
  const judgeMode = presentationMode || presentation === 'report'
  const bounds = getBounds(catalog, scenario, judgeMode)
  const isSimpleAvoid = scenario.scene === 'SimpleAvoid'
  const options: PositionOptions = {
    isSimpleAvoid,
    presentationMode: judgeMode,
    scene: scenario.scene,
  }
  const taskPoiIds = new Set(
    scenario.parsedMission.tasks
      .map((task) => task.poiId)
      .filter((poiId): poiId is string => Boolean(poiId)),
  )
  const route = scenario.route
  const plannedPath = pointsToPolyline(route.planned, bounds, options)
  const actualPath = pointsToPolyline(route.actual, bounds, options)
  const livePosition = pointToPosition(route.live, bounds, options)
  const currentTask =
    scenario.parsedMission.tasks.find((task) => task.status === 'active') ??
    scenario.parsedMission.tasks[0]
  const backgroundResource = getMissionMapBackground(scenario.scene, judgeMode)
  const usesPresentationBackdrop = Boolean(backgroundResource && !isSimpleAvoid)
  const visiblePois = getVisiblePois(catalog, taskPoiIds, options)

  return (
    <section
      className={clsx('surface-card', 'map-panel', {
        'map-panel--report': presentation === 'report',
        'map-panel--presentation': judgeMode,
      })}
    >
      <div className="panel-headline">
        <div>
          <p className="panel-eyebrow">
            {presentation === 'report'
              ? '任务回放'
              : judgeMode
                ? '任务视图'
                : '地图主视图'}
          </p>
          <h2>
            {isSimpleAvoid
              ? 'SimpleAvoid 展示视图'
              : presentation === 'report'
                ? '城市任务回放'
                : judgeMode
                ? 'City Mission Canvas'
                : '城市任务地图'}
          </h2>
        </div>
        <span className="panel-meta">
          {presentation === 'report'
            ? scenario.report.success
              ? '任务完成'
              : '结果回放'
            : judgeMode
              ? scenario.label
              : formatExecutionPhase(scenario.runtime.executionPhase)}
        </span>
      </div>

      <div
        className={clsx('map-panel__frame', {
          'map-panel__frame--art-directed': usesPresentationBackdrop,
        })}
      >
        {usesPresentationBackdrop ? <MissionMapBackground resource={backgroundResource!} /> : null}

        <svg
          aria-label={judgeMode ? '城市任务视图叠加层' : '任务地图'}
          className={clsx('map-panel__svg', {
            'map-panel__svg--overlay': usesPresentationBackdrop,
          })}
          preserveAspectRatio="none"
          role="img"
          viewBox="0 0 100 100"
        >
          <defs>
            <linearGradient id="plannedPath" x1="0%" x2="100%">
              <stop offset="0%" stopColor="#d6ecff" />
              <stop offset="100%" stopColor="#7fb7ff" />
            </linearGradient>
            <linearGradient id="actualPath" x1="0%" x2="100%">
              <stop offset="0%" stopColor="#ffd6a2" />
              <stop offset="100%" stopColor="#ffb067" />
            </linearGradient>
          </defs>

          {!usesPresentationBackdrop && (
            <rect x="0" y="0" width="100" height="100" rx="4" className="map-grid__bg" />
          )}

          {isSimpleAvoid ? (
            <>
              <path d="M0 50 H100" className="map-grid__axis" />
              <path d="M50 0 V100" className="map-grid__axis" />
              {route.simpleObstacles?.map((obstacle, index) => {
                const position = pointToPosition(obstacle, bounds, options)

                return (
                  <g key={`${obstacle.x}-${obstacle.y}`}>
                    {index % 2 === 0 ? (
                      <rect
                        className="map-obstacle"
                        height="6.4"
                        rx="1.4"
                        width="6.4"
                        x={position.x - 3.2}
                        y={position.y - 3.2}
                      />
                    ) : (
                      <circle
                        className="map-obstacle"
                        cx={position.x}
                        cy={position.y}
                        r="3.1"
                      />
                    )}
                  </g>
                )
              })}
            </>
          ) : !usesPresentationBackdrop ? (
            <>
              {Array.from({ length: 6 }).map((_, index) => (
                <path
                  key={`vertical-${index}`}
                  className="map-grid__line"
                  d={`M ${12 + index * 14} 4 V 96`}
                />
              ))}
              {Array.from({ length: 5 }).map((_, index) => (
                <path
                  key={`horizontal-${index}`}
                  className="map-grid__line"
                  d={`M 4 ${16 + index * 16} H 96`}
                />
              ))}
            </>
          ) : null}

          <polyline className="map-path map-path--planned" points={plannedPath} />
          <polyline className="map-path map-path--actual" points={actualPath} />

          {visiblePois.map((poi) => {
            const position = pointToPosition(
              { x: poi.coordXyM[0], y: poi.coordXyM[1] },
              bounds,
              options,
            )
            const isTaskPoint = taskPoiIds.has(poi.id)
            const isCurrentTarget = poi.id === currentTask?.poiId

            return (
              <g key={poi.id}>
                {isCurrentTarget ? (
                  <circle className="map-poi-halo" cx={position.x} cy={position.y} r="3.1" />
                ) : null}
                <circle
                  className={clsx('map-poi', {
                    'map-poi--task': isTaskPoint,
                    'map-poi--active': isCurrentTarget,
                  })}
                  cx={position.x}
                  cy={position.y}
                  r={isCurrentTarget ? 1.9 : isTaskPoint ? 1.4 : 1.05}
                />
                {(!judgeMode || isCurrentTarget) && (
                  <text
                    className={clsx('map-poi-label', {
                      'map-poi-label--task': isTaskPoint,
                    })}
                    x={position.x + 1.9}
                    y={position.y - 1.4}
                  >
                    {poi.displayName}
                  </text>
                )}
              </g>
            )
          })}

          {renderAnchorMarker(route.start, bounds, options, 'map-marker map-marker--start', 'S', !judgeMode)}
          {renderAnchorMarker(route.goal, bounds, options, 'map-marker map-marker--goal', 'G', !judgeMode)}

          <g>
            <circle className="map-live-ring" cx={livePosition.x} cy={livePosition.y} r="2.8" />
            <circle className="map-live-core" cx={livePosition.x} cy={livePosition.y} r="1.45" />
            <circle className="map-live" cx={livePosition.x} cy={livePosition.y} r="0.68" />
          </g>
        </svg>

        {presentation === 'report' ? (
          <>
            <div className="map-panel__overlay map-panel__overlay--top-left map-panel__overlay--focus">
              <span>当前任务</span>
              <strong>{currentTask?.title ?? scenario.parsedMission.intent}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--top-right map-panel__overlay--compact">
              <span>当前策略</span>
              <strong>{scenario.label}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--bottom-right map-panel__overlay--compact">
              <span>执行结果</span>
              <strong>{scenario.report.success ? '任务完成' : '结果回放'}</strong>
            </div>
          </>
        ) : judgeMode ? (
          <>
            <div className="map-panel__overlay map-panel__overlay--top-left map-panel__overlay--focus">
              <span>当前目标</span>
              <strong>{currentTask?.title ?? scenario.parsedMission.intent}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--top-right map-panel__overlay--compact">
              <span>{formatPresentationPhase(scenario.runtime.executionPhase)}</span>
              <strong>{scenario.label}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--bottom-right map-panel__overlay--compact">
              <span>任务进度</span>
              <strong>{Math.round(scenario.runtime.progress * 100)}%</strong>
            </div>
          </>
        ) : (
          <>
            <div className="map-panel__overlay map-panel__overlay--top-left">
              <span>{scenario.label}</span>
              <strong>{scenario.systemNote}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--top-right">
              <span>高度带</span>
              <strong>{`${route.altitudeBand}m`}</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--bottom-left">
              <span>进度</span>
              <strong>{Math.round(scenario.runtime.progress * 100)}%</strong>
            </div>

            <div className="map-panel__overlay map-panel__overlay--bottom-right">
              <span>目标距离</span>
              <strong>{`${scenario.runtime.goalDistance.toFixed(1)}m`}</strong>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

function renderAnchorMarker(
  point: GeoPoint,
  bounds: Bounds,
  options: PositionOptions,
  className: string,
  label: string,
  showLabel: boolean,
) {
  const position = pointToPosition(point, bounds, options)

  return (
    <g>
      <circle className={className} cx={position.x} cy={position.y} r="1.85" />
      {showLabel ? (
        <text className="map-marker__label" x={position.x} y={position.y + 0.6}>
          {label}
        </text>
      ) : null}
    </g>
  )
}
