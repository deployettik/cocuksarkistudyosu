// Müzik & vokal sağlayıcısı.
// GERÇEK: ElevenLabs Music (POST /v1/music) — sözlerden söylenen çocuk şarkısı üretir.
// Fallback: hata olursa sessiz iz (pipeline bozulmasın).
import fs from 'node:fs';
import path from 'node:path';
const PROVIDER = process.env.MUSIC_PROVIDER || 'mock';
const SONG_SECONDS = Number(process.env.SONG_SECONDS || 60); // hedef tam şarkı uzunluğu (sn)

export async function generateMusic({ concept, lang }, log, jobDir) {
  const duration = SONG_SECONDS;

  if (PROVIDER === 'elevenlabs') {
    try {
      return await viaElevenLabs({ concept, lang, duration }, log, jobDir);
    } catch (e) {
      log(`⚠️ ElevenLabs Music hatası: ${e.message} — sessiz ize düşülüyor.`);
      return { path: null, duration, provider: 'mock-silent (elevenlabs failed)' };
    }
  }

  log('Müzik: MOCK mod (sessiz iz). Gerçek şarkı için MUSIC_PROVIDER=elevenlabs + anahtar gerekiyor.');
  return { path: null, duration, provider: 'mock-silent' };
}

async function viaElevenLabs({ concept, lang, duration }, log, jobDir) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error('ELEVENLABS_API_KEY tanımlı değil (.env)');
  const model = process.env.ELEVENLABS_MODEL || 'music_v2';
  const langName = lang === 'en' ? 'English' : 'Turkish';

  const prompt = [
    `A cheerful, upbeat ${langName} nursery song for a 3-year-old child.`,
    `Simple catchy repeating melody, warm friendly child-like lead vocals, playful light acoustic-pop arrangement, clear singing, happy mood.`,
    `Title: "${concept.title}".`,
    `Sing these lyrics:\n${concept.lyrics.join('\n')}`,
  ].join(' ');

  log(`ElevenLabs Music: şarkı üretiliyor (${model}, ~${duration}s)... (birkaç saniye)`);
  const res = await fetch('https://api.elevenlabs.io/v1/music', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      prompt,
      music_length_ms: Math.max(3000, duration * 1000),
      model_id: model,
      force_instrumental: false,
    }),
  });

  if (!res.ok) {
    const t = await res.text().catch(() => '');
    throw new Error(`HTTP ${res.status} ${t.slice(0, 200)}`);
  }

  const buf = Buffer.from(await res.arrayBuffer());
  const out = path.join(jobDir, 'music.mp3');
  fs.writeFileSync(out, buf);
  log(`✅ ElevenLabs Music hazır: ${(buf.length / 1024).toFixed(0)} KB`);
  return { path: out, duration, provider: 'elevenlabs' };
}
