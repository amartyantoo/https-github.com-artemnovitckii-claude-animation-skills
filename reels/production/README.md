# Reels episode production

This layer stages original external scripts and renders review copies. It keeps the approved benchmarks, artwork and profile configuration under their existing ownership. Read any master production specification alongside this guide when the master is available.

## Release requirements

- Correct shoulder and hip origin, elbow and knee direction, continuous limbs, purposeful poses and consistent characters are mandatory. Every action must serve a story beat. Plant weight-bearing feet and keep held objects on their solved sockets across camera cuts.
- Accept external narration from plain text, Markdown or JSON and preserve the original source and narration. Do not repair errors by silently changing story text. Return contradictions and scientific issues for correction before rendering. Automated semantic checks cover specific rules and declared facts. Review the complete narration for meaning, factual accuracy, timing and resolution.
- Use the existing brand profiles and native engines. Whyomaly uses an accurate dimensional science demonstration with linked measurements. Clue After Dark uses PS1 textures and a self-contained resolution and twist within one episode. Perilvote uses the existing Hazard Red artwork, continuous D-minor music and a final, seven-second decision with three simultaneous, equally weighted choices. No outcome is shown.
- Inspect actual preflight frames, then review the encoded timeline, final shots and audio. The technical contract covers frame size, aspect, cadence, color range, H.264, audio streams, peak, loudness, fast-start and full decode.
- Art tests live outside the publishing inventory and carry `approved: false`. Production review candidates also require explicit approval before publishing. No cloud publisher is invoked.

## Commands

Run `bash kit/setup.sh` for visuals. For local Kokoro and Parakeet timing, run `bash kit/setup.sh --voice` once.

```sh
python3 reels/render_art_v2.py perilvote /tmp/relay-plan --script reels/production/examples/relay-dispatch.md --plan-only
python3 reels/render_art_v2.py perilvote /tmp/relay-render --script reels/production/examples/relay-dispatch.md
python3 reels/render_art_v2.py whyomaly /tmp/science-voice --script reels/production/examples/pendulum.txt --voice
node reels/tests/animation.test.mjs
python3 -m unittest discover -s reels/tests
```

All output directories must be new. `--stills-only` stops after native preflight. Use `--voice` for measured narration and word captions, or omit it for a captioned, unvoiced art test. Use `--voice --production-review` for the captioned and clean MP4s, matching metadata and separate QA. The alignment gate refuses unmatched words and never invents their boundaries. The script file and decoded narration are both retained. Exact source text remains the authority even when temporary caption cards are shorter than the narration.

## Episode manifest

Provide `episode_id`, `brand`, `internal_title` and `narration`. A text file can infer ID and title from the filename. A Markdown file may open with a JSON object delimited by lines containing `---`. The entire remaining body is narration. For a Perilvote text or Markdown file without frontmatter, supply `--decision` with a JSON object containing `question` and `choices`. The latter contains exactly three distinct strings in A, B, C order. The vote renderer assigns the letters.

Optional fields include integer `duration` in seconds, `characters` with stable IDs and compatible looks, `story_beats`, `visual_instructions`, `environment`, `props` and `dialogue`. Put spoken dialogue in exact `narration` at its intended position. Dialogue entries can retain speaker and scene intent for storyboarding. A beat may provide a caption for picture-only tests and invariant `facts`. A changed story state belongs in a beat's action or description so it is distinct from an invariant fact.

## Scene description

The generated `scene.json` can be edited directly or authored by ChatGPT or Codex, then supplied via `--scene`. Use the generated plan as the contract and keep it versioned with the source script. Authors write structured scene data and do not have to implement JavaScript. The active catalogs include the science studio with pendulum, service wing with drill key and dummy, and Perilvote control and relay rooms with a dispatch slip and relay.

A scene names a brand and episode ID, an integer duration, shared characters and a contiguous array of shots. Each shot supplies its time span, camera preset and optional position/look target or Canvas crop, environment ID, assets, actors, lighting, timed effects, sound cues, caption and transition. For Perilvote, actor entries can choose an identity, facing and world-space action target, with an explicit hand where relevant. A prop can reference a solved actor hand, follow ordered grab and release contacts, or use an absolute placement. World-space Canvas coordinates are upstream of shot camera crop. Whyomaly and Clue use their native shot catalogs and camera systems. The current catalog is intentionally small. An author must map a script to an appropriate existing scene, or add an asset or native setup when the story calls for something new.

Start with script validation and voice timing, then set the story beats and cameras, select native assets, animate the actors, apply score and cues, compose captions, inspect frames, render, verify the streams, and review the metadata before export. The render path preserves the existing PNG/WebGL and JPEG/Canvas engines and the limited-range FFmpeg conversion.

## Universal review builds

The dated master addendum depends on the authoritative `REELS_MASTER_SPEC.md` and referenced brand, retention and benchmark files. The repository reference record names the unavailable sources. Historical scope is limited to the repository inventory. No publishing schema or production approval is implied by a review package.

```sh
python3 reels/produce.py /tmp/staged-review --batch --stills-only
python3 reels/produce.py /tmp/autonomous --autonomous --brand perilvote --timing kokoro --stills-only
python3 reels/produce.py /tmp/staged-review --batch --review reels/production/reviews/render-authorizations.json
python3 reels/production/master_guard.py BASELINE_SHA REELS_MASTER_SPEC.md
```

The same CLI accepts `--script` and an optional validated `--scene`. Unknown visual requirements generate asset-creation requests. A missing scene blocks rendering rather than substituting an existing room. The repository inventory imports staged stories and available native examples. Exact narration hashes, token overlap and authored premise and mechanism fields give a limited duplicate check. These signals do not establish uniqueness across unavailable history.

The offline provider compares multiple authored narrative kernels in a separate editorial pass. Its supply is finite. Install a local Ollama model and supply `--ollama http://127.0.0.1:11434 --model MODEL` for additional candidates. `--count` and `--brand all` request batch generation. Generated stories can require a new asset or scene before they can render. The open-ended provider cannot author new engine code within a GitHub Actions runner. Use Codex or ChatGPT to author and review those modules, then record the verified assets and executable scene. GitHub Actions runs deterministic build and QA steps.

The Canvas layer uses the corrected rig, independently articulated dragon and alien props, and modular interiors, infrastructure, landscapes and architecture. Its authored coverage maps list the story-specific visual for each staged beat. Effects, captions and cut points use the same timeline on seeks. Existing Three.js, PS1 and Canvas benchmark paths are preserved.

Each job retains the exact script, score and effects stems, clean review master, captioned preview, subtitle source, frame sheet, timing provenance, technical report and unapproved metadata. The preview soundtrack omits narration. Kokoro and its actual word alignment can run privately to drive captions. If that timing is absent, the subtitle source reports the estimate. A preflight pass must cite the exact input digest before full rendering. The checkpoint preserves a complete native capture across later failures and isolates one episode's errors from others. Visual inspection of encoded output is required separately.
