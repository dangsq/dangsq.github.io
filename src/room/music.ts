// Drift Study, 32 bars in 4/4. See scripts/render_studio_music.py for the score.
export const MUSIC_BEAT_SECONDS = 60 / 80
export const MUSIC_BAR_SECONDS = MUSIC_BEAT_SECONDS * 4
const loopLength = 32 * MUSIC_BAR_SECONDS

// Keep one decoded track between plays. A buffer loop uses the audio clock and
// carries the reverb over the downbeat, even during a busy 3D render.
export function createMusic() {
  const context = new AudioContext()
  const controller = new AbortController()
  const output = context.createGain()
  output.gain.value = 0
  output.connect(context.destination)
  let buffer: AudioBuffer | undefined
  let source: AudioBufferSourceNode | undefined
  let offset = 0
  let start = 0
  let volume = .38
  const position = () => source ? (offset + context.currentTime - start) % loopLength : offset

  async function play() {
    await context.resume()
    if (!buffer) {
      const response = await fetch('/music/drift-study.mp3', { signal: controller.signal })
      if (!response.ok) throw new Error('Audio unavailable')
      buffer = await context.decodeAudioData(await response.arrayBuffer())
    }
    if (controller.signal.aborted || source) return
    source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.loopEnd = Math.min(loopLength, buffer.duration)
    source.connect(output)
    start = context.currentTime
    source.start(start, offset)
    output.gain.cancelScheduledValues(start)
    output.gain.setTargetAtTime(volume, start, .065)
  }
  function pause() {
    if (!source) return
    offset = position()
    const now = context.currentTime
    output.gain.setTargetAtTime(0, now, .035)
    source.stop(now + .18)
    source = undefined
  }
  function setVolume(value: number) {
    volume = value
    if (source) output.gain.setTargetAtTime(value, context.currentTime, .04)
  }
  function dispose() {
    controller.abort()
    source?.stop()
    void context.close()
  }
  return { play, pause, position, setVolume, dispose }
}
