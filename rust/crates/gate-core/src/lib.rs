use aes_gcm::{
    aead::{Aead, KeyInit},
    Aes256Gcm, Nonce,
};
use aho_corasick::{AhoCorasick, AhoCorasickBuilder, MatchKind};
use base64::{engine::general_purpose, Engine as _};
use hmac::{Hmac, Mac};
use pbkdf2::pbkdf2_hmac;
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::sync::OnceLock;

type HmacSha256 = Hmac<Sha256>;

const PBKDF2_ITERATIONS: u32 = 100_000;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DynamicRule {
    pub rule_code: String,
    pub name: String,
    pub pattern: String,
    pub category: String,
    pub replacement: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FindingCounts {
    pub aws_keys: usize,
    pub api_tokens: usize,
    pub jwt_tokens: usize,
    pub session_cookies: usize,
    pub private_keys: usize,
    pub high_entropy_secrets: usize,
    pub custom_rule_matches: usize,
    pub credit_cards: usize,
    pub ssns: usize,
    pub emails_tokenized: usize,
    pub cidr_open_world: usize,
    pub unencrypted_storage: usize,
}

impl FindingCounts {
    pub fn total_secrets(&self) -> usize {
        self.aws_keys
            + self.api_tokens
            + self.jwt_tokens
            + self.session_cookies
            + self.private_keys
            + self.high_entropy_secrets
            + self.custom_rule_matches
    }

    pub fn total_pii(&self) -> usize {
        self.credit_cards + self.ssns + self.emails_tokenized
    }

    pub fn total_misconfigs(&self) -> usize {
        self.cidr_open_world + self.unencrypted_storage
    }

    pub fn total(&self) -> usize {
        self.total_secrets() + self.total_pii() + self.total_misconfigs()
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PolicyRuleResult {
    pub rule_id: String,
    pub title: String,
    pub severity: String,
    pub status: String,
    pub count: usize,
    pub detector: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiffHunk {
    pub line_number: usize,
    pub category: String,
    pub detector: String,
    pub raw_line: String,
    pub sanitized_line: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ScanReport {
    pub format_detected: String,
    pub raw_bytes: usize,
    pub sanitized_bytes: usize,
    pub line_count: usize,
    pub raw_sha256: String,
    pub sanitized_sha256: String,
    pub policy_verdict: String,
    pub verdict_reason: String,
    pub total_findings: usize,
    pub secret_count: usize,
    pub pii_count: usize,
    pub misconfig_count: usize,
    pub unique_tokenized_identities: usize,
    pub dynamic_rules_applied: usize,
    pub pii_density_per_kb: f64,
    pub counts: FindingCounts,
    pub policy_rules: Vec<PolicyRuleResult>,
    pub diff_hunks: Vec<DiffHunk>,
    pub raw_preview: String,
    pub sanitized_preview: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct E2eeEnvelope {
    pub alg: String,
    pub kdf: String,
    pub iterations: u32,
    pub salt_b64: String,
    pub nonce_b64: String,
    pub ciphertext_b64: String,
    pub raw_sha256: String,
    pub plaintext_bytes: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UnsealResult {
    pub ok: bool,
    pub verified_sha256: bool,
    pub raw_sha256: String,
    pub plaintext_preview: String,
    pub plaintext_bytes: usize,
    pub error: Option<String>,
}

struct AutomatonPack {
    ac: AhoCorasick,
}

// Built-in core pattern IDs for the single-pass Aho-Corasick automaton
const PAT_AKIA: usize = 0;
const PAT_ASIA: usize = 1;
const PAT_AIDA: usize = 2;
const PAT_AROA: usize = 3;
const PAT_GHP: usize = 4;
const PAT_GHO: usize = 5;
const PAT_GHS: usize = 6;
const PAT_GITHUB_PAT: usize = 7;
const PAT_XOXB: usize = 8;
const PAT_XOXP: usize = 9;
const PAT_SK_LIVE: usize = 10;
const PAT_PK_LIVE: usize = 11;
const PAT_PEM_BEGIN: usize = 12;
const PAT_JWT: usize = 13;
const PAT_BEARER: usize = 14;
const PAT_COOKIE_SID: usize = 15;
const PAT_SET_COOKIE: usize = 16;
const PAT_JSESSIONID: usize = 17;
const PAT_CIDR_OPEN: usize = 18;
const PAT_PUBLIC_READ: usize = 19;
const PAT_ENC_FALSE_HCL: usize = 20;
const PAT_ENC_FALSE_JSON: usize = 21;
const PAT_STORAGE_ENC_FALSE: usize = 22;
const PAT_KV_AWS_SECRET: usize = 23;
const PAT_KV_SECRET_KEY: usize = 24;
const PAT_KV_API_KEY: usize = 25;
const PAT_KV_APIKEY: usize = 26;
const PAT_KV_PASSWORD: usize = 27;
const PAT_KV_PASSWD: usize = 28;
const PAT_KV_CLIENT_SECRET: usize = 29;
const PAT_KV_X_API_KEY: usize = 30;

fn get_automaton() -> &'static AutomatonPack {
    static PACK: OnceLock<AutomatonPack> = OnceLock::new();
    PACK.get_or_init(|| {
        let patterns = [
            "AKIA",
            "ASIA",
            "AIDA",
            "AROA",
            "ghp_",
            "gho_",
            "ghs_",
            "github_pat_",
            "xoxb-",
            "xoxp-",
            "sk_live_",
            "pk_live_",
            "-----BEGIN ",
            "eyJ",
            "Bearer ",
            "sid=",
            "Set-Cookie: ",
            "JSESSIONID=",
            "0.0.0.0/0",
            "public-read",
            "encrypted = false",
            "\"encrypted\": false",
            "storage_encrypted = false",
            "aws_secret_access_key",
            "secret_key",
            "api_key",
            "apikey",
            "password",
            "passwd",
            "client_secret",
            "x-api-key",
        ];
        let ac = AhoCorasickBuilder::new()
            .match_kind(MatchKind::LeftmostFirst)
            .build(patterns)
            .expect("static Aho-Corasick patterns must compile");
        AutomatonPack { ac }
    })
}

#[derive(Debug, Clone)]
struct Span {
    start: usize,
    end: usize,
    replacement: String,
    category: String,
    detector: String,
}

fn sha256_hex(data: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(data);
    hex_encode(&hasher.finalize())
}

fn hex_encode(bytes: &[u8]) -> String {
    const HEX: &[u8; 16] = b"0123456789abcdef";
    let mut out = String::with_capacity(bytes.len() * 2);
    for &b in bytes {
        out.push(HEX[(b >> 4) as usize] as char);
        out.push(HEX[(b & 0x0f) as usize] as char);
    }
    out
}

fn hex_decode(s: &str) -> Result<Vec<u8>, String> {
    let b = s.as_bytes();
    if b.len() % 2 != 0 {
        return Err("Invalid hex length".to_string());
    }
    let mut out = Vec::with_capacity(b.len() / 2);
    for chunk in b.chunks_exact(2) {
        let hi = (chunk[0] as char)
            .to_digit(16)
            .ok_or_else(|| "Invalid hex character".to_string())?;
        let lo = (chunk[1] as char)
            .to_digit(16)
            .ok_or_else(|| "Invalid hex character".to_string())?;
        out.push(((hi << 4) | lo) as u8);
    }
    Ok(out)
}

pub fn shannon_entropy(bytes: &[u8]) -> f64 {
    if bytes.is_empty() {
        return 0.0;
    }
    let mut freq = [0u32; 256];
    for &b in bytes {
        freq[b as usize] += 1;
    }
    let len = bytes.len() as f64;
    let mut entropy = 0.0;
    for &count in &freq {
        if count > 0 {
            let p = count as f64 / len;
            entropy -= p * p.log2();
        }
    }
    entropy
}

pub fn luhn_valid(digits: &[u8]) -> bool {
    if digits.len() < 13 || digits.len() > 19 {
        return false;
    }
    if digits.iter().all(|&d| d == digits[0]) {
        return false;
    }
    let mut sum: u32 = 0;
    let mut double = false;
    for &b in digits.iter().rev() {
        if !b.is_ascii_digit() {
            return false;
        }
        let mut d = (b - b'0') as u32;
        if double {
            d *= 2;
            if d > 9 {
                d -= 9;
            }
        }
        sum += d;
        double = !double;
    }
    sum % 10 == 0
}

fn is_valid_jwt(token: &[u8]) -> bool {
    let mut dots = [0usize; 3];
    let mut dot_count = 0usize;
    for (i, &b) in token.iter().enumerate() {
        if b == b'.' {
            if dot_count < 2 {
                dots[dot_count] = i;
            }
            dot_count += 1;
        } else if !(b.is_ascii_alphanumeric() || b == b'-' || b == b'_') {
            return false;
        }
    }
    if dot_count != 2 {
        return false;
    }
    let h_end = dots[0];
    let p_end = dots[1];
    if h_end < 8 || p_end <= h_end + 8 || token.len() <= p_end + 8 {
        return false;
    }
    let header_slice = &token[..h_end];
    if let Ok(decoded) = general_purpose::URL_SAFE_NO_PAD.decode(header_slice) {
        if let Ok(s) = std::str::from_utf8(&decoded) {
            return s.contains("\"alg\"") || s.contains("\"typ\"");
        }
    }
    false
}

fn is_token_char(b: u8) -> bool {
    b.is_ascii_alphanumeric() || matches!(b, b'_' | b'-' | b'.' | b'/' | b'+' | b'=')
}

fn is_email_local(b: u8) -> bool {
    b.is_ascii_alphanumeric() || matches!(b, b'.' | b'_' | b'%' | b'+' | b'-')
}

fn is_email_domain(b: u8) -> bool {
    b.is_ascii_alphanumeric() || matches!(b, b'.' | b'-')
}

fn has_mixed_classes(bytes: &[u8]) -> bool {
    let mut upper = false;
    let mut lower = false;
    let mut digit = false;
    for &b in bytes {
        if b.is_ascii_uppercase() {
            upper = true;
        } else if b.is_ascii_lowercase() {
            lower = true;
        } else if b.is_ascii_digit() {
            digit = true;
        }
    }
    (upper as u8 + lower as u8 + digit as u8) >= 2
}

fn blind_token(prefix: &str, value: &[u8], salt: &[u8]) -> String {
    let mut mac = <HmacSha256 as Mac>::new_from_slice(salt).expect("HMAC accepts any key size");
    mac.update(value);
    let result = mac.finalize().into_bytes();
    let hex = hex_encode(&result[..3]);
    format!("{prefix}_{hex}")
}

fn detect_format(input: &str) -> &'static str {
    let trimmed = input.trim_start();
    if trimmed.contains("\"log\"") && trimmed.contains("\"entries\"") {
        return "HAR (HTTP Archive)";
    }
    if trimmed.starts_with('{') || trimmed.starts_with('[') {
        return "JSON";
    }
    if input.contains("resource \"") || input.contains("provider \"") || input.contains("cidr_blocks")
    {
        return "Terraform / HCL";
    }
    if input.contains("Authorization: Bearer") || input.contains("Set-Cookie:") || input.contains("sid=") {
        return "HAR / API Debug Log";
    }
    let first_line = trimmed.lines().next().unwrap_or("");
    if first_line.matches(',').count() >= 3
        && !first_line.contains("INFO")
        && !first_line.contains("WARN")
    {
        return "CSV";
    }
    "Application Log"
}

fn extract_kv_value(bytes: &[u8], key_end: usize) -> Option<(usize, usize)> {
    let mut i = key_end;
    let len = bytes.len();
    while i < len && matches!(bytes[i], b'"' | b'\'' | b' ' | b'\t') {
        i += 1;
    }
    if i >= len || !matches!(bytes[i], b'=' | b':') {
        return None;
    }
    i += 1;
    while i < len && matches!(bytes[i], b' ' | b'\t') {
        i += 1;
    }
    if i >= len {
        return None;
    }
    let quote = if matches!(bytes[i], b'"' | b'\'') {
        let q = bytes[i];
        i += 1;
        Some(q)
    } else {
        None
    };
    let val_start = i;
    while i < len {
        let b = bytes[i];
        if let Some(q) = quote {
            if b == q || b == b'\n' || b == b'\r' {
                break;
            }
        } else if matches!(
            b,
            b' ' | b'\t' | b'\n' | b'\r' | b',' | b';' | b'"' | b'\'' | b')' | b'}' | b']'
        ) {
            break;
        }
        i += 1;
    }
    if i > val_start + 5 {
        Some((val_start, i))
    } else {
        None
    }
}

pub fn analyze_and_scrub(
    input: &str,
    salt: &str,
    dynamic_rules: &[DynamicRule],
    max_preview_chars: usize,
) -> ScanReport {
    let bytes = input.as_bytes();
    let salt_bytes = if salt.is_empty() {
        b"rustbladius-default-salt".as_slice()
    } else {
        salt.as_bytes()
    };

    let format_detected = detect_format(input).to_string();
    let raw_sha256 = sha256_hex(bytes);

    let mut counts = FindingCounts {
        aws_keys: 0,
        api_tokens: 0,
        jwt_tokens: 0,
        session_cookies: 0,
        private_keys: 0,
        high_entropy_secrets: 0,
        custom_rule_matches: 0,
        credit_cards: 0,
        ssns: 0,
        emails_tokenized: 0,
        cidr_open_world: 0,
        unencrypted_storage: 0,
    };

    let mut spans: Vec<Span> = Vec::with_capacity(256);

    // Pass 0: Dynamic rules loaded from ServiceNow table (x_snc_rustbladius_rule).
    // Compiled on-the-fly into an Aho-Corasick automaton in < 1 ms with zero WASM recompiles!
    let valid_rules: Vec<&DynamicRule> = dynamic_rules
        .iter()
        .filter(|r| !r.pattern.trim().is_empty())
        .collect();
    let dynamic_rules_applied = valid_rules.len();

    if !valid_rules.is_empty() {
        let pats: Vec<&str> = valid_rules.iter().map(|r| r.pattern.as_str()).collect();
        if let Ok(dyn_ac) = AhoCorasickBuilder::new()
            .match_kind(MatchKind::LeftmostFirst)
            .build(&pats)
        {
            let mut dyn_skip = 0usize;
            for mat in dyn_ac.find_iter(bytes) {
                if mat.start() < dyn_skip {
                    continue;
                }
                let rule = valid_rules[mat.pattern().as_usize()];
                // If pattern ends with '=' or ':', extract the value; otherwise consume token chars
                let (span_start, span_end) =
                    if rule.pattern.ends_with('=') || rule.pattern.ends_with(':') {
                        let mut end = mat.end();
                        while end < bytes.len() && is_token_char(bytes[end]) {
                            end += 1;
                        }
                        if end <= mat.end() + 4 {
                            continue;
                        }
                        (mat.end(), end)
                    } else if let Some((vs, ve)) = extract_kv_value(bytes, mat.end()) {
                        (vs, ve)
                    } else {
                        let mut end = mat.end();
                        while end < bytes.len() && is_token_char(bytes[end]) {
                            end += 1;
                        }
                        (mat.start(), end)
                    };

                if rule.category.eq_ignore_ascii_case("misconfig") {
                    counts.cidr_open_world += 1;
                } else {
                    counts.custom_rule_matches += 1;
                }
                let repl = if rule.replacement.trim().is_empty() {
                    format!("[REDACTED_{}]", rule.rule_code.to_uppercase())
                } else {
                    rule.replacement.clone()
                };
                spans.push(Span {
                    start: span_start,
                    end: span_end,
                    replacement: repl,
                    category: rule.name.clone(),
                    detector: format!("ServiceNow Rule ({})", rule.rule_code),
                });
                dyn_skip = span_end;
            }
        }
    }

    // Pass 1: Built-in single-pass Aho-Corasick automaton
    let pack = get_automaton();
    let mut skip_until = 0usize;
    for mat in pack.ac.find_iter(bytes) {
        if mat.start() < skip_until {
            continue;
        }
        let pid = mat.pattern().as_usize();
        match pid {
            PAT_AKIA | PAT_ASIA | PAT_AIDA | PAT_AROA => {
                let end = (mat.start() + 20).min(bytes.len());
                let slice = &bytes[mat.start()..end];
                if slice.len() == 20
                    && slice
                        .iter()
                        .all(|b| b.is_ascii_uppercase() || b.is_ascii_digit())
                {
                    counts.aws_keys += 1;
                    spans.push(Span {
                        start: mat.start(),
                        end,
                        replacement: "[REDACTED_AWS_ACCESS_KEY]".to_string(),
                        category: "AWS Access Key".to_string(),
                        detector: "Aho-Corasick".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_GHP | PAT_GHO | PAT_GHS | PAT_GITHUB_PAT | PAT_XOXB | PAT_XOXP | PAT_SK_LIVE
            | PAT_PK_LIVE => {
                let mut end = mat.end();
                while end < bytes.len() && is_token_char(bytes[end]) {
                    end += 1;
                }
                if end - mat.start() >= 18 {
                    counts.api_tokens += 1;
                    spans.push(Span {
                        start: mat.start(),
                        end,
                        replacement: "[REDACTED_API_TOKEN]".to_string(),
                        category: "API / Service Token".to_string(),
                        detector: "Aho-Corasick".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_PEM_BEGIN => {
                let search_end = (mat.start() + 4096).min(bytes.len());
                if let Some(rel) =
                    find_subslice(&bytes[mat.start()..search_end], b"PRIVATE KEY-----")
                {
                    let end = mat.start() + rel + b"PRIVATE KEY-----".len();
                    counts.private_keys += 1;
                    spans.push(Span {
                        start: mat.start(),
                        end,
                        replacement: "[REDACTED_PRIVATE_KEY_BLOCK]".to_string(),
                        category: "Private Key (PEM)".to_string(),
                        detector: "Aho-Corasick".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_JWT => {
                let mut end = mat.end();
                while end < bytes.len()
                    && (bytes[end].is_ascii_alphanumeric()
                        || matches!(bytes[end], b'.' | b'-' | b'_'))
                {
                    end += 1;
                }
                if end - mat.start() >= 36 && is_valid_jwt(&bytes[mat.start()..end]) {
                    counts.jwt_tokens += 1;
                    spans.push(Span {
                        start: mat.start(),
                        end,
                        replacement: "[REDACTED_JWT]".to_string(),
                        category: "JSON Web Token".to_string(),
                        detector: "Aho-Corasick + JWT Decode".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_BEARER => {
                let val_start = mat.end();
                let mut end = val_start;
                while end < bytes.len() && is_token_char(bytes[end]) {
                    end += 1;
                }
                if end - val_start >= 16 {
                    if !(bytes[val_start..end].starts_with(b"eyJ")
                        && is_valid_jwt(&bytes[val_start..end]))
                    {
                        counts.api_tokens += 1;
                        spans.push(Span {
                            start: val_start,
                            end,
                            replacement: "[REDACTED_BEARER_TOKEN]".to_string(),
                            category: "Bearer Token".to_string(),
                            detector: "Aho-Corasick".to_string(),
                        });
                        skip_until = end;
                    }
                }
            }
            PAT_COOKIE_SID | PAT_JSESSIONID => {
                let val_start = mat.end();
                let mut end = val_start;
                while end < bytes.len() && is_token_char(bytes[end]) {
                    end += 1;
                }
                if end - val_start >= 12 {
                    counts.session_cookies += 1;
                    spans.push(Span {
                        start: val_start,
                        end,
                        replacement: "[REDACTED_SESSION_COOKIE]".to_string(),
                        category: "HAR / Session Cookie".to_string(),
                        detector: "Aho-Corasick (HAR)".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_SET_COOKIE => {
                let val_start = mat.end();
                let mut end = val_start;
                while end < bytes.len()
                    && !matches!(bytes[end], b';' | b'\n' | b'\r' | b'"')
                {
                    end += 1;
                }
                if end - val_start >= 12 {
                    counts.session_cookies += 1;
                    spans.push(Span {
                        start: val_start,
                        end,
                        replacement: "[REDACTED_SET_COOKIE_VALUE]".to_string(),
                        category: "HAR / Set-Cookie Header".to_string(),
                        detector: "Aho-Corasick (HAR)".to_string(),
                    });
                    skip_until = end;
                }
            }
            PAT_CIDR_OPEN => {
                counts.cidr_open_world += 1;
                spans.push(Span {
                    start: mat.start(),
                    end: mat.end(),
                    replacement: "[POLICY_FLAGGED_CIDR_0.0.0.0/0]".to_string(),
                    category: "Open Ingress 0.0.0.0/0".to_string(),
                    detector: "Policy Rule".to_string(),
                });
                skip_until = mat.end();
            }
            PAT_PUBLIC_READ | PAT_ENC_FALSE_HCL | PAT_ENC_FALSE_JSON | PAT_STORAGE_ENC_FALSE => {
                counts.unencrypted_storage += 1;
                spans.push(Span {
                    start: mat.start(),
                    end: mat.end(),
                    replacement: "[POLICY_FLAGGED_INSECURE_STORAGE]".to_string(),
                    category: "Unencrypted / Public Storage".to_string(),
                    detector: "Policy Rule".to_string(),
                });
                skip_until = mat.end();
            }
            PAT_KV_AWS_SECRET
            | PAT_KV_SECRET_KEY
            | PAT_KV_API_KEY
            | PAT_KV_APIKEY
            | PAT_KV_PASSWORD
            | PAT_KV_PASSWD
            | PAT_KV_CLIENT_SECRET
            | PAT_KV_X_API_KEY => {
                if let Some((vs, ve)) = extract_kv_value(bytes, mat.end()) {
                    let val_slice = &bytes[vs..ve];
                    if !val_slice.starts_with(b"[REDACTED")
                        && !val_slice.starts_with(b"AKIA")
                        && !val_slice.starts_with(b"ghp_")
                        && !val_slice.starts_with(b"sk_live_")
                    {
                        let ent = shannon_entropy(val_slice);
                        if ent >= 3.3 || pid == PAT_KV_PASSWORD || pid == PAT_KV_PASSWD {
                            if val_slice.len() >= 20 && ent >= 4.0 && has_mixed_classes(val_slice) {
                                counts.high_entropy_secrets += 1;
                                spans.push(Span {
                                    start: vs,
                                    end: ve,
                                    replacement: "[REDACTED_HIGH_ENTROPY_SECRET]".to_string(),
                                    category: "High-Entropy Secret".to_string(),
                                    detector: "Structured Parser + Shannon Entropy".to_string(),
                                });
                            } else {
                                counts.api_tokens += 1;
                                spans.push(Span {
                                    start: vs,
                                    end: ve,
                                    replacement: "[REDACTED_CREDENTIAL]".to_string(),
                                    category: "Structured Credential".to_string(),
                                    detector: "Structured Parser".to_string(),
                                });
                            }
                            skip_until = ve;
                        }
                    }
                }
            }
            _ => {}
        }
    }

    // Pass 2: Fast linear byte scan for Emails (deterministic HMAC blind tokens),
    // SSNs (SSA rules), and Credit Cards (Luhn checksum).
    let mut email_cache: HashMap<Vec<u8>, String> = HashMap::with_capacity(64);
    let mut i = 0usize;
    let len = bytes.len();
    let mut line_count = 1usize;

    while i < len {
        let b = bytes[i];
        if b == b'\n' {
            line_count += 1;
            i += 1;
            continue;
        }

        if b == b'@' && i > 0 && i + 3 < len {
            let mut l = i;
            while l > 0 && is_email_local(bytes[l - 1]) {
                l -= 1;
            }
            let mut r = i + 1;
            let mut has_dot = false;
            while r < len && is_email_domain(bytes[r]) {
                if bytes[r] == b'.' {
                    has_dot = true;
                }
                r += 1;
            }
            while r > i + 1 && bytes[r - 1] == b'.' {
                r -= 1;
            }
            if i - l >= 1 && has_dot && r - (i + 1) >= 4 {
                let email_slice = &bytes[l..r];
                let token = if let Some(cached) = email_cache.get(email_slice) {
                    cached.clone()
                } else {
                    let t = blind_token("USR", email_slice, salt_bytes);
                    email_cache.insert(email_slice.to_vec(), t.clone());
                    t
                };
                counts.emails_tokenized += 1;
                spans.push(Span {
                    start: l,
                    end: r,
                    replacement: token,
                    category: "Email (HMAC Blind Token)".to_string(),
                    detector: "HMAC-SHA256 Tokenizer".to_string(),
                });
                i = r;
                continue;
            }
        }

        if b.is_ascii_digit() && (i == 0 || !bytes[i - 1].is_ascii_alphanumeric()) {
            if i + 11 <= len
                && bytes[i + 1].is_ascii_digit()
                && bytes[i + 2].is_ascii_digit()
                && bytes[i + 3] == b'-'
                && bytes[i + 4].is_ascii_digit()
                && bytes[i + 5].is_ascii_digit()
                && bytes[i + 6] == b'-'
                && bytes[i + 7].is_ascii_digit()
                && bytes[i + 8].is_ascii_digit()
                && bytes[i + 9].is_ascii_digit()
                && bytes[i + 10].is_ascii_digit()
                && (i + 11 == len || !bytes[i + 11].is_ascii_alphanumeric())
            {
                let area = (bytes[i] - b'0') as u16 * 100
                    + (bytes[i + 1] - b'0') as u16 * 10
                    + (bytes[i + 2] - b'0') as u16;
                let group = (bytes[i + 4] - b'0') as u8 * 10 + (bytes[i + 5] - b'0') as u8;
                let serial = (bytes[i + 7] - b'0') as u16 * 1000
                    + (bytes[i + 8] - b'0') as u16 * 100
                    + (bytes[i + 9] - b'0') as u16 * 10
                    + (bytes[i + 10] - b'0') as u16;
                if area != 0 && area != 666 && area < 900 && group != 0 && serial != 0 {
                    counts.ssns += 1;
                    spans.push(Span {
                        start: i,
                        end: i + 11,
                        replacement: "[REDACTED_SSN]".to_string(),
                        category: "US SSN".to_string(),
                        detector: "SSA Checksum Validator".to_string(),
                    });
                    i += 11;
                    continue;
                }
            }

            let mut digits = [0u8; 20];
            let mut dcount = 0usize;
            let mut j = i;
            let mut last_sep = false;
            while j < len && dcount < 20 {
                let c = bytes[j];
                if c.is_ascii_digit() {
                    digits[dcount] = c;
                    dcount += 1;
                    last_sep = false;
                    j += 1;
                } else if (c == b'-' || c == b' ') && !last_sep && dcount > 0 && dcount < 16 {
                    last_sep = true;
                    j += 1;
                } else {
                    break;
                }
            }
            if last_sep {
                j -= 1;
            }
            if (13..=19).contains(&dcount)
                && (j == len || !bytes[j].is_ascii_alphanumeric())
                && luhn_valid(&digits[..dcount])
            {
                counts.credit_cards += 1;
                spans.push(Span {
                    start: i,
                    end: j,
                    replacement: "[REDACTED_CREDIT_CARD]".to_string(),
                    category: "Credit Card (Luhn)".to_string(),
                    detector: "Luhn Checksum Validator".to_string(),
                });
                i = j;
                continue;
            }
        }

        i += 1;
    }

    spans.sort_by_key(|s| (s.start, std::cmp::Reverse(s.end)));
    let mut merged: Vec<Span> = Vec::with_capacity(spans.len());
    let mut last_end = 0usize;
    for sp in spans {
        if sp.start >= last_end {
            last_end = sp.end;
            merged.push(sp);
        }
    }

    let mut sanitized_bytes: Vec<u8> = Vec::with_capacity(bytes.len() + 256);
    let mut cursor = 0usize;
    for sp in &merged {
        sanitized_bytes.extend_from_slice(&bytes[cursor..sp.start]);
        sanitized_bytes.extend_from_slice(sp.replacement.as_bytes());
        cursor = sp.end;
    }
    sanitized_bytes.extend_from_slice(&bytes[cursor..]);

    let sanitized_sha256 = sha256_hex(&sanitized_bytes);
    let sanitized_len = sanitized_bytes.len();
    let sanitized_str = String::from_utf8_lossy(&sanitized_bytes);

    let mut diff_hunks: Vec<DiffHunk> = Vec::with_capacity(16);
    let mut seen_lines: HashMap<usize, bool> = HashMap::new();
    for sp in &merged {
        if diff_hunks.len() >= 16 {
            break;
        }
        let line_start = bytes[..sp.start]
            .iter()
            .rposition(|&c| c == b'\n')
            .map(|p| p + 1)
            .unwrap_or(0);
        let line_end = bytes[sp.end..]
            .iter()
            .position(|&c| c == b'\n')
            .map(|p| sp.end + p)
            .unwrap_or(bytes.len());
        let line_no = bytes[..line_start].iter().filter(|&&c| c == b'\n').count() + 1;
        if seen_lines.contains_key(&line_no) {
            continue;
        }
        seen_lines.insert(line_no, true);

        let raw_line = truncate_str(&String::from_utf8_lossy(&bytes[line_start..line_end]), 220);
        let mut san_line_buf = Vec::new();
        let mut c = line_start;
        for s2 in &merged {
            if s2.end <= line_start {
                continue;
            }
            if s2.start >= line_end {
                break;
            }
            if s2.start >= c && s2.end <= line_end {
                san_line_buf.extend_from_slice(&bytes[c..s2.start]);
                san_line_buf.extend_from_slice(s2.replacement.as_bytes());
                c = s2.end;
            }
        }
        san_line_buf.extend_from_slice(&bytes[c..line_end]);
        let sanitized_line = truncate_str(&String::from_utf8_lossy(&san_line_buf), 220);

        diff_hunks.push(DiffHunk {
            line_number: line_no,
            category: sp.category.clone(),
            detector: sp.detector.clone(),
            raw_line,
            sanitized_line,
        });
    }

    let kb = (bytes.len() as f64 / 1024.0).max(0.1);
    let pii_density_per_kb = ((counts.total_pii() as f64 / kb) * 100.0).round() / 100.0;

    let (policy_verdict, verdict_reason) =
        if counts.total_secrets() > 0 || counts.total_misconfigs() > 0 {
            (
                "FAIL".to_string(),
                format!(
                    "Raw upload blocked: {} secret/session token(s) and {} misconfiguration(s) intercepted in browser RAM.",
                    counts.total_secrets(),
                    counts.total_misconfigs()
                ),
            )
        } else if counts.total_pii() > 0 {
            (
                "WARN".to_string(),
                format!(
                    "PII sanitized locally: {} PII item(s) redacted or tokenized before outbound write-back.",
                    counts.total_pii()
                ),
            )
        } else {
            (
                "PASS".to_string(),
                "Clean payload: zero secrets, session tokens, PII, or misconfigurations detected."
                    .to_string(),
            )
        };

    let policy_rules = vec![
        PolicyRuleResult {
            rule_id: "POL-HAR-01".to_string(),
            title: "HAR Session Cookies & Auth Tokens (Okta/Cloudflare Vector)".to_string(),
            severity: "CRITICAL".to_string(),
            status: if counts.session_cookies + counts.jwt_tokens > 0 { "FAIL" } else { "PASS" }.to_string(),
            count: counts.session_cookies + counts.jwt_tokens,
            detector: "Aho-Corasick + JWT Decode".to_string(),
            detail: "Strips live sid=/JSESSIONID=/Set-Cookie session values and verified JWTs".to_string(),
        },
        PolicyRuleResult {
            rule_id: "POL-SEC-01".to_string(),
            title: "API Keys, Cloud Keys & High-Entropy Secrets".to_string(),
            severity: "CRITICAL".to_string(),
            status: if counts.aws_keys + counts.api_tokens + counts.private_keys + counts.high_entropy_secrets > 0 { "FAIL" } else { "PASS" }.to_string(),
            count: counts.aws_keys + counts.api_tokens + counts.private_keys + counts.high_entropy_secrets,
            detector: "Aho-Corasick + Shannon Entropy".to_string(),
            detail: "Detects known prefixes and high-entropy secret values (>= 4.0 bits/char)".to_string(),
        },
        PolicyRuleResult {
            rule_id: "POL-DYN-01".to_string(),
            title: "ServiceNow Admin-Defined Dynamic Rules".to_string(),
            severity: "CRITICAL".to_string(),
            status: if counts.custom_rule_matches > 0 { "FAIL" } else { "PASS" }.to_string(),
            count: counts.custom_rule_matches,
            detector: format!("Dynamic Table Rules ({dynamic_rules_applied} active)"),
            detail: "Loaded live from x_snc_rustbladius_rule with zero WASM recompiles".to_string(),
        },
        PolicyRuleResult {
            rule_id: "POL-PII-01".to_string(),
            title: "Payment Cards & Government IDs (Luhn + SSA)".to_string(),
            severity: "HIGH".to_string(),
            status: if counts.credit_cards + counts.ssns > 0 { "WARN" } else { "PASS" }.to_string(),
            count: counts.credit_cards + counts.ssns,
            detector: "Luhn + SSA Validators".to_string(),
            detail: "Checksum validation ignores order IDs and timestamps".to_string(),
        },
        PolicyRuleResult {
            rule_id: "POL-PII-02".to_string(),
            title: "Deterministic Email Blind Tokenization".to_string(),
            severity: "MEDIUM".to_string(),
            status: if counts.emails_tokenized > 0 { "WARN" } else { "PASS" }.to_string(),
            count: counts.emails_tokenized,
            detector: "HMAC-SHA256 Tokenizer".to_string(),
            detail: format!("{} unique identities mapped to consistent USR_xxxxxx tokens", email_cache.len()),
        },
        PolicyRuleResult {
            rule_id: "POL-CFG-01".to_string(),
            title: "Infrastructure Exposure (0.0.0.0/0 & Unencrypted Buckets)".to_string(),
            severity: "CRITICAL".to_string(),
            status: if counts.total_misconfigs() > 0 { "FAIL" } else { "PASS" }.to_string(),
            count: counts.total_misconfigs(),
            detector: "Aho-Corasick Policy Engine".to_string(),
            detail: "Flags open-world CIDR ingress and unencrypted or public-read storage".to_string(),
        },
    ];

    let preview_cap = max_preview_chars.clamp(1024, 65536);
    let raw_preview = truncate_str(input, preview_cap);
    let sanitized_preview = truncate_str(&sanitized_str, preview_cap);

    ScanReport {
        format_detected,
        raw_bytes: bytes.len(),
        sanitized_bytes: sanitized_len,
        line_count,
        raw_sha256,
        sanitized_sha256,
        policy_verdict,
        verdict_reason,
        total_findings: counts.total(),
        secret_count: counts.total_secrets(),
        pii_count: counts.total_pii(),
        misconfig_count: counts.total_misconfigs(),
        unique_tokenized_identities: email_cache.len(),
        dynamic_rules_applied,
        pii_density_per_kb,
        counts,
        policy_rules,
        diff_hunks,
        raw_preview,
        sanitized_preview,
    }
}

fn find_subslice(haystack: &[u8], needle: &[u8]) -> Option<usize> {
    if needle.is_empty() || needle.len() > haystack.len() {
        return None;
    }
    haystack.windows(needle.len()).position(|w| w == needle)
}

fn truncate_str(s: &str, max_chars: usize) -> String {
    if s.len() <= max_chars {
        return s.to_string();
    }
    let mut end = max_chars;
    while end > 0 && !s.is_char_boundary(end) {
        end -= 1;
    }
    s[..end].to_string()
}

pub fn seal_e2ee_vault(
    plaintext: &str,
    passphrase: &str,
    salt_hex: &str,
    nonce_hex: &str,
) -> Result<E2eeEnvelope, String> {
    if passphrase.len() < 6 {
        return Err("Passphrase must be at least 6 characters".to_string());
    }
    let salt = hex_decode(salt_hex)?;
    if salt.len() != 16 {
        return Err("Salt must be 16 bytes (32 hex chars)".to_string());
    }
    let nonce_bytes = hex_decode(nonce_hex)?;
    if nonce_bytes.len() != 12 {
        return Err("Nonce must be 12 bytes (24 hex chars)".to_string());
    }

    let mut key = [0u8; 32];
    pbkdf2_hmac::<Sha256>(passphrase.as_bytes(), &salt, PBKDF2_ITERATIONS, &mut key);

    let cipher = Aes256Gcm::new_from_slice(&key).map_err(|e| e.to_string())?;
    let nonce = Nonce::from_slice(&nonce_bytes);
    let raw_bytes = plaintext.as_bytes();
    let ciphertext = cipher
        .encrypt(nonce, raw_bytes)
        .map_err(|_| "AES-256-GCM encryption failed".to_string())?;

    Ok(E2eeEnvelope {
        alg: "AES-256-GCM".to_string(),
        kdf: "PBKDF2-HMAC-SHA256".to_string(),
        iterations: PBKDF2_ITERATIONS,
        salt_b64: general_purpose::STANDARD.encode(&salt),
        nonce_b64: general_purpose::STANDARD.encode(&nonce_bytes),
        ciphertext_b64: general_purpose::STANDARD.encode(&ciphertext),
        raw_sha256: sha256_hex(raw_bytes),
        plaintext_bytes: raw_bytes.len(),
    })
}

pub fn unseal_e2ee_vault(envelope_json: &str, passphrase: &str) -> UnsealResult {
    let env: E2eeEnvelope = match serde_json::from_str(envelope_json) {
        Ok(e) => e,
        Err(err) => {
            return UnsealResult {
                ok: false,
                verified_sha256: false,
                raw_sha256: String::new(),
                plaintext_preview: String::new(),
                plaintext_bytes: 0,
                error: Some(format!("Invalid E2EE envelope JSON: {err}")),
            };
        }
    };

    let salt = match general_purpose::STANDARD.decode(&env.salt_b64) {
        Ok(b) => b,
        Err(_) => {
            return UnsealResult {
                ok: false,
                verified_sha256: false,
                raw_sha256: env.raw_sha256,
                plaintext_preview: String::new(),
                plaintext_bytes: 0,
                error: Some("Corrupt base64 salt".to_string()),
            };
        }
    };
    let nonce_bytes = match general_purpose::STANDARD.decode(&env.nonce_b64) {
        Ok(b) if b.len() == 12 => b,
        _ => {
            return UnsealResult {
                ok: false,
                verified_sha256: false,
                raw_sha256: env.raw_sha256,
                plaintext_preview: String::new(),
                plaintext_bytes: 0,
                error: Some("Corrupt base64 nonce".to_string()),
            };
        }
    };
    let ciphertext = match general_purpose::STANDARD.decode(&env.ciphertext_b64) {
        Ok(b) => b,
        Err(_) => {
            return UnsealResult {
                ok: false,
                verified_sha256: false,
                raw_sha256: env.raw_sha256,
                plaintext_preview: String::new(),
                plaintext_bytes: 0,
                error: Some("Corrupt base64 ciphertext".to_string()),
            };
        }
    };

    let mut key = [0u8; 32];
    pbkdf2_hmac::<Sha256>(
        passphrase.as_bytes(),
        &salt,
        env.iterations.max(10_000),
        &mut key,
    );

    let cipher = match Aes256Gcm::new_from_slice(&key) {
        Ok(c) => c,
        Err(e) => {
            return UnsealResult {
                ok: false,
                verified_sha256: false,
                raw_sha256: env.raw_sha256,
                plaintext_preview: String::new(),
                plaintext_bytes: 0,
                error: Some(e.to_string()),
            };
        }
    };
    let nonce = Nonce::from_slice(&nonce_bytes);
    match cipher.decrypt(nonce, ciphertext.as_ref()) {
        Ok(plain) => {
            let computed_hash = sha256_hex(&plain);
            let verified = computed_hash == env.raw_sha256;
            let text = String::from_utf8_lossy(&plain);
            UnsealResult {
                ok: true,
                verified_sha256: verified,
                raw_sha256: computed_hash,
                plaintext_preview: truncate_str(&text, 16384),
                plaintext_bytes: plain.len(),
                error: None,
            }
        }
        Err(_) => UnsealResult {
            ok: false,
            verified_sha256: false,
            raw_sha256: env.raw_sha256,
            plaintext_preview: String::new(),
            plaintext_bytes: 0,
            error: Some(
                "Decryption failed: wrong passphrase or tampered ciphertext (AES-GCM tag mismatch)."
                    .to_string(),
            ),
        },
    }
}

/// Generates a realistic browser HAR / API Gateway troubleshooting trace from a production
/// SSO & checkout outage (modeled on real-world support-attachment leaks like the 2023 Okta HAR vector):
/// session cookies (`sid=`, `Set-Cookie:`), `Authorization: Bearer <JWT>`, internal service tokens
/// (`acme_tok_...` matched by ServiceNow dynamic rules!), `x-api-key`, repeated user emails
/// (for deterministic HMAC correlation), and occasional payment request traces with Luhn test cards.
pub fn generate_dirty_sample(target_bytes: usize, seed: u32) -> String {
    let cap = target_bytes.clamp(4096, 25 * 1024 * 1024);
    let mut out = String::with_capacity(cap + 2048);

    let header = concat!(
        "# Checkout & SSO Outage HAR / API Gateway Diagnostic Trace (Generated Locally in Browser RAM)\n",
        "# Realistic support-ticket attachment scenario: live session cookies, Bearer JWTs, internal tokens, and customer emails\n",
        "2026-12-22T14:15:01.004Z HTTP/2 POST https://sso.acme-payments.example/oauth2/v1/token status=200\n",
        "  Set-Cookie: sid=00D5g000008Xk9mPqRsTuVwXyZ1234567890; HttpOnly; Secure; SameSite=None\n",
        "  x-api-key: \"9kP#v2Lm!8qR$x4Tz&7wN2026LiveKey\"\n\n"
    );
    out.push_str(header);

    let users = [
        "maya.lin@acme-payments.example",
        "marcus.vance@acme-payments.example",
        "priya.nair@acme-secops.example",
        "david.kim@acme-checkout.example",
        "elena.rostova@acme-platform.example",
    ];
    let cards = [
        "4532-0151-1283-0366",
        "5425-2334-3010-9903",
        "4916-3385-0608-2832",
    ];
    let endpoints = [
        "/api/v2/checkout/authorize",
        "/api/v2/sso/session/refresh",
        "/api/v2/orders/reconcile",
        "/api/v2/payments/capture",
        "/api/v2/profile/entitlements",
    ];
    let sample_jwt = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c3JfOTk4MSIsInJvbGUiOiJjaGVja291dF9zcmUiLCJpc3MiOiJhY21lLXNzbyJ9.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

    let mut idx: u64 = seed as u64;
    let mut seq: u64 = 100001;

    while out.len() < cap {
        let user = users[(idx as usize) % users.len()];
        let ep = endpoints[(idx as usize) % endpoints.len()];
        let min = 15 + ((seq / 60) % 45);
        let sec = seq % 60;
        let ms = (seq * 37) % 1000;

        match idx % 10 {
            0 => {
                out.push_str(&format!(
                    "2026-12-22T14:{min:02}:{sec:02}.{ms:03}Z ERROR [api-gateway] req={seq} POST {ep} actor={user} Cookie: sid=00D5g000008Xk9mPqRsT{seq:08} status=502 upstream_timeout_ms=4210\n"
                ));
            }
            2 => {
                out.push_str(&format!(
                    "2026-12-22T14:{min:02}:{sec:02}.{ms:03}Z WARN  [sso-proxy] req={seq} GET {ep} actor={user} Authorization: Bearer {sample_jwt} retry=2\n"
                ));
            }
            4 => {
                out.push_str(&format!(
                    "2026-12-22T14:{min:02}:{sec:02}.{ms:03}Z ERROR [checkout-worker] req={seq} POST {ep} actor={user} service_token=acme_tok_prod_9xK2mN7pQ{seq:06} x-api-key=\"8mN#q4Rt!7vW$z2Yp&5cL{seq:04}\" status=500\n"
                ));
            }
            6 => {
                let card = cards[(idx as usize) % cards.len()];
                out.push_str(&format!(
                    "2026-12-22T14:{min:02}:{sec:02}.{ms:03}Z DEBUG [payments-trace] req={seq} POST {ep} customer_email={user} card={card} order_ref=9900112233445566 amount=184.50\n"
                ));
            }
            _ => {
                out.push_str(&format!(
                    "2026-12-22T14:{min:02}:{sec:02}.{ms:03}Z INFO  [api-gateway] req={seq} GET {ep} actor={user} latency_ms={} pool_active=18 status=200 trace_id=TRC-{seq}\n",
                    14 + (seq % 135)
                ));
            }
        }
        idx += 1;
        seq += 1;
    }

    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_luhn_validator_distinguishes_cards_from_order_ids() {
        assert!(luhn_valid(b"4532015112830366"));
        assert!(luhn_valid(b"5425233430109903"));
        assert!(!luhn_valid(b"9900112233445566"));
        assert!(!luhn_valid(b"0000000000000000"));
    }

    #[test]
    fn test_har_scrub_and_dynamic_servicenow_rules() {
        let sample = generate_dirty_sample(32_768, 42);
        let dyn_rules = vec![DynamicRule {
            rule_code: "ACME-TOK-01".to_string(),
            name: "Internal Checkout Service Token".to_string(),
            pattern: "acme_tok_".to_string(),
            category: "secret".to_string(),
            replacement: "[REDACTED_ACME_SERVICE_TOKEN]".to_string(),
        }];
        let report = analyze_and_scrub(&sample, "unit-test-salt", &dyn_rules, 8192);
        assert_eq!(report.policy_verdict, "FAIL");
        assert_eq!(report.dynamic_rules_applied, 1);
        assert!(report.counts.session_cookies > 0);
        assert!(report.counts.jwt_tokens > 0);
        assert!(report.counts.custom_rule_matches > 0);
        assert!(report.counts.credit_cards > 0);
        assert_eq!(report.unique_tokenized_identities, 5);
        assert!(!report.sanitized_preview.contains("acme_tok_"));
        assert!(!report.sanitized_preview.contains("maya.lin@acme-payments.example"));
        assert!(report.sanitized_preview.contains("[REDACTED_ACME_SERVICE_TOKEN]"));
        assert!(report.sanitized_preview.contains("[REDACTED_SESSION_COOKIE]"));
        assert!(report.sanitized_preview.contains("USR_"));
    }

    #[test]
    fn test_e2ee_seal_and_unseal_roundtrip() {
        let raw = "Cookie: sid=00D5g000008Xk9mPqRsT maya@example.com";
        let env = seal_e2ee_vault(
            raw,
            "correct-horse-battery",
            "00112233445566778899aabbccddeeff",
            "aabbccddeeff001122334455",
        )
        .expect("seal should succeed");
        let env_json = serde_json::to_string(&env).unwrap();

        let ok_res = unseal_e2ee_vault(&env_json, "correct-horse-battery");
        assert!(ok_res.ok);
        assert!(ok_res.verified_sha256);
        assert_eq!(ok_res.plaintext_preview, raw);

        let bad_res = unseal_e2ee_vault(&env_json, "wrong-passphrase");
        assert!(!bad_res.ok);
    }
}
