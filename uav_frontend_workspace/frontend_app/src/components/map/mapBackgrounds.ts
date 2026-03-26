import missionControlCity from '@/assets/mission-control-city.png'
import type { SceneId } from '@/types/mission'

export interface MissionMapBackgroundResource {
  src: string
  imagePreserveAspectRatio?: string
}

const presentationBackgrounds: Partial<Record<SceneId, MissionMapBackgroundResource>> = {
  CityEnviron: {
    src: missionControlCity,
    imagePreserveAspectRatio: 'xMidYMid slice',
  },
}

export function getMissionMapBackground(
  scene: SceneId,
  presentationMode: boolean,
) {
  if (!presentationMode) {
    return null
  }

  return presentationBackgrounds[scene] ?? null
}
