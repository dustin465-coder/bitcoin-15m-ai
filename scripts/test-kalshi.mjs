import assert from "node:assert/strict";
import fs from "node:fs/promises";
import vm from "node:vm";

const worker = await fs.readFile("cloudflare/polybolt-relay.js", "utf8");
const relay = worker;
const wrangler = await fs.readFile("cloudflare/wrangler.toml", "utf8");

assert.ok(worker.includes('const BASE = "https://external-api.demo.kalshi.co/trade-api/v2"'), "Kalshi API must be hard-locked to DEMO");
assert.ok(worker.includes('service: "Bitcoin Signal and Kalshi DEMO relay"'), "health endpoint must identify the combined service");
assert.ok(worker.includes("polyboltCredentialsConfigured: Boolean("), "health endpoint must report PolyBolt credential readiness without exposing secrets");
assert.ok(worker.includes("kalshiDemoCredentialsConfigured: Boolean("), "health endpoint must report Kalshi DEMO credential readiness without exposing secrets");
assert.ok(worker.includes("riskStorageConfigured: Boolean(env.BOT_STATE || env.DB)"), "health endpoint must report persistent risk storage readiness");

assert.ok(worker.includes('url.pathname === "/kalshi/status"'), "account status endpoint must exist");
assert.ok(worker.includes('url.pathname === "/kalshi/markets"'), "DEMO market discovery endpoint must exist");
assert.ok(worker.includes('url.pathname === "/kalshi/market"'), "DEMO market quote endpoint must exist");
assert.ok(worker.includes('url.pathname === "/kalshi/supervised-order"'), "supervised DEMO order endpoint must exist");
assert.ok(worker.includes('input.confirmDemoOrder !== true'), "orders must require explicit confirmation");
assert.ok(worker.includes('time_in_force:"fill_or_kill"'), "supervised orders must be fill-or-kill");
assert.ok(worker.includes('maximumContractsPerOrder:1'), "supervised test must stay limited to one contract");
assert.ok(worker.includes('url.pathname === "/kalshi/order"'), "legacy order endpoint must be present and locked");
assert.ok(worker.includes("temporarily locked"), "legacy order endpoint must remain locked");
assert.ok(worker.includes("env.DB.prepare("), "daily risk storage must use the configured D1 binding when KV is absent");
assert.ok(worker.includes("INSERT OR IGNORE INTO btc_bot_daily_risk"), "daily risk baseline must be initialized once per day");
assert.ok(worker.includes("fillAudit.complete === true"), "incomplete fill audit must block entries");
assert.ok(worker.includes("drawdown >= 5"), "daily drawdown stop must remain enforced");
assert.ok(wrangler.includes('binding = "DB"'), "Cloudflare D1 DB binding must be configured");
assert.ok(relay.includes('url.pathname.startsWith("/kalshi/")'), "main Worker must route Kalshi endpoints");

const mapping = worker.match(/function mapBtcIntentToKalshiV2\([\s\S]*?\n}\n/);
assert.ok(mapping, "direction-to-order mapping must exist");
const map = vm.runInNewContext("(" + mapping[0].replace(/^function mapBtcIntentToKalshiV2/, "function") + ")");
assert.equal(map("entry", "UP").kalshiV2Side, "bid");
assert.equal(map("entry", "DOWN").kalshiV2Side, "ask");
assert.equal(map("exit", "UP").kalshiV2Side, "ask");
assert.equal(map("exit", "DOWN").kalshiV2Side, "bid");

console.log("Kalshi DEMO endpoints, risk guards, D1 fallback, and four direction mappings passed.");
