# Çocuk Şarkı Stüdyosu

Claude CLI'a bağlı bir dashboard'dan **tek tıkla** animasyonlu çocuk şarkısı videosu üreten deneysel stüdyo.

## Nasıl çalışır (5 aşama)

1. **Söz & Storyboard** — Claude CLI şarkı sözü + sahne planı yazar
2. **Müzik & Vokal** — ElevenLabs Music ile söylenen (gerçek vokal) şarkı
3. **Görsel & Animasyon** — Higgsfield: `generate_image` → `generate_video` (image-to-video)
4. **Montaj** — ffmpeg: sahneler + karaoke altyazı; **şarkı çıpa**, görüntü şarkıya göre loop'lanır
5. **Çıktı** — hazır `output.mp4`

Mimari: Dashboard → Node köprü → `claude` CLI (headless orchestrator) → Higgsfield MCP + ElevenLabs + ffmpeg.

## Çalıştırma

```bash
cd app
cp .env.example .env      # ElevenLabs API anahtarını gir
node server.js            # http://localhost:5050 -> tema yaz -> "Şarkıyı Üret"
```

Ayrıntı: [`app/README.md`](app/README.md) · Plan/mimari: [`PLAN.md`](PLAN.md)

## Gereksinimler

- Node 18+, ffmpeg (PATH'te)
- `claude` CLI (PATH'te) + Higgsfield MCP bağlı (`claude mcp list`)
- ElevenLabs **ücretli plan** (Music API) + API anahtarı
- Higgsfield ücretli hesap

## Notlar

- Gizli anahtarlar `app/.env` içinde tutulur (repoya **dahil değildir**).
- Üretilen medya `app/output/` altına yazılır (repoya dahil değildir).
- Deneysel bir projedir; `deployettik` Instagram içerikleri için hazırlanmıştır.
