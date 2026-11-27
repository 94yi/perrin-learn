/** Execute only on an ephemeral Windows runner: this test installs an actual NSIS package. */
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

assert(process.platform === "win32" && process.env.GITHUB_ACTIONS === "true" &&
	process.env.RUNNER_ENVIRONMENT === "github-hosted", "Requires a disposable GitHub-hosted Windows runner");
const root = path.resolve(import.meta.dirname, "..");
const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
const install = path.join(process.env.LOCALAPPDATA, "Programs", pkg.name);
const profile = path.join(process.env.APPDATA, pkg.productName);
assert(!fs.existsSync(install) && !fs.existsSync(profile), "Existing installation/profile: refusing to test");
const setup = path.join(root, "dist", pkg.name + "-" + pkg.version + "-x64-setup.exe");
const installed = spawnSync(setup, ["/S", "/currentuser"], { cwd: process.env.RUNNER_TEMP, timeout: 300000 });
assert.ifError(installed.error); assert.equal(installed.status, 0);
const exe = path.join(install, pkg.productName + ".exe");
const payload = path.join(install, "resources", "server", "standalone");
assert(fs.existsSync(exe));
const env = { ...process.env };
delete env.NODE_PATH; delete env.NODE_OPTIONS; delete env.LH_DEV_URL; delete env.ELECTRON_RUN_AS_NODE;

// Exercise the same Shiki entry Next externalizes, with only installed dependencies.
const aliases = fs.readdirSync(path.join(payload, ".next/node_modules")).filter(n => /^shiki-[a-f0-9]+$/.test(n));
const entries = aliases.length ? aliases.map(n => path.join(payload, ".next/node_modules", n)) : [path.join(payload, "node_modules/shiki")];
for (const dir of entries) {
	const entry = pathToFileURL(path.join(dir, "dist/index.mjs")).href;
	const code = 'const {codeToHtml}=await import(process.argv[1]); const html=await codeToHtml("const answer = 42",{lang:"typescript",theme:"github-dark"}); if (!/<span style="color:/i.test(html) || !html.includes("answer")) throw Error("Expected coloured TypeScript tokens");';
	const probe = spawnSync(exe, ["--input-type=module", "-e", code, entry], { cwd: install, env: { ...env, ELECTRON_RUN_AS_NODE: "1" }, encoding: "utf8", timeout: 60000 });
	assert.ifError(probe.error); assert.equal(probe.status, 0, probe.stderr);
}

// No checkout cwd, development server, existing profile, or repair files.
const app = spawn(exe, ["--remote-debugging-port=0", "--remote-debugging-address=127.0.0.1"], {
	cwd: install, env, stdio: "ignore",
});
let browser, page;
try {
	const portFile = path.join(profile, "DevToolsActivePort");
	const deadline = Date.now() + 60000;
	while (!fs.existsSync(portFile) && Date.now() < deadline && app.exitCode === null) await sleep(200);
	const [port, endpoint] = fs.readFileSync(portFile, "utf8").trim().split(/\r?\n/);
	browser = await puppeteer.connect({ browserWSEndpoint: "ws://127.0.0.1:" + port + endpoint, defaultViewport: null });
	const target = await browser.waitForTarget(t => t.type() === "page" && /^http:\/\/127\.0\.0\.1:\d+/.test(t.url()), { timeout: 60000 });
	page = await target.page();
	await page.bringToFront();
	await page.goto(new URL("/", page.url()).href, { waitUntil: "networkidle2" });
	await page.waitForSelector('[role="textbox"][aria-placeholder="What do you want to learn?"]', { timeout: 60000 });
	assert.equal(await page.title(), pkg.productName);
	const statuses = await page.evaluate(async () => Promise.all(["/", "/settings"].map(async p => (await fetch(p)).status)));
	assert.deepEqual(statuses, [200, 200]);
	if (await page.$('[aria-label="Open sidebar"][aria-hidden="false"]')) {
		await page.locator('[aria-label="Open sidebar"][aria-hidden="false"]').click();
	}
	await page.locator('aside[aria-hidden="false"] [data-testid="settings-entry"]').click();
	await page.waitForSelector('[data-testid="settings-dialog"]', { visible: true });
	console.log("Fresh NSIS install passed: installed home and Settings, HTTP 200, coloured TypeScript tokens.");
} catch (error) {
	if (page) console.error("Fresh window:", await page.title(), (await page.evaluate(() => document.body.innerText)).slice(0, 1200));
	throw error;
} finally {
	if (browser) await browser.close().catch(() => {});
	if (app.exitCode === null) app.kill();
}
