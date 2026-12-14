export const sceneHotspots = [
  { id: 'papers', label: '论文 Research' },
  { id: 'projects', label: '作品集 Works' },
  { id: 'music', label: '音乐 Music' },
] as const

export type SceneItem = typeof sceneHotspots[number]['id']
