// Görseller & animasyon sağlayıcısı.
// GERÇEK (higgsfield):
//   ANIMATE (varsayılan): her sahne için `claude` CLI headless -> Higgsfield MCP:
//     generate_image (nano_banana_pro, keyframe) -> generate_video (kling3_0_turbo, image-to-video)
//     -> Node video URL'ini scene_i.mp4 olarak indirir. Thumbnail = keyframe görsel URL'i.
//   ANIMATE=false: sadece görsel -> scene_i.png (eski davranış).
// MOCK: düz renkli slayt.  (MOCK=1 ya da VISUALS_PROVIDER=mock)
import fs from 'node:fs';
import path from 'node:path';
import { runCmd, PALETTE, escapeXml } from './util.js';

const PROVIDER = process.env.VISUALS_PROVIDER || 'higgsfield';
const ANIMATE = process.env.VISUALS_ANIMATE !== 'false'; // varsayılan: animasyon açık
const VISUALS_MODEL = process.env.VISUALS_MODEL || 'claude-sonnet-5'; // nested claude modeli
const IMG_MODEL = process.env.HF_IMAGE_MODEL || 'nano_banana_pro';    // Higgsfield görsel modeli
const VIDEO_MODEL = process.env.HF_VIDEO_MODEL || 'kling3_0_turbo';   // Higgsfield video modeli
const CLIP_MODEL = process.env.HF_CLIP_MODEL || 'claude-opus-4-8';    // image->video orkestrasyonu (uzun poll, güvenilirlik)

export async function generateVisuals({ concept }, log, jobDir) {
  if (process.env.MOCK === '1' || PROVIDER === 'mock') {
    return mockVisuals({ concept }, log, jobDir);
  }
  return higgsfieldVisuals({ concept }, log, jobDir);
}

// ---- GERÇEK: Higgsfield (claude CLI -> MCP) ----
async function higgsfieldVisuals({ concept }, log, jobDir) {
  const scenes = [];
  const thumbs = [];
  const job = path.basename(jobDir);
  for (let i = 0; i < concept.scenes.length; i++) {
    const s = concept.scenes[i];
    try {
      if (ANIMATE) {
        log(`Sahne ${i + 1}/${concept.scenes.length}: görsel → animasyon üretiliyor... (birkaç dk)`);
        const { video_url, image_url } = await genOneClip(s, concept);
        await download(video_url, path.join(jobDir, `scene_${i}.mp4`));
        thumbs.push(image_url || svgThumb({ ...s, color: PALETTE[i % PALETTE.length] }, i));
      } else {
        log(`Sahne ${i + 1}/${concept.scenes.length}: Higgsfield görsel üretiliyor... (~40s)`);
        const url = await genOneImage(s, concept);
        await download(url, path.join(jobDir, `scene_${i}.png`));
        thumbs.push(`/output/${job}/scene_${i}.png`);
      }
      log(`Sahne ${i + 1} hazır ✅`);
    } catch (e) {
      log(`⚠️ Sahne ${i + 1} başarısız (${e.message.slice(0, 90)}); renkli slayta düşülüyor.`);
      await renderSlide(jobDir, i, PALETTE[i % PALETTE.length]);
      thumbs.push(svgThumb({ ...s, color: PALETTE[i % PALETTE.length] }, i));
    }
    scenes.push({ ...s });
  }
  return { scenes, thumbs };
}

// görsel -> animasyonlu klip (image-to-video)
async function genOneClip(scene, concept) {
  const prompt =
    `You are generating ONE animated scene for a children's song video using Higgsfield tools. ` +
    `Work fully autonomously — do NOT stop to ask questions and do NOT give progress updates.\n` +
    `1) Call generate_image (model ${IMG_MODEL}, aspect ratio 16:9). Scene: ${scene.visual}. ` +
    `Main character (keep design consistent): ${concept.character}. Style: bright cheerful children's cartoon illustration, no text.\n` +
    `2) Using that generated image as the START FRAME, call generate_video (model ${VIDEO_MODEL}, duration 5 seconds, ` +
    `prompt: "gentle subtle animation, the character and background move softly, slow smooth camera, children's cartoon").\n` +
    `3) The video job is ASYNCHRONOUS and may take 2-4 minutes. Keep polling its status in a loop (check repeatedly) ` +
    `until the job is FINISHED and a downloadable mp4 URL is available. Be patient; NEVER stop early; NEVER ask the user anything.\n` +
    `Only once the mp4 is ready, output your FINAL message as ONLY this JSON (no other text, no markdown): ` +
    `{"image_url":"<image url>","video_url":"<direct downloadable mp4 url>"}`;

  const text = await runClaudeText(prompt, 540000, CLIP_MODEL);
  const data = extractJson(text) || {};
  const video_url = data.video_url || extractUrl(text, 'mp4');
  const image_url = data.image_url || extractUrl(text, 'png');
  if (!video_url) throw new Error('video URL yok: ' + text.slice(0, 120));
  return { video_url, image_url };
}

