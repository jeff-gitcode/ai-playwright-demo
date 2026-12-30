# Walkthrough Video Evidence (G-8 / UJ-06)

Final published video measured on 2026-12-30 from real local surfaces (no CLI footage, no static screenshots or evidence cards, no secrets).

| Gate | Measured result | Pass |
|---|---|---|
| Duration (`ffprobe-static`) | `330.33 s` (> 300 s) | PASS |
| Video / audio codecs | `vp9` + `opus` | PASS |
| Black frames (`blackdetect=d=1:pix_th=0.10`) | `0` events | PASS |
| Mean volume (`volumedetect`) | `-27.4 dB` | PASS |
| Narration / SRT alignment | `edge-tts` (`en-US-AriaNeural`), `16` cues, `0` over-slot warnings | PASS |
| Live visual surface | real dashboard UI, target login→Products→human-gate UI, live OpenAPI tab, and live Allure HTML report directly during the journey; compact captions (`FontSize=12`) leave the UI unobstructed | PASS |
| Mid-step frames | `16/16` extracted and visually checked against narration | PASS |
| README preview | `assets/user-journey.gif`, `1280×720`, `4 fps`, `165` frames, `41.29s` (8× full-video), `4,710,196` bytes, palettegen/paletteuse | PASS |

- **Command:** `npm run video` → `scripts/record_user_journey_video.mjs` + `scripts/narrate_video.py` + `scripts/verify_video.mjs`; final line `== all video gates passed ==` (exit `0`).
- **Timeline:** `results/journey-video/journey-timeline.json` (16 steps × 20 s = 330.3 s), derived from the actual step clock; `results/journey-video/narration.srt` derived from that timeline.
- **Artifacts (gitignored):** `results/journey-video/video-silent.webm`, `video.webm`, `audio.opus`, `narration.srt`, `journey-timeline.json`, `publisher-report.json`, `verification.json`, `frames/*.png`.
- **Committed preview:** [`assets/user-journey.gif`](../assets/user-journey.gif) — outside evidence directories, embedded in `README.md`.
- **Provenance of Allure proof (steps 12–14):** live HTTP-served `results/allure-report/` from the *preceding* passing E2E run (`4/4` passed, same suite), stated truthfully in narration; report regenerated after that run.
- **Motion rule:** real UI clicks/tabs plus genuine overflow scrolling or still holds via `lingerUi`; no CSS transform, margin, zoom, or injected scroll space.
- **Correction during verification:** first recording triggered 2 `blackdetect` events on dark live-API pages; changed those real pages to a light theme and re-recorded from scratch (second recording: `0` black events). Final re-record removed the two synthesized `setContent` JSON steps in favour of real dashboard refresh and real human-gate form submission, and shrank captions from `FontSize=20` to `12`. Mid-step frames inspected: `api-state.png`, `captcha-refusal.png`, `products.png`, `allure-report.png` — no login/404/error pages.
