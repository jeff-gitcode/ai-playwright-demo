#!/usr/bin/env node
/** Verify published video gates (>300s, VP9/Opus, 0 black, audio level, mid-step frames) + 8x GIF. */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'results/journey-video');
const FFMPEG = resolve(ROOT, 'node_modules/ffmpeg-static/ffmpeg.exe');
const FFPROBE = resolve(ROOT, 'node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe');
const GIF = resolve(ROOT, 'assets/user-journey.gif');
const FRAMES = resolve(OUT, 'frames');
mkdirSync(FRAMES, { recursive: true });
mkdirSync(resolve(ROOT, 'assets'), { recursive: true });

function run(bin, args, cwd = ROOT) {
  const r = spawnSync(bin, args, { cwd, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  if (r.error) throw r.error;
  return { status: r.status, out: r.stdout + r.stderr };
}

const probe = JSON.parse(run(FFPROBE, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', 'video.webm'], OUT).out);
const duration = Number(probe.format.duration);
const vCodec = probe.streams.find((s) => s.codec_type === 'video')?.codec_name;
const aCodec = probe.streams.find((s) => s.codec_type === 'audio')?.codec_name;
const black = run(FFMPEG, ['-i', 'video.webm', '-vf', 'blackdetect=d=1:pix_th=0.10', '-an', '-f', 'null', '-'], OUT).out;
const blackEvents = (black.match(/black_start:/g) ?? []).length;
const volume = run(FFMPEG, ['-i', 'video.webm', '-af', 'volumedetect', '-vn', '-f', 'null', '-'], OUT).out;
const meanVol = volume.match(/mean_volume:\s*([-\d.]+) dB/)?.[1] ?? '-inf';
const publisher = JSON.parse((await import('node:fs')).readFileSync(resolve(OUT, 'publisher-report.json'), 'utf8'));
const timeline = JSON.parse((await import('node:fs')).readFileSync(resolve(OUT, 'journey-timeline.json'), 'utf8'));

const midFrames = [];
for (const step of timeline) {
  const t = (step.start_s + step.end_s) / 2;
  const file = resolve(FRAMES, `${step.key}.png`);
  const r = run(FFMPEG, ['-y', '-v', 'error', '-ss', String(t), '-i', 'video.webm', '-frames:v', '1', file], OUT);
  if (r.status !== 0 || !existsSync(file)) throw new Error(`frame extraction failed for ${step.key}`);
  midFrames.push({ step: step.key, at_s: Number(t.toFixed(1)), file });
}

// 8x full-video preview outside evidence/, palettegen + paletteuse.
const gif = run(FFMPEG, [
  '-y', '-v', 'error', '-i', resolve(OUT, 'video.webm'), '-an',
  '-filter_complex', '[0:v]setpts=PTS/8,fps=4,scale=1280:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=2',
  '-loop', '0', GIF,
], ROOT);
if (gif.status !== 0) throw new Error(`GIF generation failed: ${gif.out}`);

const checks = {
  duration_gt_300: duration > 300,
  vp9_opus: vCodec === 'vp9' && aCodec === 'opus',
  black_events: blackEvents,
  mean_volume_db: Number(meanVol),
  audio_present: Number(meanVol) > -60,
  over_slot_warnings: publisher.over_slot_warnings.length,
  mid_step_frames: midFrames.length,
  gif_bytes: (await import('node:fs')).statSync(GIF).size,
};
const failed = !checks.duration_gt_300 || !checks.vp9_opus || blackEvents !== 0 || !checks.audio_present || checks.over_slot_warnings !== 0;
writeFileSync(resolve(OUT, 'verification.json'), JSON.stringify({ checks, midFrames }, null, 2), 'utf8');
console.log(JSON.stringify(checks));
if (failed) {
  console.error('VIDEO GATES FAILED');
  process.exit(1);
}
console.log('== all video gates passed ==');