// sadece görsel
async function genOneImage(scene, concept) {
  const prompt =
    `Use the Higgsfield generate_image tool with model ${IMG_MODEL} to create ONE image (aspect ratio 16:9).\n` +
    `Scene: ${scene.visual}\nMain character (keep design consistent): ${concept.character}\n` +
    `Style: bright, cheerful children's cartoon illustration, no text in the image.\n` +
    `Wait until the generation job is finished, then return ONLY JSON: {"url":"<direct downloadable image URL>"} and nothing else.`;
  const text = await runClaudeText(prompt, 240000, VISUALS_MODEL);
  const data = extractJson(text) || {};
  const url = data.url || extractUrl(text, 'png');
  if (!url) throw new Error('görsel URL yok: ' + text.slice(0, 120));
  return url;
}

// nested claude'u headless çalıştırıp sonuç METNİNİ döndürür
async function runClaudeText(prompt, timeoutMs, model) {
  const { out } = await runCmd('claude',
    ['-p', '--output-format', 'json', '--dangerously-skip-permissions', '--model', model],
    { shell: true, stdin: prompt, timeoutMs });
  const outer = JSON.parse(out);
  return typeof outer.result === 'string' ? outer.result : JSON.stringify(outer);
}

// metinden JSON çıkar (fence'li / prose sarmalı olsa bile)
function extractJson(text) {
  const t = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  try { return JSON.parse(t); } catch {}
  const m = t.match(/\{[\s\S]*\}/);
  if (m) { try { return JSON.parse(m[0]); } catch {} }
  return null;
}

// son çare: metindeki ilk .<ext> URL'ini yakala
function extractUrl(text, ext) {
  const m = String(text).match(new RegExp(`https?:\\/\\/[^\\s"')]+\\.${ext}[^\\s"')]*`, 'i'));
  return m ? m[0] : null;
}

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`indirme HTTP ${res.status}`);
  fs.writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
}

// ---- MOCK: renkli slayt ----
async function mockVisuals({ concept }, log, jobDir) {
  const scenes = concept.scenes.map((s, i) => ({ ...s, color: PALETTE[i % PALETTE.length] }));
  for (let i = 0; i < scenes.length; i++) {
    await renderSlide(jobDir, i, scenes[i].color);
    log(`Sahne ${i + 1}/${scenes.length} görseli hazır (mock slayt)`);
  }
  return { scenes, thumbs: scenes.map((s, i) => svgThumb(s, i)) };
}

async function renderSlide(jobDir, i, color) {
  const outPng = path.join(jobDir, `scene_${i}.png`);
  await runCmd('ffmpeg', ['-y', '-f', 'lavfi', '-i', `color=c=${color}:s=1280x720`, '-frames:v', '1', outPng]);
}

function svgThumb(s, i) {
  const fill = '#' + (s.color || '0x334155').replace('0x', '');
  const line = escapeXml((s.line || '').slice(0, 42));
  const visual = escapeXml((s.visual || '').slice(0, 60));
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='180'>` +
    `<rect width='320' height='180' rx='14' fill='${fill}'/>` +
    `<rect x='10' y='10' width='40' height='24' rx='8' fill='#00000022'/>` +
    `<text x='30' y='27' font-family='sans-serif' font-size='14' font-weight='700' fill='#1f2937' text-anchor='middle'>${i + 1}</text>` +
    `<text x='160' y='95' font-family='sans-serif' font-size='18' font-weight='700' fill='#1f2937' text-anchor='middle'>${line}</text>` +
    `<text x='160' y='125' font-family='sans-serif' font-size='11' fill='#374151aa' text-anchor='middle'>${visual}</text>` +
    `</svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg);
}
