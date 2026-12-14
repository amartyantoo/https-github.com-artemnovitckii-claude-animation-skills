"""Original temporary scores and reusable synthesized sync cues."""
import math
import struct
import wave

RATE = 48000
TAU = math.tau
SCORES = {
    "whyomaly": (1.7, [(48, 55, 60, 64), (45, 57, 60, 64), (41, 53, 60, 67), (43, 55, 62, 69)]),
    "clue_after_dark": (3.3, [(35, 42, 47, 48), (35, 42, 50, 53), (34, 41, 46, 49)]),
    "perilvote": (3.0, [(38, 45, 50, 53), (38, 45, 48, 53), (38, 46, 50, 53), (38, 43, 50, 55)]),
}
CUES = {
    "whyomaly": [(1.05, "relay"), (1.8, "tick"), (2.9, "tick"), (4.75, "glass")],
    "clue_after_dark": [(1.02, "step"), (2.67, "step"), (3.51, "step"), (4.78, "metal"),
                       (6.50, "hinge"), (7.12, "hinge"), (8.02, "motor")],
    "perilvote": [(0.08, "relay"), (0.25, "step"), (0.63, "step"), (1.01, "step"), (3.08, "motor"), (4.97, "metal"), (6.48, "tick"), (8.85, "relay")],
}
# frequency, decay, partial ratios. These are pitched sources throughout.
VOICES = {
    "relay": (205, 20, (1, 1.53, 2.71, 4.12)),
    "tick": (530, 16, (1, 2, 2.46)),
    "glass": (740, 6, (1, 1.99, 2.74)),
    "step": (63, 24, (1, 1.67, 3.13, 4.92)),
    "metal": (270, 10, (1, 1.46, 2.31, 3.09)),
    "hinge": (115, 6, (1, 1.48, 2.87)),
    "motor": (50, 1.7, (1, 2, 3, 5)),
}


def hz(note):
    return 440 * 2 ** ((note - 69) / 12)


def bed(brand, duration):
    step, chords = SCORES[brand]
    tracks = []
    for index in range(math.ceil(duration / step)):
        chord = chords[index % len(chords)]
        start = index * step
        tracks.extend((start, hz(note), slot, min(step + .85, duration - start)) for slot, note in enumerate(chord))
    return tracks


def writing(path, data):
    with wave.open(str(path), "wb") as target:
        target.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        target.writeframes(data)


def stems(brand, destination, duration, *, scene_cues=None):
    score, effects = bytearray(), bytearray()
    tracks = bed(brand, duration)
    chord_seconds, chords = SCORES[brand]
    cues = [(start, VOICES[name]) for start, name in (CUES[brand] if scene_cues is None else scene_cues)]
    for sample in range(duration * RATE):
        t = sample / RATE
        fade = min(1, t / .32, (duration - t) / .32)
        left = right = 0.0
        for start, frequency, slot, length in tracks:
            dt = t - start
            if dt < 0 or dt >= length:
                continue
            # Lower voice is sustained. Higher chord tones breathe against it.
            edge = min(1, dt / (.54 + slot * .12), (length - dt) / .8)
            phase = TAU * frequency * dt + .065 * math.sin(TAU * (.19 + slot * .08) * dt)
            tone = math.sin(phase) + .17 * math.sin(phase * 2) + .062 * math.sin(phase * 3)
            val = (.122 if slot == 0 else .058) * edge * tone
            left += val * (.91 - slot * .094)
            right += val * (.64 + slot * .087)
        if brand == "whyomaly":
            # A quiet, soft mallet on alternating chord tones.
            pulse = int(t * 2)
            offset = t - pulse / 2
            note = chords[int(t / chord_seconds) % len(chords)][1 + pulse % 3] + 12
            accent = .046 * math.sin(TAU * hz(note) * offset) * math.exp(-7 * offset) * min(1, offset * 140)
            left += accent * .76
            right += accent
        left_fx = right_fx = 0.0
        for idx, (start, (frequency, decay, partials)) in enumerate(cues):
            dt = t - start
            if not 0 <= dt <= min(2, 6 / decay):
                continue
            phase = TAU * frequency * dt
            hit = sum(math.sin(phase * harmonic) / (1 + j * 1.4) for j, harmonic in enumerate(partials))
            hit *= .14 * min(1, dt * 110) * math.exp(-decay * dt)
            left_fx += hit * (.68 if idx % 2 else .91)
            right_fx += hit * (.91 if idx % 2 else .68)
        score.extend(struct.pack("<hh", int(32760 * fade * left), int(32760 * fade * right)))
        effects.extend(struct.pack("<hh", int(32760 * left_fx), int(32760 * right_fx)))
    writing(destination / "music.wav", score)
    writing(destination / "effects.wav", effects)
