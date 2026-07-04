// Higgsfield image-to-video bağlantısını UCUZ doğrulamak için TEK sahnelik test.
// Çalıştır: node test-visuals.mjs   (app/ dizininden)
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { generateVisuals } from './providers/visuals.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const jobDir = path.join(__dirname, 'output', 'test_visuals');
fs.rmSync(jobDir, { recursive: true, force: true });
fs.mkdirSync(jobDir, { recursive: true });

const concept = {
  title: 'Test',
  character: 'cute round smiling red fish, big friendly eyes, children book illustration style',
  scenes: [{ line: 'Merhaba!', visual: 'red fish waving hello in a sunny blue sea' }],
};

const r = await generateVisuals({ concept }, (m) => console.log('[log]', m), jobDir);
console.log('\nthumbs:', r.thumbs);
const mp4 = path.join(jobDir, 'scene_0.mp4');
const png = path.join(jobDir, 'scene_0.png');
for (const f of [mp4, png]) {
  if (fs.existsSync(f)) console.log(f, `${(fs.statSync(f).size / 1024).toFixed(0)} KB`);
}
