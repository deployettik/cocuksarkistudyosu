// 5 aşamalı üretim hattı: söz -> müzik -> görseller -> montaj -> bitti
import { generateConcept } from './providers/concept.js';
import { generateMusic } from './providers/music.js';
import { generateVisuals } from './providers/visuals.js';
import { assemble } from './providers/assemble.js';

export async function runPipeline(params, emit, jobDir) {
  const log = (msg) => emit({ type: 'log', msg });

  // 1) Söz & storyboard (Claude CLI)
  emit({ type: 'stage', id: 'concept', status: 'running', label: 'Söz & Storyboard' });
  const concept = await generateConcept(params, log);
  emit({ type: 'stage', id: 'concept', status: 'done', label: 'Söz & Storyboard', data: concept });

  // 2) Müzik & vokal (harici API — şimdilik mock)
  emit({ type: 'stage', id: 'music', status: 'running', label: 'Müzik & Vokal' });
  const music = await generateMusic({ concept, lang: params.lang }, log, jobDir);
  emit({ type: 'stage', id: 'music', status: 'done', label: 'Müzik & Vokal', data: { provider: music.provider, duration: music.duration } });

  // 3) Görseller & animasyon (Higgsfield — şimdilik mock slaytlar)
  emit({ type: 'stage', id: 'visuals', status: 'running', label: 'Görseller & Animasyon' });
  const visuals = await generateVisuals({ concept }, log, jobDir);
  emit({ type: 'stage', id: 'visuals', status: 'done', label: 'Görseller & Animasyon', data: { thumbs: visuals.thumbs } });

  // 4) Montaj (ffmpeg)
  emit({ type: 'stage', id: 'assemble', status: 'running', label: 'Montaj (ffmpeg)' });
  const { videoUrl } = await assemble({ concept, visuals, music, jobId: params.jobId }, log, jobDir);
  emit({ type: 'stage', id: 'assemble', status: 'done', label: 'Montaj (ffmpeg)' });

  emit({ type: 'done', videoUrl });
}
