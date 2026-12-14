import * as THREE from 'three/webgpu'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import {
  color, float, mix, normalView, normalWorld, positionLocal, screenCoordinate,
  screenSize, smoothstep, uniform, vec2, vec3,
} from 'three/tsl'

// A limited blue print palette, with the shadow plate screened at an angle.
// Keep the dots large enough to read as ink on small, high-density screens.
function bluePrint() {
  const light = normalWorld.dot(vec3(-0.67, 0.46, 0.82).normalize())
  const pitch = screenSize.x.min(screenSize.y).mul(0.006).clamp(3.5, 9)
  const xy = screenCoordinate.div(pitch)
  const plate = vec2(xy.x.mul(0.94).add(xy.y.mul(0.342)), xy.y.mul(0.94).sub(xy.x.mul(0.342)))
  const radius = float(0.32).sub(smoothstep(float(-0.24), float(0.26), light).mul(0.2))
  const paper = smoothstep(radius.sub(0.095), radius.add(0.095), plate.fract().sub(0.5).length())
  const ink = color('#2549BB')
  const screen = mix(color('#4265D8'), color('#87A7F8'), paper)
  const shadow = mix(ink, screen, smoothstep(float(-0.21), float(-0.12), light))
  const face = mix(shadow, color('#C4DAFF'), smoothstep(float(0.14), float(0.24), light))
  const highlight = mix(face, color('#FAFCFF'), smoothstep(float(0.65), float(0.73), light))
  return mix(ink, highlight, smoothstep(float(0.08), float(0.22), normalView.z.abs()))
}

/** CC0 museum casts, suspended at architectural scale. */
export function createDistantSculptures(onReady: () => void) {
  const group = new THREE.Group()
  const plaster = new THREE.MeshBasicNodeMaterial({ toneMapped: false })
  plaster.colorNode = bluePrint()
  const scanTime = uniform(0)
  const p = positionLocal
  // Restrict erosion to one edge and the neck; keep eyes, nose and mouth legible.
  const edge = smoothstep(float(0.03), float(0.18), p.x)
  const neck = float(1).sub(smoothstep(float(-0.23), float(-0.06), p.y))
  const region = edge.max(neck)
  const band = p.y.mul(35).floor().mul(1.7).add(scanTime.mul(0.6)).sin()
  const erosion = smoothstep(float(-0.8), float(0.35), band.add(p.z.mul(20).sin().mul(0.35)))
  const brokenPlaster = plaster.clone()
  brokenPlaster.opacityNode = float(1).sub(region.mul(erosion))
  brokenPlaster.alphaTest = 0.48
  const scanMaterial = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide })
  const gridX = smoothstep(float(0.92), float(0.99), p.x.mul(21).fract())
  const gridY = smoothstep(float(0.92), float(0.99), p.y.mul(21).fract())
  const gridZ = smoothstep(float(0.94), float(0.99), p.z.mul(21).fract())
  scanMaterial.colorNode = mix(color('#254FD3'), color('#89A9FF'), band.mul(0.5).add(0.5))
  scanMaterial.opacityNode = region.mul(gridX.max(gridY).max(gridZ)).mul(0.4)
  scanMaterial.positionNode = p.add(vec3(band.mul(region).mul(0.02), 0, region.mul(0.009)))
  // Register materials for the music shader, but never compile a render pass
  // against the empty geometry while the museum scan is still downloading.
  const david = new THREE.Mesh(new THREE.BufferGeometry(), brokenPlaster)
  david.visible = false
  david.position.set(-2.5, 5.8, -17)
  david.scale.setScalar(9.45)
  david.rotation.set(0.06, 0.48, 0.65)
  const scan = new THREE.Mesh(new THREE.BufferGeometry(), scanMaterial)
  david.add(scan)
  const dustMaterial = new THREE.PointsMaterial({ color: '#416BD3', size: 0.035, transparent: true, opacity: 0.55, depthWrite: false })
  const dust = new THREE.Points(new THREE.BufferGeometry(), dustMaterial)
  david.add(dust)
  const angel = new THREE.Mesh(new THREE.BufferGeometry(), plaster)
  angel.position.set(13.0, -0.5, -25)
  angel.scale.setScalar(22)
  angel.rotation.set(-0.12, -0.65, 0.25)
  // Surface landmark on the hand holding the dove, in normalized scan space.
  const handAnchor = new THREE.Object3D()
  handAnchor.position.set(-0.1323, 0.151, 0.277)
  angel.add(handAnchor)
  group.add(david, angel)
  let disposed = false
  function load(name: string, sculpture: THREE.Mesh) {
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(`/models/${name}.glb`, gltf => {
      if (disposed) {
        gltf.scene.traverse(object => {
          if (object instanceof THREE.Mesh) {
            object.geometry.dispose()
            for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose()
          }
        })
        return
      }
      gltf.scene.updateMatrixWorld(true)
      const parts: THREE.BufferGeometry[] = []
      gltf.scene.traverse(object => {
        if (!(object instanceof THREE.Mesh)) return
        const geometry = object.geometry.clone().applyMatrix4(object.matrixWorld)
        parts.push(geometry)
        object.geometry.dispose()
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose()
      })
      const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts)
      if (parts.length > 1) parts.forEach(part => part.dispose())
      if (!geometry) return
      sculpture.geometry.dispose()
      sculpture.geometry = geometry
      geometry.computeBoundingSphere()
      if (name === 'david') {
        scan.geometry.dispose()
        scan.geometry = geometry
        const points: number[] = []
        const vertices = geometry.getAttribute('position')
        for (let i = 0; i < vertices.count; i += 83) {
          const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i)
          if (x < 0.09 && y > -0.16) continue
          points.push(x + 0.018 + Math.sin(i * 1.73) * 0.055, y + Math.cos(i) * 0.018, z + Math.sin(i * 0.71) * 0.055)
        }
        dust.geometry.dispose()
        dust.geometry = new THREE.BufferGeometry()
        dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
      }
      sculpture.visible = true
      onReady()
    }, undefined, error => {
      if (!disposed) onReady()
      if (!disposed) console.error(`[Sculpture] ${name} could not load`, error)
    })
  }
  load('david', david)
  // Keep the museum asset available for future compositions; omit it here.
  angel.visible = false

  return {
    group,
    handAnchor,
    tick(t: number) {
      scanTime.value = t
      dust.rotation.y = Math.sin(t * 0.22) * 0.025
      dustMaterial.opacity = 0.42 + Math.sin(t * 0.65) * 0.12
      // Almost imperceptible motion gives this enormous object a different timescale.
      david.position.y = 5.8 + Math.sin(t * 0.055) * 0.045
      angel.position.y = -0.5 + Math.sin(t * 0.045 + 2) * 0.06
    },
    dispose() { disposed = true; plaster.dispose(); brokenPlaster.dispose(); scanMaterial.dispose(); dustMaterial.dispose() },
  }
}
