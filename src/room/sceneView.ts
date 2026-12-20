import * as THREE from 'three/webgpu'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { buildRoom, type RoomHandle } from './scene'
import { sceneHotspots, type SceneItem as Item } from './hotspots'

type Events = {
  onReady: () => void
  onError: () => void
  onHover: (item: Item | '') => void
  onPick: (item: Item) => void
}

export type SceneView = ReturnType<typeof createSceneView>
export function createSceneView(mount: HTMLDivElement, events: Events) {
  const studio = mount.parentElement!
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const camera = new THREE.PerspectiveCamera(54, 1, 0.1, 66)
  const pointer = new THREE.Vector2()
  const offset = new THREE.Vector2()
  const drift = new THREE.Vector2()
  const ray = new THREE.Raycaster()
  const targets: THREE.Object3D[] = []
  const items = new Map<THREE.Object3D, Item>()
  const bounds = new THREE.Box3()
  const projection = new THREE.Matrix4()
  const down = new THREE.Vector2()
  const handlers = new AbortController()
  const observer = new ResizeObserver(resize)
  let renderer: THREE.WebGPURenderer | undefined
  let controls: OrbitControls | undefined
  let room: RoomHandle | undefined
  let disposed = false
  let music: (() => number) | null = null
  let dirty = true
  let loaded = false
  let revealed = false
  let last = 0
  let time = 0.42
  let pivot = 0
  let pressed = false
  let pressedItem: Item | '' = ''
  let hover: Item | '' = ''
  let raf = 0
  let width = 1, height = 1

  function reset() {
    if (!controls) return
    // Drain any remaining drag inertia before restoring the saved camera pose.
    controls.enableDamping = false
    controls.update()
    controls.reset()
    controls.enableDamping = !reduced.matches
    offset.set(0, 0)
    drift.set(0, 0)
    dirty = true
  }

  function resize() {
    if (!renderer || !controls || !room) return
    width = Math.max(mount.clientWidth, 1)
    height = Math.max(mount.clientHeight, 1)
    const aspect = width / height
    const portrait = aspect <= 0.92

    // Keep the desk inside the opening spread and leave the type clear.
    pivot = portrait ? 0 : 0.1435
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(
      portrait ? Math.max(0.685, 0.435 / aspect) : Math.max(0.497, 0.773 / aspect)
    ))
    // Let the gaze fall on the laptop, with space for the title on tall screens.
    if (portrait) {
      const compact = THREE.MathUtils.smoothstep(aspect, 0.47, 0.64)
      room.sculpture.position.set(-0.1, -2.7, -3.6 * compact)
    } else {
      room.sculpture.position.set(1.15, -1.2, height < 500 ? -3 : 0)
    }
    renderer.setPixelRatio(Math.min(devicePixelRatio, portrait ? 1.5 : 1.65))
    renderer.setSize(width, height)
    dirty = true
  }

  function pick(e: PointerEvent) {
    pointer.set(e.clientX / width * 2 - 1, 1 - e.clientY / height * 2)
    ray.setFromCamera(pointer, camera)
    let hit = ray.intersectObjects(targets, true)[0]?.object
    while (hit) {
      const item = items.get(hit)
      if (item) return { item, object: hit }
      hit = hit.parent!
    }
  }

  function highlight(item: Item | '') {
    if (hover === item) return
    hover = item
    dirty = true
    mount.style.cursor = item ? 'pointer' : 'grab'
    events.onHover(item)
  }

  // Use the whole row of objects as the boundary, including the books that
  // lift on hover. Moving to a neighbour should never run into the preview.
  function placePreview(y: number) {
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    let top = y, bottom = y
    for (const target of targets) {
      bounds.setFromObject(target).applyMatrix4(projection)
      if (bounds.min.x > 1 || bounds.max.x < -1 || bounds.min.z > 1 || bounds.max.z < -1) continue
      top = Math.min(top, (1 - bounds.max.y) / 2)
      bottom = Math.max(bottom, (1 - bounds.min.y) / 2)
    }
    const above = top > 1 - bottom
    const edge = above ? Math.min(y, Math.max(top, .4)) : Math.max(y, Math.min(bottom, .6))
    studio.dataset.dock = above ? 'above' : 'below'
    studio.style.setProperty('--desk-edge', edge * 100 + '%')
  }

  function pointerMove(e: PointerEvent) {
    if (e.pointerType === 'touch' || pressed) return
    const hit = pick(e)
    if (hit && hit.item !== 'music' && hit.item !== hover) placePreview(e.clientY / height)
    highlight(hit?.item ?? '')
    if (hit?.item === 'music') {
      projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
      bounds.setFromObject(hit.object).applyMatrix4(projection)
      const top = (1 - bounds.max.y) * height / 2
      const hintY = top > 48 ? top - 48 : Math.min(height - 45, (1 - bounds.min.y) * height / 2 + 12)
      studio.style.setProperty('--hint-x', Math.min(Math.max(e.clientX, 90), width - 90) + 'px')
      studio.style.setProperty('--hint-y', hintY + 'px')
    }
    if (!reduced.matches) drift.set(pointer.x * 9, -pointer.y * 6)
  }

  function pointerLeave() {
    highlight('')
    drift.set(0, 0)
  }

  function frame(now: number) {
    if (!room || !renderer || !controls || disposed) return
    raf = requestAnimationFrame(frame)
    if (studio.dataset.active !== 'true' || document.hidden) { last = now; return }
    if (!dirty && (reduced.matches || now - last < (width < 760 ? 31 : 15))) return
    if (revealed && !reduced.matches) time += Math.min(0.06, (now - last) / 1000)
    last = now
    dirty = false
    controls.update()
    offset.lerp(drift, 0.065)
    camera.setViewOffset(width, height, -width * pivot + offset.x, height * (width / height <= .92 ? .065 : .007) + offset.y, width, height)
    room.tick(time, hover, reduced.matches)
    try {
      renderer.render(room.scene, camera)
      if (loaded && !revealed) {
        revealed = true
        events.onReady()
      }
    } catch (err) { failed(err) }
  }

  async function start() {
    renderer = new THREE.WebGPURenderer({ antialias: true })
    await renderer.init()
    if (disposed) { renderer.dispose(); return }
    renderer.shadowMap.enabled = !matchMedia('(pointer: coarse)').matches
    const canvas = renderer.domElement
    mount.appendChild(canvas)
    controls = new OrbitControls(camera, canvas)
    controls.target.set(-1.5, 1.75, -2.4)
    camera.position.set(-1.32, 1.725, 3.073)
    controls.enablePan = false
    controls.enableDamping = !reduced.matches
    controls.dampingFactor = 0.085
    controls.minDistance = 3
    controls.maxDistance = 16
    controls.minPolarAngle = 0.77
    controls.maxPolarAngle = 1.65
    controls.minAzimuthAngle = -1.35
    controls.maxAzimuthAngle = 1.35
    controls.update()
    controls.saveState()
    controls.addEventListener('change', () => { dirty = true })
    const options = { signal: handlers.signal }
    reduced.addEventListener('change', () => {
      if (controls) controls.enableDamping = !reduced.matches
      dirty = true
    }, options)
    room = buildRoom(() => { loaded = true; dirty = true })
    if (music) room.setSpeakerPlaying(music)
    room.scene.traverse(obj => {
      const item = sceneHotspots.get(obj.userData.kind)
      if (item) {
        targets.push(obj)
        items.set(obj, item)
      }
    })
    resize()
    observer.observe(mount)
    canvas.addEventListener('pointermove', pointerMove, options)
    canvas.addEventListener('pointerleave', pointerLeave, options)
    canvas.addEventListener('pointercancel', () => { pressed = false; pointerLeave() }, options)
    canvas.addEventListener('pointerdown', e => {
      pressed = e.button === 0 && e.isPrimary
      // A lifted book can move away from the pointer as its hover fades.
      pressedItem = pressed ? pick(e)?.item ?? '' : ''
      down.set(e.clientX, e.clientY)
      highlight('')
    }, options)
    canvas.addEventListener('pointerup', e => {
      const click = pressed && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6
      pressed = false
      if (!click) return
      if (pressedItem) events.onPick(pressedItem)
    }, options)
    raf = requestAnimationFrame(frame)
  }
  function dispose() {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(raf)
    handlers.abort()
    observer.disconnect()
    controls?.dispose()
    room?.dispose()
    renderer?.domElement.remove()
    if (renderer?.hasInitialized()) renderer.dispose()
  }
  function failed(err: unknown) {
    if (disposed) return
    console.warn('3D scene unavailable', err)
    events.onError()
    dispose()
  }
  start().catch(failed)
  return {
    reset, dispose,
    setMusic(on: (() => number) | null) {
      music = on
      if (room && !disposed) room.setSpeakerPlaying(on)
      dirty = true
    },
  }
}
