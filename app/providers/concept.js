// Şarkı sözü + storyboard üretimi. Varsayılan: gerçek Claude CLI (headless). Hata/timeout olursa mock.
import { runCmd } from './util.js';

const FORCE_MOCK = process.env.MOCK === '1';

export async function generateConcept(params, log) {
  if (!FORCE_MOCK) {
    try {
      log('Söz yazılıyor (Claude CLI)...');
      const concept = await viaClaudeCLI(params);
      log(`Söz hazır: "${concept.title}" — ${concept.scenes.length} sahne`);
      return concept;
    } catch (e) {
      log(`Claude CLI kullanılamadı (${e.message}); mock söze geçiliyor.`);
    }
  }
  const concept = mockConcept(params);
  log(`Mock söz: "${concept.title}"`);
  return concept;
}

async function viaClaudeCLI({ theme, age, lang }) {
  const langName = lang === 'en' ? 'İngilizce' : 'Türkçe';
  const prompt = [
    `Sen bir çocuk şarkısı söz yazarısın. ${langName} dilinde, ${age} yaş çocuklar için,`,
    `"${theme}" temalı, neşeli ve nakaratı tekrar eden bir çocuk şarkısı yaz.`,
    `Çıktıyı SADECE geçerli JSON olarak ver, başka hiçbir şey yazma. Şu şemada:`,
    `{"title": string, "character": "ana karakterin kısa görsel tarifi", "scenes": [{"line": "şarkının o dizesi", "visual": "o dize için sahne görsel tarifi"}]}`,
    `Tam 6 sahne olsun. Nakarat 1., 4. sahnelerde tekrar etsin.`,
  ].join(' ');

  const { out } = await runCmd('claude', ['-p', '--output-format', 'json'], {
    shell: true, stdin: prompt, timeoutMs: 90000,
  });

  const outer = JSON.parse(out);
  let text = typeof outer.result === 'string' ? outer.result : JSON.stringify(outer);
  text = text.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/i, '').trim();
  const data = JSON.parse(text);
  if (!Array.isArray(data.scenes) || data.scenes.length === 0) throw new Error('sahne yok');
  data.lyrics = data.scenes.map((s) => s.line);
  return data;
}

function mockConcept({ theme, lang }) {
  const t = (theme || 'balık').trim();
  const Cap = t.charAt(0).toLocaleUpperCase('tr') + t.slice(1);
  const scenes = [
    { line: `${Cap}, ${t}, neredesin?`, visual: `Gülümseyen ${t} karakteri sabah güneşinde, pastel arka plan` },
    { line: `Sabah oldu, uyan hadi!`, visual: `${t} esneyerek uyanıyor, yumuşak bulutlar` },
    { line: `Ellerini yıkadın mı?`, visual: `${t} lavaboda ellerini yıkıyor, köpükler uçuşuyor` },
    { line: `${Cap}, ${t}, neredesin?`, visual: `${t} zıp zıp zıplayarak koşuyor, yeşil çimenlik` },
    { line: `Beraber sayalım: bir, iki, üç!`, visual: `Üç renkli balon, ${t} sayıyor, konfeti` },
    { line: `${Cap} ile mutlu son!`, visual: `${t} el sallıyor, gökkuşağı ve yıldızlar` },
  ];
  return {
    title: `${Cap} Şarkısı`,
    character: `Sevimli, yuvarlak hatlı, büyük gözlü bir ${t} karakteri; çocuk kitabı çizim tarzı`,
    scenes,
    lyrics: scenes.map((s) => s.line),
  };
}
