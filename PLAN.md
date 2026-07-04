# Cocuk Sarki Studyosu — Plan

Claude CLI'a bagli bir dashboard'dan tek tikla animasyonlu cocuk sarkisi (YouTube) videosu ureten proje. Cikti: Instagram'da paylasilacak "bak bunu yaptim" demo videosu (dashboard'in ekran kaydi).

## 1. Vizyon / Instagram demosu
- Dashboard'a tema yaz (or. "kirmizi balik", "hayvanlar", "sayilar") -> tek tik -> animasyonlu sarki videosu cikar.
- Paylasilacak icerik = dashboard'in calisirken ekran kaydi. Yavas uretim adimlari (video-gen) timelapse'lenerek hizlandirilir.

## 2. Mimari (Niko pattern'i ile ayni mantik)
```
Dashboard (web)  ->  Bridge (Node server)  ->  claude CLI (headless orchestrator)
                                                   |-- Higgsfield MCP (gorsel/animasyon/TTS)
                                                   |-- Muzik API (sarki vokali)  [harici]
                                                   |-- ffmpeg (montaj)
                                                   -> output.mp4 (+ ops: YouTube upload)
```
- **Frontend:** hafif dashboard (Vite + React + Tailwind). Ekran kaydi demosu icin gorunum onemli.
- **Bridge:** Node, `claude -p --output-format stream-json` ile CLI'i orchestrator agent olarak spawn eder; ilerlemeyi dashboard'a stream eder. (Niko koprusu yeniden kullanilabilir.)
- **Orchestrator:** Claude, MCP araclarini cagirip asamalari yurutur; montaji ffmpeg ile yapar.

## 3. Pipeline (5 asama)
1. **Konsept + soz (Claude):** baslik, nakaratli sozler, storyboard (her dize <-> sahne gorsel tarifi), karakter tarifi.
2. **Muzik + vokal:** soylenen sarki. -> KRITIK KARAR, asagida.
3. **Gorsel/animasyon (Higgsfield):** tutarli karakter icin Soul (soul_2 + soul_id) egit -> sahne keyframe'leri (generate_image) -> her sahneyi animasyon (generate_video, image-to-video: seedance_2_0 / kling3_0_turbo).
4. **Montaj (ffmpeg):** sahneleri birlestir, sesle senkronla, karaoke altyazi (zıplayan top klasik cocuk sarkisi efekti).
5. **Yayin (opsiyonel):** thumbnail (generate_image) + YouTube Data API upload (baslik/aciklama/etiket).

## 4. KRITIK KARAR — sarki sesi
Higgsfield generate_audio SADECE konusma (TTS, Seed Audio) yapiyor; soylenen sarki/muzik uretmiyor. Iki yol:
- **A) Gercek soylenen sarki:** harici muzik-gen (Suno / Udio / ElevenLabs Music) API. En iyi sonuc; ekstra hesap + API + telif sartlari.
- **B) Enstrumantal + TTS tekerleme:** telifsiz enstrumantal yatak + Higgsfield Seed Audio ile ritmik/soylenen tekerleme. Higgsfield icinde kalir, daha ucuz; "sarki"dan cok "muzikli tekerleme" hissi.
- **Oneri:** demo etkisi icin A (Suno) + tum gorseller Higgsfield.

## 5. Dashboard ekranlari
- **Girdi:** tema, yas grubu, dil, stil (2D flat / 3D pixar / cut-out), sure.
- **Pipeline:** 5 adim sirayla yanar; her adimda onizleme (soz metni, ses player, sahne thumbnail'lari, canli log).
- **Sonuc:** video player + Indir + (mock ya da gercek) Yayinla.

## 6. Fazlar
- **Faz 0 (~yarim gun):** muzik yolunu dogrula (Suno API erisimi VEYA enstrumantal+TTS testi). Tek engelleyici karar bu.
- **Faz 1 — MVP demo (~2-3 gun):** tek stil, Claude soz yazar, 1 sarki, 4-6 sahne, ffmpeg montaj + karaoke altyazi, basit dashboard, uctan uca tek tik. Instagram demosu icin yeterli.
- **Faz 2 — cila:** Soul ile karakter tutarliligi, cok tema/stil, thumbnail, YouTube upload.
- **Faz 3 — olcek:** kuyruk/batch, gunde N video, kanal otomasyonu.

## 7. Riskler
- **Sarki sesi** (Bolum 4) — en buyuk belirsizlik; Faz 0'da coz.
- **Karakter tutarliligi** sahneler arasi -> Soul egitimi sart.
- **Sure & kredi:** video-gen sahne basina dakikalar + kredi harcar; demoda sahne sayisini sinirla + timelapse.
- **Telif:** muzik cikti lisansi (Suno ticari kullanim), altyazi fontlari, tema orijinalligi.

## 8. Varsayilan kararlar (kullanici onayi bekliyor)
Kullanici klavyeden uzaktayken konulan varsayilanlar; degistirilebilir:
- **Muzik/vokal:** Faz 0'da hem "gercek soylenen sarki (Suno)" hem "enstrumantal + TTS" kucuk ornekle denenip karsilastirilacak. Muhtemel tercih: Suno.
- **Dil:** Turkce (Instagram demosu icin). Olcekte Ingilizce kanal opsiyonel.
- **Yayin:** Bu surumde otomatik YouTube upload YOK; sadece video uretimi + indir/mock 'Yayinla'.
- **Sonraki adim:** onay gelince Faz 0 (muzik yolu dogrulama) ile basla.
