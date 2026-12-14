# Reels production instructions

Before working on Reels production, read the complete `REELS_MASTER_SPEC.md` including every addendum whenever the authoritative original is available. If absent, report the missing source and preserve the existing working production rules and user-provided inputs. Never reconstruct the master specification from summaries or conversation memory.

Add approved changes as dated sections at the end of the master. Preserve the prior document as an exact byte prefix and run the append-only check against the latest authoritative Git revision. A candidate video or asset remains unapproved until the user expressly approves it.

Read `reels/brand_profiles.json`, `reels/production/records/` and the current production and visual QA guides. Respect the recorded character anatomy correction, native engine and technical export requirements. Preserve externally supplied narration, decisions, ending and source bytes. Report problems in controlled outputs. Render and inspect actual frames before visual approval. Keep art tests separate from publication and never publish automatically.

Interpret “generate N videos” as an autonomous review batch of the named brand. “Per project” covers the three Reels brands. “Another batch” uses the last recorded brand and quantity and includes the registered history. If the context leaves those parameters unavailable, report the missing context. “Generate a preview” stages one candidate and uses the same approval, native rendering and verification rules.

Authoring providers propose stories and native requirements. A hosted render job executes those files and never invents missing production references. Preserve the supplied script for external mode and keep an unsent record of missing assets, flagged story issues and approval blockers.

## Permanent voiced-export audio regression (2026-12-08)

Before modifying or using the Kokoro finishing pipeline, read `reels/production/reviews/2026-12-08-kokoro-audio-duration-fix.md` and the corrected `reels/production/finish_kokoro.py`. Preserve the exact full-length stereo PCM sample-count gate, materialized padded narration, longest-input mixing, decoded loudness and true-peak gates, and music through the seven-second Perilvote voting screen. Never append silence to conceal a truncated mix or relax validation. Retry only failed exports, reusing verified original narration and picture streams where possible. Do not treat artifacts uploaded by failed jobs as validated deliverables.

Follow-up: exact mixed sample count is not sufficient if a streaming sidechain loses the soundtrack. Use the full-length sample-domain RMS ducking envelope in `finish_kokoro.py`, with attack/release smoothing, and verify decoded silence detection through the final vote. This supersedes streaming sidechaincompress/amix as the voiced finishing implementation. Retry AAC normalization with additional headroom as necessary, preserving the same decoded loudness and peak gates.
