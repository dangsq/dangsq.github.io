export type SceneItem = 'papers' | 'projects' | 'music'

export const sceneHotspots = new Map<string, SceneItem>([
  ['book', 'papers'], ['bookend', 'papers'], ['papers', 'papers'], ['clock', 'papers'],
  ['laptop', 'projects'], ['bear', 'projects'], ['handheld', 'projects'],
  ['speaker', 'music'],
])
