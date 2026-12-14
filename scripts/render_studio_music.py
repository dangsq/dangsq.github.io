"""Drift Study, an original 32-bar score for the room.

Optional offline master. Requires numpy, scipy and ffmpeg. Run from repo root.
All voices, including the brushes and stereo room reflections, are synthesized.
"""
from pathlib import Path
import subprocess

import numpy as np
from scipy import signal

SR = 48000
BEAT = 60 / 80
LENGTH = int(SR * BEAT * 4 * 32)
rng = np.random.default_rng(1309)
dry = np.zeros((LENGTH, 2))
send = np.zeros_like(dry)
tau = 2 * np.pi


def axis(duration):
    return np.arange(round(duration * SR)) / SR


def env(t, rise, tail):
    return (1 - np.exp(-t / rise)) * np.exp(-t / tail)


def band(x, lo, hi):
    return signal.sosfilt(signal.butter(2, [lo, hi], 'bandpass', fs=SR, output='sos'), x)


def put(beat, voice, level, pan=0, wet=.22):
    start = round(beat * BEAT * SR) % LENGTH
    y = level * voice[:, None] * np.sqrt([[1 - pan, 1 + pan]])
    count = min(LENGTH - start, len(y))
    for dest, gain in ((dry, 1), (send, wet)):
        dest[start:start + count] += y[:count] * gain
        dest[:len(y) - count] += y[count:] * gain


def key(beat, note, duration, level, pan=0, harp=False):
    # Slightly stretched partials, a tine passing a pickup, and the damper.
    t = axis(duration * BEAT + 1.1)
    f = 440 * 2 ** ((note - 69 + rng.normal(0, .015)) / 12)
    p = tau * f * (t + .00013 * (1 - np.exp(-t * 28)))
    damper = np.exp(-np.maximum(0, t - duration * BEAT) * 6.8)
    if harp:
        x = sum(np.sin(p * k * (1 + .000065 * k**2)) * a * env(t,.002,.54 / k**.48)
                for k, a in enumerate([1,.64,.23,.065,.13,.05], 1))
        x += band(rng.normal(size=len(t)), 610, 4900) * env(t, .001, .012) * .14
    else:
        x = np.sin(p + .48 * np.sin(p * 2.002) * np.exp(-t * 5)) * env(t,.007,1.25)
        x += .18 * np.sin(p * 2.001) * env(t,.004,.58)
        x += .12 * np.sin(p * .9978) * env(t,.012,1.32)
        x += .092 * np.sin(p * 4.012) * env(t,.002,.19)
        x += .042 * np.sin(p * 6.94) * env(t,.002,.078)
        x *= .94 + .06 * np.sin(tau * 4.07 * (t + beat * BEAT))
    put(beat, x * damper, level * rng.uniform(.92, 1.05), pan, .52 if harp else .29)


def air(beat, note, side):
    t = axis(5.6)
    f = 440 * 2 ** ((note - 69) / 12)
    p = tau * f * t
    x = sum(np.sin(p * ratio + np.sin(t * speed + side * 1.9) * .43 + phase)
            for ratio, speed, phase in ((.997,2.8,.5), (1.0027,3.1,.13), (2.004,1.3,.6)))
    wave = np.interp(t, [0,1.4,2.7,4.65,5.6], [0,.9,1,.08,0])
    put(beat, x * wave**1.4, .0095, side, .66)


def bass(beat, note, duration, level):
    t = axis(duration * BEAT + .6)
    p = tau * 440 * 2 ** ((note - 69) / 12) * (t + .00085 * (1 - np.exp(-t * 31)))
    x = np.sin(p) + .31 * np.sin(2 * p) + .135 * np.sin(3 * p) * np.exp(-t * 4)
    put(beat, x * env(t, .022, 1.88) * np.exp(-np.maximum(t - duration * BEAT, 0) * 11), level, 0, .035)


def brushes(beat, i):
    t = axis(.52)
    for at, level in [(0,.118), (2.54,.079 if i % 2 == 0 else .029)]:
        x = np.sin(tau * (48*t + 1.95 * (1 - np.exp(-t * 33))))
        put(beat + at, x * env(t,.005,.093), level, 0, 0)
    for at in (1.036, 3.032):
        hiss = band(rng.normal(size=len(t)), 760, 4700)
        x = .42 * np.sin(tau * 193 * t) * env(t,.003,.036) + hiss * env(t,.012,.066)
        put(beat + at, x, .071, -.16, .35)
    for at in (.56,1.55,2.56,3.56):
        x = band(rng.normal(size=len(t)), 5400, 9300) * env(t,.022,.043)
        put(beat + at + rng.normal(0,.008), x, rng.uniform(.018,.032), .54, .16)


