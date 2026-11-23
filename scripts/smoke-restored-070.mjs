/** Restored chrome and 0.7.0 controls on disposable data; no inference. */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const root = path.resolve(import.meta.dirname, '..');
const home = await fs.mkdtemp(path.join(os.tmpdir(), 'lh-restored-070-'));
const origin = 'http://127.0.0.1:3184';
const env = { ...process.env, HOSTNAME: '127.0.0.1', PORT: '3184', NODE_ENV: 'production', LH_DATA_DIR: path.join(home, 'data'), LH_AUTH_FILE: path.join(home, 'auth.json'), LH_IGNORE_ENV_KEYS: '1', LH_UI_ORIGIN: origin };
const server = spawn(process.execPath, ['.next/standalone/server.js'], { cwd: root, windowsHide: true, env, stdio: ['ignore', 'pipe', 'pipe'] });
let logs = '', browser;
server.stdout.on('data', d => logs = (logs + d).slice(-12000));
server.stderr.on('data', d => logs = (logs + d).slice(-12000));
const json = async (url, body, method = 'POST') => {
  const res = await fetch(origin + url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json(); assert(res.ok, JSON.stringify(data)); return data;
};
try {
  let ready = false;
  for (let i = 0; i < 150; i++) {
    try { if ((await fetch(origin)).ok) { ready = true; break; } } catch {}
    if (server.exitCode !== null) throw Error(logs);
    await new Promise(r => setTimeout(r, 200));
  }
  assert(ready, logs);
  const chrome = spawn(process.execPath, ['scripts/smoke-perrin-layout.mjs'], { cwd: root, env, windowsHide: true, stdio: 'inherit' });
  const [code] = await once(chrome, 'exit'); assert.equal(code, 0);
  const chat = await json('/api/chats', { title: 'Restored layout compatibility' });
  await json('/api/graph/sources', { action: 'create-folder', name: '0.7 folders', parentId: null });
  await json('/api/settings/appearance', { transcriptMaxWidth: 50, adaptiveQuestions: true, compactSessionList: true }, 'PUT');
  browser = await puppeteer.launch({ executablePath: process.env.LH_TEST_CHROME, headless: true, args: ['--disable-background-networking', '--no-first-run'] });
  const page = await browser.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1440, height: 1000 });
  await page.goto(`${origin}/chat/${chat.id}`, { waitUntil: 'networkidle2' });
  await page.waitForSelector('[data-testid="session-column"]');
  assert((await page.$eval('[data-testid="session-column"]', e => e.classList.contains('lh-transcript-column'))));
  assert.equal(await page.$eval('html', e => e.style.getPropertyValue('--lh-transcript-max')), '50rem');
  const compactHeight = await page.$eval('[data-session-id]', e => e.getBoundingClientRect().height);
  assert(compactHeight < 56, `compact row: ${compactHeight}`);
  assert((await page.$eval('body', e => e.innerText)).includes('0.7 folders'));
  assert(await page.$('[data-testid="materials-entry"]'));
  await page.click('[data-testid="settings-entry"]');
  await page.waitForSelector('[data-testid="settings-nav-appearance"]');
  await page.click('[data-testid="settings-nav-appearance"]');
  await page.waitForSelector('[data-testid="input-transcript-width"]');
  assert.equal(await page.$eval('[data-testid="input-transcript-width"]', e => e.value), '50');
  assert((await page.$eval('body', e => e.innerText)).includes('Adapt question layout'));
  await page.click('[data-testid="settings-nav-agent"]');
  await page.waitForSelector('[data-testid="section-agent"]');
  await page.waitForSelector('[aria-label="Refresh model catalog"]');
  if (process.env.LH_UI_SCREENSHOTS) await page.screenshot({ path: path.join(process.env.LH_UI_SCREENSHOTS, 'restored-agent-070.png') });
  assert.deepEqual(errors, []);
  console.log('0.7 compatibility passed: original width setting, compact rows, folders, material entry, adaptive-layout setting and model refresh UI. Disposable data only.');
} catch (e) { console.error(logs); throw e; }
finally {
  await browser?.close(); server.kill(); if (server.exitCode === null) await once(server, 'exit');
  await fs.rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
