# Reels V2 art direction benchmarks

These original, unapproved visual tests are for candidate art review. The episode staging command and brand profiles continue to define the existing contract. This layer composes with the fork's original WebGL and Canvas renderers.

- **Whyomaly** uses the Zach D Films native Three.js renderer, softbox environment and shadow pipeline. The scene uses the native materials workflow and takes a scale-first graphic approach from Kurzgesagt and object anchors from Breakdown. A rigid, ideal pendulum released at 0.9 radians trades gravitational potential energy for kinetic energy. The simulation solves `θ″ = −(g/L) sin θ` with velocity-first time stepping at 960 Hz, then plays at one-third speed. The turning point freezes at the first return to the release height. The arrow shows the tangent and direction during the swing.
- **Clue After Dark** uses the low-poly template's original 360 × 640 raster, 3× nearest display, pixel font, vertex snapping, texture tools and ordered dither. The corridor kit includes service doors, pipes, vents, fixtures, and pixel textures. The key on the cabinet and the drill label pay off when a moving silhouette is revealed as a training dummy on a turntable. The story resolves in this preview.
- **Perilvote** extends the original stick rig in its staged copy with jackets, highlights, glasses and sleeve strokes. The existing face, arm inverse kinematics, timing, compositing and Canvas engine animate two control-room operators. The last 210 frames hold a decision with three equal options and music continuing underneath.

The separate 48 kHz stereo WAV stems contain original temporary arrangements and hand-timed effects. Whyomaly uses a low mallet figure, Clue After Dark uses low suspense tones and physical cues, and Perilvote uses a continuous D-minor bed with restrained tonal cues. These tests contain no narration. Scene captions follow the edit.

## Render

Run `bash kit/setup.sh` once. For fast review, run `python3 reels/render_art_v2.py whyomaly /tmp/why-preflight --stills-only`. Omit `--stills-only` for the complete package. Brand slugs are `whyomaly`, `clue_after_dark` and `perilvote`. The output path must be unused. GitHub Actions uses hosted Linux runners, and the same CLI can run on a self-hosted worker with the kit dependencies.

Each package contains preflight stills, encoded-video frames, contact sheets, original scene and asset code, stems, FFprobe, full-decode and loudness diagnostics, and timing/run metadata. `--compare /path/to/unpacked-v1-artifact` adds a comparison against V1. V1 and V2 columns sample equivalent fractions of their different timelines. GitHub may require sign-in for artifact ZIP downloads.
