// A small driver over Chrome's debugging protocol, so the browser checks need no dependency.
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env['CHROME'] ?? (process.platform === 'darwin' ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' : 'google-chrome');
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

export async function startChrome() {
  const profile = mkdtempSync(join(tmpdir(), 'coder-chrome-')), portFile = join(profile, 'DevToolsActivePort');
  const args = ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--window-size=1280,900'];
  if (process.env['CI']) args.push('--no-sandbox'); // CI runners block Chrome's own sandbox
  const chrome = spawn(CHROME, [...args, 'about:blank'], { stdio: 'ignore' });
  let failure: Error | undefined;
  chrome.on('error', e => { failure = e; });
  for (let i = 0; i < 150 && !existsSync(portFile) && !failure; i++) await sleep(100);
  if (failure || !existsSync(portFile)) throw new Error('Chrome did not start; set CHROME to its path', { cause: failure });
  const devtools = 'http://127.0.0.1:' + readFileSync(portFile, 'utf8').split('\n')[0];

  return {
    profile,
    async tab(url: string) {
      const target = await (await fetch(`${devtools}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' })).json();
      const ws = new WebSocket(target.webSocketDebuggerUrl);
      await new Promise(r => ws.addEventListener('open', r, { once: true }));
      let last = 0;
      const waiting = new Map<number, (m: any) => void>();
      ws.addEventListener('message', m => { const d = JSON.parse(m.data as string); waiting.get(d.id)?.(d); waiting.delete(d.id); });
      const run = async (expression: string): Promise<any> => {
        const { result, error } = await new Promise<any>(r => {
          waiting.set(++last, r);
          ws.send(JSON.stringify({ id: last, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: true } }));
        });
        if (error || result.exceptionDetails) throw new Error(expression + ': ' + (error?.message ?? result.exceptionDetails.exception?.description));
        return result.result.value;
      };
      const until = async (expression: string): Promise<void> => {
        for (let i = 0; i < 100; i++) {
          if (await run(expression).catch(() => false)) return; // a page that is still loading throws
          await sleep(50);
        }
        throw new Error('never true: ' + expression + ' at ' + await run('location.pathname + " " + document.body.innerText'));
      };
      const open = async (path: string): Promise<void> => {
        await run(`window.previous = true; location.href = ${JSON.stringify(path)}; 0`);
        await until(`!window.previous && !!document.querySelector('app-typing-editor')`);
      };
      return { run, until, open, close: async () => { ws.close(); await fetch(`${devtools}/json/close/${target.id}`); } };
    },
    async stop() {
      chrome.kill();
      await new Promise(r => (chrome.exitCode !== null || chrome.signalCode ? r(0) : chrome.once('exit', r)));
      try {
        rmSync(profile, { recursive: true, force: true });
      } catch { /* a child process of Chrome may still be writing: leave the folder to the system's temp cleanup */ }
    }
  };
}
