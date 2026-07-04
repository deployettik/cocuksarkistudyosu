// Cocuk Sarki Studyosu — küçük bağımlılıksız HTTP sunucu (SSE ile pipeline ilerlemesi)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runPipeline } from './pipeline.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');
const OUTPUT = path.join(__dirname, 'output');
fs.mkdirSync(OUTPUT, { recursive: true });

const PORT = process.env.PORT || 5050;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mp4': 'video/mp4', '.png': 'image/png', '.json': 'application/json',
};

function serveStatic(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;

  if (pathname === '/api/generate') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', 'Connection': 'keep-alive',
    });
    const emit = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);
    const jobId = 'job_' + Date.now().toString(36);
    const jobDir = path.join(OUTPUT, jobId);
    fs.mkdirSync(jobDir, { recursive: true });
    const params = {
      theme: url.searchParams.get('theme') || 'hayvanlar',
      age: url.searchParams.get('age') || '3',
      lang: url.searchParams.get('lang') || 'tr',
      style: url.searchParams.get('style') || '2d',
      jobId,
    };
    try {
      await runPipeline(params, emit, jobDir);
    } catch (e) {
      emit({ type: 'error', msg: e.message });
    }
    res.end();
    return;
  }

  if (pathname.startsWith('/output/')) {
    const f = path.join(OUTPUT, pathname.slice('/output/'.length));
    if (!f.startsWith(OUTPUT)) { res.writeHead(403); res.end(); return; }
    serveStatic(res, f);
    return;
  }

  const rel = pathname === '/' ? 'index.html' : pathname.slice(1);
  const filePath = path.join(PUBLIC, rel);
  if (!filePath.startsWith(PUBLIC)) { res.writeHead(403); res.end(); return; }
  serveStatic(res, filePath);
});

server.listen(PORT, () =>
  console.log(`🎵 Cocuk Sarki Studyosu -> http://localhost:${PORT}   (MOCK=${process.env.MOCK === '1' ? 'ACIK' : 'kapali'})`)
);
