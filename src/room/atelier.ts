import * as THREE from 'three/webgpu'
import { color, float, mix, mx_fractal_noise_float, normalWorld, positionLocal, positionWorld, smoothstep, uniform, uv, vec3 } from 'three/tsl'

const dreamTime = uniform(0)
export const setDreamMaterialTime = (t: number) => { dreamTime.value = t }

// A moving band reveals an object's coordinate grid, then returns to porcelain.
export function createAnomalousMaterial(baseHex: string, backrest = false) {
  const material = new THREE.MeshBasicNodeMaterial({ toneMapped: false })
  const facing = normalWorld.dot(vec3(-0.34, 0.79, 0.51)).add(1).mul(0.5)
  const p = positionLocal
  const flow = positionWorld.y.mul(1.5).add(positionWorld.x.mul(0.6)).sub(dreamTime.mul(0.3)).sin()
  const shade = mix(color('#234CC7'), color(baseHex), smoothstep(float(0.1), float(0.8), facing))
  const gx = smoothstep(float(0.9), float(0.99), p.x.mul(8).add(dreamTime.mul(0.04)).fract())
  const gy = smoothstep(float(0.9), float(0.99), p.y.add(p.z).mul(8).fract())
  const reveal = smoothstep(float(0.32), float(0.88), flow)
  const surface = mix(shade, color('#C3D7FF'), reveal.mul(backrest ? 0.09 : 0.32))
  const grid = mix(surface, color('#134ED3'), gx.max(gy).mul(reveal).mul(backrest ? 0.2 : 0.55))
  const highlight = smoothstep(float(-0.28), float(0.32), p.y.sub(p.x.mul(0.32)))
  material.colorNode = backrest ? mix(color('#1139B8'), grid.mul(1.26), highlight) : grid
  return material
}

// Chromatic wall field: slow aurora gradients interrupted by short digital tears.
export function createAtelierWalls() {
  const time = uniform(0)
  const glitch = uniform(0.7)
  const makeWall = (bottom: string, top: string, accent: string) => {
    const material = new THREE.MeshBasicNodeMaterial()
    const p = positionLocal
    const noise = mx_fractal_noise_float(p.mul(0.75))
    const height = smoothstep(float(0), float(1), uv().y.add(noise.mul(0.13)))
    const sliceId = p.y.mul(2.6).floor()
    const sliceJump = smoothstep(float(0.87), float(0.96),
      sliceId.mul(12.7).add(time.mul(0.55)).sin()).mul(glitch)
    const warpedX = p.x.add(sliceJump.mul(0.48))
    const wave = warpedX.mul(0.43).add(p.y.mul(0.78)).add(time.mul(0.32)).sin()
    const aurora = smoothstep(float(-0.55), float(0.75), wave.add(noise.mul(0.34)))
    const base = mix(color(bottom), color(top), height)
    const luminous = mix(base, color(accent), aurora.mul(0.42))
    const row = p.y.mul(2.7).add(time.mul(0.43)).fract()
    const scan = smoothstep(float(0.975), float(0.995), row).mul(0.19)
    const tear = smoothstep(float(0.975), float(0.995),
      p.y.mul(6.5).add(time.mul(0.75)).sin())
      .mul(smoothstep(float(0.72), float(0.9), p.x.mul(1.4).add(time.mul(0.85)).sin()))
      .mul(glitch)
    const dropout = smoothstep(float(0.91), float(0.97),
      p.y.mul(3.7).add(time.mul(0.65)).sin())
      .mul(smoothstep(float(0.55), float(0.86),
        warpedX.mul(1.15).sub(time.mul(0.31)).sin()))
      .mul(glitch)
    const shifted = mix(luminous, color('#F4FFFD'), scan.add(sliceJump.mul(0.13)))
    const colored = mix(shifted, color('#2088C9'), tear.mul(0.44))
    material.colorNode = mix(colored, color('#557CA0'), dropout.mul(0.27))
    return material
  }
  return {
    backMat: makeWall('#D9E7F0', '#FCFDF9', '#BED9EB'),
    leftMat: makeWall('#DBE8F0', '#FEFEFA', '#C8DEF0'),
    rightMat: makeWall('#E2EBEF', '#FBFDF9', '#C6E5E2'),
    setTime: (t: number) => { time.value = t },
    setGlitch: (value: number) => { glitch.value = value },
  }
}

export function createInkFloor() {
  const time = uniform(0)
  const material = new THREE.MeshBasicNodeMaterial()
  const noise = mx_fractal_noise_float(positionLocal.mul(0.9))
  const depth = smoothstep(float(0.05), float(0.95), uv().y)
  const flow = positionLocal.x.mul(0.84).add(positionLocal.y.mul(1.17)).add(time.mul(0.82)).sin()
    .mul(positionLocal.x.mul(-0.48).add(positionLocal.y.mul(0.72)).sub(time.mul(0.54)).sin())
  const base = mix(color('#DEE8EC'), color('#FAFCF9'), depth)
  material.colorNode = mix(
    mix(base, color('#B9D7EA'), smoothstep(float(0.12), float(0.76), flow).mul(0.19)),
    color('#A5C3D7'), noise.mul(0.045),
  )
  return { material, setTime: (t: number) => { time.value = t } }
}

