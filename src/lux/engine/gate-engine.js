import {ensureWasmReady, WASM_BYTE_SIZE} from '../wasm/gate-wasm-inline.js';
import {analyzeAndScrubJs} from './js-gate.js';

export {WASM_BYTE_SIZE};

let wasmApi = null;

export async function initGateEngine() {
  if (!wasmApi) {
    wasmApi = await ensureWasmReady();
  }
  return wasmApi;
}

function randomHex(byteCount) {
  const arr = new Uint8Array(byteCount);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < arr.length; i += 1) {
      arr[i] = (i * 37 + 19) & 0xff;
    }
  }
  let out = '';
  for (let i = 0; i < arr.length; i += 1) {
    out += arr[i].toString(16).padStart(2, '0');
  }
  return out;
}

export async function generateDirtySample(targetBytes, seed = 42) {
  const api = await initGateEngine();
  return api.generateDirtySample(targetBytes, seed);
}

export async function runIntakeScan({
  content,
  salt,
  dynamicRules = [],
  mode = 'wasm',
  maxPreviewChars = 16384
}) {
  const start = performance.now();
  let report;
  if (mode === 'js') {
    report = await analyzeAndScrubJs(content, salt, maxPreviewChars);
  } else {
    const api = await initGateEngine();
    report = api.analyzeAndScrub(
      content,
      salt || 'rustbladius-default-salt',
      JSON.stringify(dynamicRules || []),
      maxPreviewChars
    );
  }
  const elapsedMs = Math.max(0.1, performance.now() - start);
  const mb = report.raw_bytes / (1024 * 1024);
  const throughputMbSec = Math.round((mb / (elapsedMs / 1000)) * 10) / 10;

  return {
    report,
    elapsedMs: Math.round(elapsedMs * 10) / 10,
    throughputMbSec,
    engineUsed: mode === 'js' ? 'JavaScript' : 'Rust/WASM'
  };
}

export async function sealE2eeOriginal({plaintext, passphrase}) {
  const api = await initGateEngine();
  const saltHex = randomHex(16);
  const nonceHex = randomHex(12);
  const start = performance.now();
  const result = api.sealE2eeVault(plaintext, passphrase, saltHex, nonceHex);
  const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
  if (result.error) {
    throw new Error(result.error);
  }
  return {envelope: result, elapsedMs};
}

export async function unsealE2eeOriginal({envelopeJson, passphrase}) {
  const api = await initGateEngine();
  const start = performance.now();
  const result = api.unsealE2eeVault(envelopeJson, passphrase);
  const elapsedMs = Math.round((performance.now() - start) * 10) / 10;
  return {...result, elapsedMs};
}
