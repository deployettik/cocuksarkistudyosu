import { spawn } from 'node:child_process';

export const PER_SCENE = 5; // her sahne kaç saniye (kling klip süresiyle uyumlu)
export const PALETTE = ['0xFDBA74', '0xFCA5A5', '0x93C5FD', '0x86EFAC', '0xC4B5FD', '0xF9A8D4', '0xFCD34D', '0x5EEAD4'];

// Bir komutu çalıştırır; 0 dışı çıkışta reddeder. opts.stdin ile stdin yazar, opts.timeoutMs ile süre sınırı koyar.
export function runCmd(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { shell: opts.shell || false, cwd: opts.cwd });
    let out = '', err = '';
    let timer = null;
    if (opts.timeoutMs) {
      timer = setTimeout(() => { child.kill('SIGKILL'); reject(new Error(`${cmd} zaman aşımı (${opts.timeoutMs}ms)`)); }, opts.timeoutMs);
    }
    child.stdout?.on('data', (d) => { out += d; });
    child.stderr?.on('data', (d) => { err += d; });
    child.on('error', (e) => { if (timer) clearTimeout(timer); reject(e); });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolve({ out, err });
      else reject(new Error(`${cmd} çıkış kodu ${code}: ${err.slice(-400)}`));
    });
    if (opts.stdin != null) { child.stdin.write(opts.stdin); child.stdin.end(); }
  });
}

export function escapeXml(s = '') {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
