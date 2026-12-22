/**
 * JavaScript baseline scanner for side-by-side throughput telemetry against Rust/WASM.
 * Runs in browser RAM with zero network transmission.
 */

function luhnValid(digits) {
  if (digits.length < 13 || digits.length > 19) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let d = digits.charCodeAt(i) - 48;
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

function shannonEntropy(str) {
  if (!str) return 0;
  const freq = Object.create(null);
  for (let i = 0; i < str.length; i += 1) {
    const ch = str[i];
    freq[ch] = (freq[ch] || 0) + 1;
  }
  let ent = 0;
  const len = str.length;
  for (const k in freq) {
    const p = freq[k] / len;
    ent -= p * Math.log2(p);
  }
  return ent;
}

function fnvToken(value, salt) {
  let h = 2166136261;
  const combined = `${salt}:${value}`;
  for (let i = 0; i < combined.length; i += 1) {
    h ^= combined.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `USR_${(h >>> 0).toString(16).padStart(6, '0').slice(0, 6)}`;
}

async function sha256HexBrowser(text) {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuf = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(hashBuf);
    let out = '';
    for (let i = 0; i < bytes.length; i += 1) {
      out += bytes[i].toString(16).padStart(2, '0');
    }
    return out;
  }
  return '0'.repeat(64);
}

export async function analyzeAndScrubJs(input, salt, maxPreviewChars = 16384) {
  const counts = {
    aws_keys: 0,
    api_tokens: 0,
    jwt_tokens: 0,
    private_keys: 0,
    high_entropy_secrets: 0,
    credit_cards: 0,
    ssns: 0,
    emails_tokenized: 0,
    cidr_open_world: 0,
    unencrypted_storage: 0
  };

  const emailCache = new Map();
  let sanitized = input;

  sanitized = sanitized.replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]{0,4096}?PRIVATE KEY-----/g, () => {
    counts.private_keys += 1;
    return '[REDACTED_PRIVATE_KEY_BLOCK]';
  });

  sanitized = sanitized.replace(/\b(?:AKIA|ASIA|AIDA|AROA)[0-9A-Z]{16}\b/g, () => {
    counts.aws_keys += 1;
    return '[REDACTED_AWS_ACCESS_KEY]';
  });

  sanitized = sanitized.replace(/\b(?:ghp_|gho_|ghs_|github_pat_|xoxb-|xoxp-|sk_live_|pk_live_)[A-Za-z0-9_.\-/+=]{12,}/g, () => {
    counts.api_tokens += 1;
    return '[REDACTED_API_TOKEN]';
  });

  sanitized = sanitized.replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, () => {
    counts.jwt_tokens += 1;
    return '[REDACTED_JWT]';
  });

  sanitized = sanitized.replace(/(?:aws_secret_access_key|secret_key|api_key|apikey|password|passwd|client_secret|x-api-key)\s*["']?\s*[:=]\s*["']?([^\s"',;)}\]]{6,})["']?/gi, (full, val) => {
    if (val.startsWith('[REDACTED')) return full;
    const ent = shannonEntropy(val);
    if (val.length >= 20 && ent >= 4.0) {
      counts.high_entropy_secrets += 1;
      return full.replace(val, '[REDACTED_HIGH_ENTROPY_SECRET]');
    }
    counts.api_tokens += 1;
    return full.replace(val, '[REDACTED_CREDENTIAL]');
  });

  sanitized = sanitized.replace(/0\.0\.0\.0\/0/g, () => {
    counts.cidr_open_world += 1;
    return '[POLICY_FLAGGED_CIDR_0.0.0.0/0]';
  });

  sanitized = sanitized.replace(/public-read|storage_encrypted\s*=\s*false|"encrypted"\s*:\s*false|encrypted\s*=\s*false/g, () => {
    counts.unencrypted_storage += 1;
    return '[POLICY_FLAGGED_INSECURE_STORAGE]';
  });

  sanitized = sanitized.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, m => {
    counts.emails_tokenized += 1;
    let tok = emailCache.get(m);
    if (!tok) {
      tok = fnvToken(m, salt || 'rustbladius-default-salt');
      emailCache.set(m, tok);
    }
    return tok;
  });

  sanitized = sanitized.replace(/\b(\d{3})-(\d{2})-(\d{4})\b/g, (m, a, g, s) => {
    const area = Number(a);
    if (area === 0 || area === 666 || area >= 900 || Number(g) === 0 || Number(s) === 0) return m;
    counts.ssns += 1;
    return '[REDACTED_SSN]';
  });

  sanitized = sanitized.replace(/\b(?:\d[ -]?){13,19}\b/g, m => {
    const digits = m.replace(/[ -]/g, '');
    if (!luhnValid(digits)) return m;
    counts.credit_cards += 1;
    return '[REDACTED_CREDIT_CARD]';
  });

  const [rawSha, sanSha] = await Promise.all([
    sha256HexBrowser(input),
    sha256HexBrowser(sanitized)
  ]);

  const secretCount =
    counts.aws_keys +
    counts.api_tokens +
    counts.jwt_tokens +
    counts.private_keys +
    counts.high_entropy_secrets;
  const piiCount = counts.credit_cards + counts.ssns + counts.emails_tokenized;
  const misconfigCount = counts.cidr_open_world + counts.unencrypted_storage;
  const totalFindings = secretCount + piiCount + misconfigCount;

  const rawBytes = new TextEncoder().encode(input).length;
  const sanitizedBytes = new TextEncoder().encode(sanitized).length;
  const lineCount = input.split('\n').length;
  const kb = Math.max(rawBytes / 1024, 0.1);
  const piiDensity = Math.round((piiCount / kb) * 100) / 100;

  let verdict = 'PASS';
  let reason = 'Clean payload: zero secrets, PII, or compliance misconfigurations detected.';
  if (secretCount > 0 || misconfigCount > 0) {
    verdict = 'FAIL';
    reason = `Raw upload blocked: ${secretCount} secret(s) and ${misconfigCount} misconfiguration(s) intercepted in browser RAM.`;
  } else if (piiCount > 0) {
    verdict = 'WARN';
    reason = `PII sanitized locally: ${piiCount} PII item(s) redacted or tokenized before outbound write-back.`;
  }

  return {
    format_detected: input.includes('resource "') ? 'Terraform / HCL + Logs' : 'Log / Mixed Config',
    raw_bytes: rawBytes,
    sanitized_bytes: sanitizedBytes,
    line_count: lineCount,
    raw_sha256: rawSha,
    sanitized_sha256: sanSha,
    policy_verdict: verdict,
    verdict_reason: reason,
    total_findings: totalFindings,
    secret_count: secretCount,
    pii_count: piiCount,
    misconfig_count: misconfigCount,
    unique_tokenized_identities: emailCache.size,
    pii_density_per_kb: piiDensity,
    counts,
    policy_rules: [
      {
        rule_id: 'POL-SEC-01',
        title: 'Cloud & API Secrets (AWS, GitHub, Slack, Stripe, Bearer)',
        severity: 'CRITICAL',
        status: counts.aws_keys + counts.api_tokens > 0 ? 'FAIL' : 'PASS',
        count: counts.aws_keys + counts.api_tokens,
        detector: 'JS RegExp Baseline',
        detail: 'Baseline regex pass for throughput comparison'
      },
      {
        rule_id: 'POL-SEC-02',
        title: 'JSON Web Tokens & Private Key Material',
        severity: 'CRITICAL',
        status: counts.jwt_tokens + counts.private_keys > 0 ? 'FAIL' : 'PASS',
        count: counts.jwt_tokens + counts.private_keys,
        detector: 'JS RegExp Baseline',
        detail: 'Baseline pattern pass for JWTs and PEM blocks'
      },
      {
        rule_id: 'POL-SEC-03',
        title: 'Unknown High-Entropy Secrets',
        severity: 'HIGH',
        status: counts.high_entropy_secrets > 0 ? 'FAIL' : 'PASS',
        count: counts.high_entropy_secrets,
        detector: 'JS Shannon Entropy',
        detail: 'Flags mixed-class secret values with Shannon entropy >= 4.0 bits/char'
      },
      {
        rule_id: 'POL-PII-01',
        title: 'Payment Cards & Government IDs (Luhn + SSA)',
        severity: 'HIGH',
        status: counts.credit_cards + counts.ssns > 0 ? 'WARN' : 'PASS',
        count: counts.credit_cards + counts.ssns,
        detector: 'JS Luhn + SSA',
        detail: 'Checksum validation eliminates timestamp and order-ID false positives'
      },
      {
        rule_id: 'POL-PII-02',
        title: 'Deterministic Email Blind Tokenization',
        severity: 'MEDIUM',
        status: counts.emails_tokenized > 0 ? 'WARN' : 'PASS',
        count: counts.emails_tokenized,
        detector: 'JS FNV Baseline',
        detail: `${emailCache.size} unique identities mapped to deterministic tokens`
      },
      {
        rule_id: 'POL-CFG-01',
        title: 'Infrastructure Exposure (0.0.0.0/0 & Unencrypted Buckets)',
        severity: 'CRITICAL',
        status: misconfigCount > 0 ? 'FAIL' : 'PASS',
        count: misconfigCount,
        detector: 'JS Policy Baseline',
        detail: 'Detects open-world CIDR ingress and unencrypted or public-read storage'
      }
    ],
    diff_hunks: [],
    raw_preview: input.slice(0, maxPreviewChars),
    sanitized_preview: sanitized.slice(0, maxPreviewChars)
  };
}
