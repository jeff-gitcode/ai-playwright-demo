#!/usr/bin/env python3
"""Generate edge-tts narration aligned to journey-timeline.json, burn SRT, mux VP9+Opus."""
import asyncio
import json
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "results" / "journey-video"
FFMPEG = ROOT / "node_modules" / "ffmpeg-static" / "ffmpeg.exe"
FFPROBE = ROOT / "node_modules" / "ffprobe-static" / "bin" / "win32" / "x64" / "ffprobe.exe"
VOICE = "en-US-AriaNeural"


def ffprobe_duration(path: Path) -> float:
    out = subprocess.check_output([
        str(FFPROBE), "-v", "error", "-show_entries", "format=duration",
        "-of", "default=noprint_wrappers=1:nokey=1", str(path),
    ], text=True)
    return float(out.strip())


def srt_time(seconds: float) -> str:
    ms = int(round(seconds * 1000))
    h, rem = divmod(ms, 3_600_000)
    m, rem = divmod(rem, 60_000)
    s, ms = divmod(rem, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def escape_srt(text: str) -> str:
    return text.replace("\n", " ")


async def main() -> int:
    timeline = json.loads((OUT / "journey-timeline.json").read_text(encoding="utf-8"))
    seg_dir = OUT / "audio"
    seg_dir.mkdir(parents=True, exist_ok=True)
    cues, concat_lines, warnings = [], [], []

    for idx, step in enumerate(timeline):
        slot = step["end_s"] - step["start_s"]
        mp3 = seg_dir / f"{idx:02d}-{step['key']}.mp3"
        await edge_tts.Communicate(step["narration"], VOICE, rate="+0%").save(str(mp3))
        audio_dur = ffprobe_duration(mp3)
        if audio_dur > slot:
            warnings.append(f"{step['key']}: audio {audio_dur:.2f}s > slot {slot:.2f}s")
        padded = seg_dir / f"{idx:02d}-{step['key']}.wav"
        subprocess.run([
            str(FFMPEG), "-y", "-v", "error", "-i", str(mp3),
            "-af", f"apad,atrim=duration={slot:.3f}", "-ar", "48000", "-ac", "2", str(padded),
        ], check=True)
        concat_lines.append(f"file '{padded.as_posix()}'")
        cue_start = step["start_s"] + 0.2
        cue_end = min(step["end_s"] - 0.2, cue_start + audio_dur + 1.0)
        cues.append(f"{idx + 1}\n{srt_time(cue_start)} --> {srt_time(cue_end)}\n{escape_srt(step['narration'])}\n")

    srt = OUT / "narration.srt"
    srt.write_text("\n".join(cues), encoding="utf-8")
    concat = seg_dir / "concat.txt"
    concat.write_text("\n".join(concat_lines) + "\n", encoding="utf-8")
    audio = OUT / "audio.opus"
    subprocess.run([
        str(FFMPEG), "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(concat),
        "-c:a", "libopus", "-b:a", "96k", str(audio),
    ], check=True)

    # Burn SRT with libass while encoding VP9 + Opus (relative paths avoid Windows drive-colon escaping).
    subprocess.run([
        str(FFMPEG), "-y", "-v", "error", "-i", "video-silent.webm", "-i", "audio.opus",
        "-vf", "subtitles=narration.srt:force_style='FontSize=12,Outline=1,Shadow=0,Alignment=2,MarginV=12'",
        "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-deadline", "realtime", "-cpu-used", "5",
        "-c:a", "libopus", "-b:a", "96k", "-shortest", "video.webm",
    ], cwd=str(OUT), check=True)

    report = {
        "voice": VOICE,
        "steps": len(timeline),
        "duration_s": round(ffprobe_duration(OUT / "video.webm"), 2),
        "over_slot_warnings": warnings,
        "srt": str(srt),
    }
    (OUT / "publisher-report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report))
    return 1 if warnings else 0


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