# Bass note, then the inner voicing. The C natural in the turnaround leads to G.
chords = {
    'G': (43, [54,57,59,62]), 'A': (45, [52,55,59,62]), 'A13': (45,[55,59,61,66]),
    'F#m': (42,[52,57,61,64]), 'Bm': (35,[50,57,61,66]), 'Em': (40,[55,59,62,66]),
    'D/F#': (42,[52,57,61,62]), 'D7': (38,[54,57,60,64]), 'D': (38,[54,57,61,64]),
    'F#7': (42,[52,58,61,67]), 'Gm': (43,[53,58,62,64]), 'C': (36,[52,55,59,62]),
    'B7': (35,[51,57,61,66]), 'A/C#': (37,[52,55,59,64]),
}
changes = (
    'G A F#m Bm Em A13 D/F# D7 '
    'G A F#m B7 Em A/C# D D7 '
    'G Gm F#m Bm C G F#7 Bm '
    'Em A13 F#m Bm Em A D D7'
).split()
# The recurring pickup is answered first by the keys and later by the plucked line.
# Each phrase has room to ring across the next change.
melody = [
    [(0,71,1.35),(1.55,74,.8),(2.58,78,1.62)],
    [(1,76,.7),(1.56,74,.4),(2.05,71,1.4)],
    [(.54,69,.8),(1.58,73,1.2),(3.1,76,.6)],
    [(0,74,2.7),(3.56,69,.4)],
    [(0,71,.9),(1.06,74,.8),(2.06,78,.4),(2.55,76,1.39)],
    [(.5,73,1.5),(2.58,71,.76),(3.55,69,.55)],
    [(0,66,2.85)], [(1.58,69,.7),(2.51,72,.4),(3.1,76,.96)],
    [(0,74,1.25),(1.56,71,.72),(2.51,69,1.26)],
    [(.53,71,.48),(1.1,74,.88),(2.55,76,1.55)],
    [(0,73,.85),(1.08,69,1.5),(3.1,64,.62)],
    [(.55,66,1.38),(2.56,69,.65),(3.56,73,.3)],
    [(0,71,1.55),(2.07,74,.65),(3.56,78,.45)],
    [(0,76,1.5),(1.56,74,.45),(2.13,73,.75),(3.07,71,.5)],
    [(0,69,2.7)], [(1.58,66,.76),(2.53,69,1.12)],
    [(0,71,.75),(.55,74,.4),(1.09,78,1.95),(3.55,81,.48)],
    [(0,79,1.23),(1.58,76,.71),(2.58,74,1.12)],
    [(0,73,1.25),(1.55,69,.55),(2.09,76,1.78)],
    [(.54,74,1.04),(2.12,71,.82),(3.08,69,.75)],
    [(0,67,1.66),(2.56,71,.5),(3.04,74,1)],
    [(0,78,1.85),(2.05,76,.75),(3.56,74,.48)],
    [(0,73,1.55),(2.08,70,1.17)], [(0,71,2.8)],
    [(.54,71,.55),(1.04,74,1.05),(2.58,78,1.62)],
    [(1.03,76,.72),(1.57,73,.47),(2.06,71,1.6)],
    [(.55,69,1.14),(2.57,73,1.03)], [(0,74,1.92),(2.6,69,.68)],
    [(0,67,1.22),(1.59,69,.73),(2.53,71,1.13)],
    [(.57,69,.74),(1.57,64,1.43)], [(0,66,2.4)], [(1.56,69,1.06)],
]
assert len(changes) == len(melody) == 32
for i, (name, line) in enumerate(zip(changes, melody)):
    beat, (root, notes) = i * 4, chords[name]
    for j, note in enumerate(notes):
        key(beat + .029*j, note, 2.48 + .21*j, .065 - .006*j, -.48 + j*.21)
        if j in (1, 2) and i not in (30,31):
            air(beat, note, -.72 if j == 1 else .72)
    for j, (at, note, duration) in enumerate(line):
        key(beat + at + .02, note, duration, .12 if j == 0 or duration > 1 else .093, .13)
    bass(beat, root, 2.75 if i < 8 or i >= 25 else 1.72, .11 if i < 8 else .13)
    if 8 <= i < 24:
        brushes(beat, i)
        bass(beat + 2.55, root + (12 if i % 3 else 7), .97, .077)
    if i % 2 == 1 or 7 <= i < 28:
        for at, j in ((1.54, 0), (2.52, 2), (3.05, 3), (3.54, 1)):
            if i % 3 and j == 0: continue
            key(beat + at + .024, notes[j] + 12, .87, .043, -.33 + .16*j, True)

# A circular convolution carries the final chord's reflections into the first bar.
spectrum = np.fft.rfft(send.mean(axis=1))
for channel in range(2):
    t = axis(3.9)
    impulse = band(rng.normal(size=len(t)), 155, 5900) * env(t,.025,.61)
    impulse /= np.linalg.norm(impulse)
    impulse[:900] = 0
    dry[:,channel] += np.fft.irfft(spectrum * np.fft.rfft(impulse, n=LENGTH))
    dry[:,channel] += np.roll(send[:,1-channel], round(SR * BEAT * (.75 + channel * .5))) * .42

master = np.tanh(dry * 1.53)
master *= .84 / abs(master).max()
path = Path('public/music/drift-study.mp3')
path.parent.mkdir(exist_ok=True)
subprocess.run(['ffmpeg','-loglevel','error','-y','-f','f32le','-ar',str(SR),'-ac','2',
                '-i','-','-c:a','libmp3lame','-q:a','3','-metadata','title=Drift Study',str(path)],
               input=master.astype('<f4').tobytes(), check=True)
