// Montaj + ŞARKIYA göre loop dikişini doğrular (API maliyeti yok; sahte 20sn tonu kullanır).
// node test-assemble.mjs  (önce test-visuals ile scene_0.mp4 üretilmiş olmalı)
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { assemble } from './providers/assemble.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jobDir = path.join(__dirname, 'output', 'test_visuals');

// sahte 20 sn'lik "şarkı" (5sn'lik klipten uzun; loop'u test etmek için)
const song = path.join(jobDir, 'test_song.mp3');
execSync(`ffmpeg -y -loglevel error -f lavfi -i "sine=frequency=440:duration=20" "${song}"`);

const concept = { scenes: [{ line: 'Merhaba!' }] };
await assemble({ concept, music: { path: song }, jobId: 'test_visuals' }, (m) => console.log('[log]', m), jobDir);

const out = path.join(jobDir, 'output.mp4');
const dur = execSync(`ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${out}"`).toString().trim();
console.log(`\noutput.mp4: ${(fs.statSync(out).size / 1024).toFixed(0)} KB, süre=${dur}s  (şarkı 20s ise loop çalışıyor demektir)`);
