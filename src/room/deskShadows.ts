import * as THREE from 'three/webgpu'
import { color, mix, texture, vec3 } from 'three/tsl'

// The checks tile, but the shadows occupy the whole tabletop exactly once.
// The plane and all props use the same unscaled room coordinates.
export function createDeskShadows(top: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicNodeMaterial>) {
  const { width, height } = top.geometry.parameters
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
  fade.addColorStop(0, '#000')
  fade.addColorStop(0.38, '#000b')
  fade.addColorStop(0.75, '#0002')
  fade.addColorStop(1, '#0000')
  ctx.fillStyle = fade
  const mask = new THREE.CanvasTexture(canvas)
  mask.generateMipmaps = false
  mask.minFilter = THREE.LinearFilter
  const checks = texture(top.material.map!)
  top.material.colorNode = checks.rgb.mul(mix(vec3(1), color('#172777'), texture(mask).a))

  const footprints: { prop: THREE.Object3D; rx: number; rz: number; base: number }[] = []
  let last = -1
  return {
    add(prop: THREE.Object3D, rx: number, rz: number, base = prop.position.y) {
      footprints.push({ prop, rx, rz, base })
    },
    tick(t: number) {
      if (t - last < 1 / 24) return
      last = t
      ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, canvas.width / 2, canvas.height / 2)
      ctx.clearRect(-width / 2, -height / 2, width, height)
      for (const { prop, rx, rz, base } of footprints) {
        const { x, y, z } = prop.position
        const lift = Math.max(0, y - base)
        ctx.save()
        ctx.translate(x - top.position.x + 0.03 + lift * 0.4, z - top.position.z - 0.025)
        ctx.scale(rx + lift * 0.55, rz + lift * 0.55)
        ctx.globalAlpha = 0.76 / (1 + 3 * lift)
        ctx.fillRect(-1, -1, 2, 2)
        ctx.restore()
      }
      mask.needsUpdate = true
    },
    dispose() { mask.dispose() },
  }
}
