// Montaj: sahne klipleri/görselleri -> normalize -> altyazılı birleştir -> ŞARKIYA göre döngüle -> output.mp4
// ÖNEMLİ: şarkı ana çıpadır. Görüntü, şarkının TAMAMINI kaplayacak şekilde loop'lanır; şarkı asla kesilmez.
import fs from 'node:fs';
import path from 'node:path';
import { runCmd, PER_SCENE } from './util.js';

const VF_FIT = 'scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=white,fps=25';

export async function assemble({ concept, music, jobId }, log, jobDir) {
  const n = concept.scenes.length;

  // 1) her sahneyi PER_SCENE saniyelik norm_i.mp4'e normalize et (video klip VEYA görsel slayt)
  for (let i = 0; i < n; i++) {
    const norm = `norm_${i}.mp4`;
    if (fs.existsSync(path.join(jobDir, `scene_${i}.mp4`))) {
      await runCmd('ffmpeg', ['-y', '-i', `scene_${i}.mp4`, '-an', '-t', String(PER_SCENE),
        '-vf', VF_FIT, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', norm], { cwd: jobDir });
    } else {
      await runCmd('ffmpeg', ['-y', '-loop', '1', '-t', String(PER_SCENE), '-i', `scene_${i}.png`,
        '-vf', VF_FIT, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', norm], { cwd: jobDir });
    }
    log(`Sahne ${i + 1}/${n} normalize edildi`);
  }

  // 2) concat listesi + altyazı (görüntünün benzersiz süresi boyunca)
  let list = '';
  for (let i = 0; i < n; i++) list += `file 'norm_${i}.mp4'\n`;
  fs.writeFileSync(path.join(jobDir, 'list.txt'), list);

  let srt = '';
  for (let i = 0; i < n; i++) {
    srt += `${i + 1}\n${ts(i * PER_SCENE)} --> ${ts((i + 1) * PER_SCENE)}\n${concept.scenes[i].line}\n\n`;
  }
  fs.writeFileSync(path.join(jobDir, 'subs.srt'), srt);

  // 3) Pass A: klipleri birleştir + altyazı yak -> scenes_sub.mp4 (sessiz)
  const concatBase = ['-y', '-f', 'concat', '-safe', '0', '-i', 'list.txt'];
  try {
    log('Sahneler + altyazı birleştiriliyor...');
    await runCmd('ffmpeg', [...concatBase, '-vf', 'subtitles=subs.srt', '-an',
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'scenes_sub.mp4'], { cwd: jobDir });
  } catch (e) {
    log(`Altyazı yakma başarısız (${e.message.slice(0, 70)}...), altyazısız deneniyor.`);
    await runCmd('ffmpeg', [...concatBase, '-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'scenes_sub.mp4'], { cwd: jobDir });
  }

  // 4) Pass B: görüntüyü şarkının tamamına döngüle (şarkı tam çalar) + ses
  if (music.path) {
    const d = await probeDuration(music.path); // şarkı süresi -> videoyu tam oraya kes
    log(`Şarkı tam boyunca çalıyor (${d ? d.toFixed(1) + 's' : '?'}), görüntü döngüleniyor...`);
    const args = ['-y', '-stream_loop', '-1', '-i', 'scenes_sub.mp4', '-i', music.path, '-map', '0:v', '-map', '1:a'];
    if (d) args.push('-t', d.toFixed(3)); else args.push('-shortest');
    args.push('-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', 'output.mp4');
    await runCmd('ffmpeg', args, { cwd: jobDir });
  } else {
    const total = n * PER_SCENE;
    log('Müzik yok (sessiz); görüntü tek tur.');
    await runCmd('ffmpeg', ['-y', '-i', 'scenes_sub.mp4', '-f', 'lavfi', '-t', String(total), '-i', 'anullsrc=r=44100:cl=stereo',
      '-map', '0:v', '-map', '1:a', '-shortest', '-c:v', 'copy', '-c:a', 'aac', 'output.mp4'], { cwd: jobDir });
  }

  log('Video hazır: output.mp4');
  return { videoUrl: `/output/${jobId}/output.mp4` };
}

async function probeDuration(file) {
  try {
    const { out } = await runCmd('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
      '-of', 'default=noprint_wrappers=1:nokey=1', file]);
    const d = parseFloat(String(out).trim());
    return Number.isFinite(d) ? d : null;
  } catch { return null; }
}

function ts(sec) {
  const h = String(Math.floor(sec / 3600)).padStart(2, '0');
  const m = String(Math.floor((sec % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(sec % 60)).padStart(2, '0');
  return `${h}:${m}:${s},000`;
}
