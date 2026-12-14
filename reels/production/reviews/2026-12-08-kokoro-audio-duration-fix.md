# Kokoro finishing audio defect — 2026-12-08

Run 48016678422: six episodes passed, episodes 51, 53 and 54 failed audio-duration validation; episode 60 failed decoded true-peak validation (-0.98 dBTP).

Root cause reproduced using episode 51's actual generated stems: a 46 s music/effects source and 38.705 s narration were mixed by a live apad/asplit/sidechaincompress/amix(duration=first) graph, producing 44.849 s PCM. The encoded result was 44.9 s. Materializing the padded narration, mixing with duration=longest, and checking exact 48 kHz sample counts produced 46.000 s PCM and 46.000 s AAC. With -2.3 dBTP normalization headroom, decoded episode 51 audio measured -14.30 LUFS and -2.18 dBTP on the diagnostic environment.

The correction retains the strict duration, loudness, peak, full-decode and silence validation thresholds. No silence is appended to the final mix to hide truncation. Narration, shot timing, and voting options are unchanged. Only the diagnostic audio repair has been tested; the four failed episode packages require rerun/remix and complete media QA. The approved soundtrack is still unavailable. No publication or visual approval is implied.

## Follow-up correction

Remixing the actual failed artifacts with the first correction exposed residual silence at 44.887 s in episode 51 and 53.336 s in episode 53: `amix=duration=longest` maintained length but streaming sidechain compression still truncated the music itself. Replaced that streaming graph with a full-length sample-domain RMS ducking envelope and 20 ms attack / 260 ms release smoothing. Verify all stems and mixed PCM lengths, check AAC-decoded loudness and true peak, and run silence detection after muxing. Preserve the existing encoded picture streams, scripts and Kokoro voice recordings in audio-only repairs. This correction supersedes the initial streaming sidechain repair, not the QA thresholds.