// The desktop behaves like a shallow sheet of porcelain-blue liquid.
export function createLiquidDeskSurface() {
  const time = uniform(0)
  const material = new THREE.MeshBasicNodeMaterial({ side: THREE.DoubleSide })
  const p = positionLocal
  const current = p.x.mul(4.4).add(time.mul(0.93))
    .add(p.y.mul(3.1).sub(time.mul(0.5)).sin().mul(0.85)).sin()
  const undertow = p.y.mul(5.8).sub(time.mul(0.74)).add(p.x.mul(1.7)).sin()
  const base = mix(color('#F9FBF8'), color('#C8E3EC'),
    smoothstep(float(-0.75), float(0.85), undertow).mul(0.55))
  const veins = smoothstep(float(0.67), float(0.9), current)
  material.colorNode = mix(base, color('#3389C6'), veins.mul(0.32))
  return { material, setTime: (t: number) => { time.value = t } }
}

// A continuous atmospheric field: no repeated sheets, edges, or room seams.
export function createFoldedSpace() {
  const group = new THREE.Group()
  group.position.set(0, 2, -4)
  const time = uniform(0)
  const energy = uniform(0)
  const field = new THREE.MeshBasicNodeMaterial({ side: THREE.BackSide, toneMapped: false })
  const direction = positionLocal.normalize()
  // Two continuous cloud depths share the original five-octave budget (3 + 2).
  // Different wind speeds create depth without extra geometry or texture reads.
  const nearPoint = direction.mul(vec3(3.6, 5.1, 3.6))
    .add(vec3(time.mul(0.007), time.mul(-0.0013), time.mul(0.004)))
  const farPoint = direction.mul(vec3(2.4, 3.7, 2.4))
    .add(vec3(time.mul(0.0024).add(8.6), time.mul(0.0006).add(3.2), time.mul(-0.0018).add(5.7)))
  const nearNoise = mx_fractal_noise_float(nearPoint, 3, 2.1, 0.48).toVar('nearCloudDensity')
  const farNoise = mx_fractal_noise_float(farPoint, 2, 2, 0.52).toVar('farCloudDensity')
  const altitude = smoothstep(float(-0.7), float(0.08), direction.y)
  const zenith = smoothstep(float(-0.54), float(0.55), direction.y)
  const sky = mix(color('#EBF5FF'), color('#7FA9EB'), zenith)

  // Broad forward scattering, with no visible sun disc or hard light band.
  const sunFacing = direction.dot(vec3(-0.35, 0.48, -0.8)).max(0)
  const scattering = sunFacing.mul(sunFacing).mul(sunFacing)
  const atmosphere = mix(sky, color('#F4FAFF'), scattering.mul(0.27))
  const distantCloud = smoothstep(float(0.02), float(0.43), farNoise)
    .mul(0.55)
  const distance = mix(atmosphere, color('#EEF7FF'), distantCloud)

  // Tiny analytic wisps only perturb the cloud boundary; no sixth noise sample.
  const edgeTexture = nearPoint.x.mul(17).add(nearPoint.y.mul(13)).add(nearPoint.z.mul(9)).sin()
    .mul(nearPoint.x.mul(-11).add(nearPoint.y.mul(19)).add(nearPoint.z.mul(23)).sin()).mul(0.018)
  const breath = time.mul(0.095).sin().mul(0.012)
  const density = nearNoise.add(edgeTexture).add(breath)
  const cloud = smoothstep(float(-0.06), float(0.28), density).mul(altitude)
  const billow = smoothstep(float(0.02), float(0.48), nearNoise)
  const cloudLight = billow.mul(0.76).add(scattering.mul(0.24))
  const cloudBody = mix(color('#B8CFF0'), color('#FFFFFF'), cloudLight)
  const rim = smoothstep(float(-0.035), float(0.045), density)
    .mul(float(1).sub(smoothstep(float(0.055), float(0.19), density)))
    .mul(altitude).mul(float(0.03).add(scattering.mul(0.08)))
  const cumulus = mix(distance, cloudBody, cloud.mul(float(0.92).add(energy.mul(0.025))))
  field.colorNode = mix(cumulus, color('#F9FCFF'), rim)
  group.add(new THREE.Mesh(new THREE.SphereGeometry(42, 64, 40), field))
  return {
    group,
    tick: (t: number, playing: boolean) => {
      time.value = t
      energy.value += ((playing ? 1 : 0) - energy.value) * 0.025
    },
  }
}
