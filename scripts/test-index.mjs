import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const html = await fs.readFile("index.html", "utf8");
const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)];
const main = scripts.map(match => match[1]).find(source => source.includes("const probabilityModel=window.BTCProbabilityModel"));
assert.ok(main, "main dashboard script must exist");
new vm.Script(main, { filename: "index.html:inline-script" });

const htmlIds = new Set([...html.matchAll(/\\bid=["']([^"']+)["']/g)].map(match => match[1]));
const referencedIds = [...main.matchAll(/\\$\\(["']([^"']+)["']\\)|getElementById\\(["']([^"']+)["']\\)/g)]
  .map(match => match[1] || match[2]);
const missingIds = [...new Set(referencedIds.filter(id => !htmlIds.has(id)))];
assert.deepEqual(missingIds, [], "every JavaScript DOM reference must have a matching page element");


for (const id of [
  "price", "countdown", "decisionCard", "signal", "signalReason",
  "marketChart", "kalshiDemoCard", "kalshiWorkerUrl", "kalshiAccessToken",
  "kalshiConnect", "kalshiMarket", "kalshiLiveUp", "kalshiLiveDown",
  "autoPaperCard", "paperBotToggle", "paperBalance", "paperPnl", "paperBotJournal",
]) {
  assert.ok(html.includes('id="' + id + '"'), "missing core dashboard element: " + id);
}
assert.ok(!html.includes("V4 CHECKPOINT ACCURACY TRACKER"), "removed V4 tracker must not return");
assert.ok(!html.includes('id="v4Rounds"'), "V4 tracker elements must stay removed");
assert.ok(html.includes('./scripts/model-core.js'), "shared probability model must load before dashboard code");

assert.ok(main.includes("function readSignalState()"), "dashboard must remember the latest BUY suggestion locally");
assert.ok(main.includes('action="HOLD "+state.side'), "dashboard must provide a HOLD signal");
assert.ok(main.includes('action="CASH OUT "+state.side'), "dashboard must provide a CASH OUT signal");
assert.ok(main.includes("heldProbability<0.60"), "dashboard must use a defined weakening threshold for market-based exit signals");
assert.ok(main.includes("dashboard does not know whether you entered"), "dashboard must disclose that it cannot confirm a real position");


assert.ok(main.includes("async function refreshRoundReference()"), "late visitors must recover the current round opening reference");
assert.ok(!main.includes("function refreshAutoTracker()"), "removed V4 accuracy UI updater must not run");
const paperBot = main.slice(main.indexOf("function processPaperBot("), main.indexOf("function renderPaperBot("));
assert.ok(paperBot.includes('action==="BUY UP"?"UP":action==="BUY DOWN"?"DOWN":null'), "paper bot must open positions only on BUY signals");
assert.ok(!paperBot.includes('action==="HOLD UP"'), "HOLD must never open a new paper position");
assert.ok(main.includes('String(exitType||"").includes("SETTLEMENT")?0:'), "official settlement payouts must not be charged a simulated exit fee");
assert.ok(main.includes("No real orders are sent"), "paper trading must remain simulated");

console.log("Dashboard inline JavaScript, core elements, round reference, and paper-entry rules passed.");
