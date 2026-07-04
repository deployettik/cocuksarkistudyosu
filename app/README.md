# Çocuk Şarkı Stüdyosu — App (MVP)

Claude CLI'a bağlı dashboard'dan tek tıkla animasyonlu çocuk şarkısı videosu üretir. Bağımlılıksız Node sunucu + statik dashboard.

## Çalıştırma

```bash
cd cocuk-sarki-studyosu/app

# Tam mod: söz=Claude CLI, müzik=ElevenLabs (.env anahtarı), montaj=ffmpeg
npm start               # = node --env-file-if-exists=.env server.js

# Hızlı UI testi (mock söz). Windows PowerShell:
$env:MOCK='1'; npm start
```

Tarayıcıda: http://localhost:5050

## Gereksinimler
- Node 18+  (v24 test edildi)
- ffmpeg    (PATH'te; montaj bunu kullanır)
- claude    (PATH'te; söz üretimi için — yoksa otomatik mock söze düşer)
- ElevenLabs **ÜCRETLİ plan** + API anahtarı (`.env` → müzik). Free plan Music API'yi 402 ile reddeder; kod sessiz ize düşer.
- Higgsfield **ücretli hesap** + `claude` CLI'da Higgsfield MCP bağlı olmalı (görseller için). Kontrol: `claude mcp list`.

## Pipeline (5 aşama)
1. **Söz & Storyboard** — `providers/concept.js` (Claude CLI, `claude -p --output-format json`)
2. **Müzik & Vokal** — `providers/music.js` (ElevenLabs Music `/v1/music`; şarkı uzunluğu `SONG_SECONDS`, varsayılan 60s; MOCK=1 ile sessiz)
3. **Görseller & Animasyon** — `providers/visuals.js` (claude CLI → Higgsfield `generate_image` → `generate_video` image-to-video; MOCK=1 ile renkli slayt)
4. **Montaj** — `providers/assemble.js` (ffmpeg: normalize → altyazı → **şarkıya göre loop**; şarkı çıpa, hep tam çalar, video ona kesilir)
5. Bitti — `output/<jobId>/output.mp4`

## Gerçek sağlayıcıları takmak
- **Müzik (söylenen şarkı):** ✅ ElevenLabs Music adaptörü yazıldı (`providers/music.js`, POST `/v1/music`).
  `.env`'de `MUSIC_PROVIDER=elevenlabs` + `ELEVENLABS_API_KEY`. NOT: hesap ücretli plana geçince kod değişmeden çalışır.
- **Görsel/animasyon:** ✅ Bağlı — **tam animasyon**. `providers/visuals.js` her sahne için `claude` CLI'ı
  headless çağırır (`--dangerously-skip-permissions`); o da Higgsfield MCP ile `generate_image`
  (nano_banana_pro, keyframe) → `generate_video` (kling3_0_turbo, image-to-video, 5s) yapar, işi poll'leyip
  mp4 URL'ini döndürür; Node `scene_i.mp4` olarak indirir. Klip orkestrasyonu **opus** ile (uzun poll
  güvenilirliği; `HF_CLIP_MODEL` ile değişir). Hata olursa renkli slayta düşer.
  - Daha ucuz/hızlı: `VISUALS_ANIMATE=false` → sadece statik görsel (`scene_i.png`).
  - Karakter tutarlılığı şu an metin tarifiyle; upgrade: Soul (`soul_2`+`soul_id`) ya da referans görsel geçişi.

## Notlar
- Çıktılar `app/output/` altına yazılır (git'e girmesin).
- Instagram demosu = bu dashboard'ın ekran kaydı; yavaş üretim adımlarını timelapse'le.
