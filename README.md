# Rust Bladius: Zero-Exposure Evidence & Log Intake Gate

A standalone **ServiceNow Lux** + **ServiceNow Fluent** + **Rust/WASM** application for ITSM, SecOps, and Change Management (`x_snc_rustbladius`), designed to **complement ServiceNow Vault** at the client-side pre-upload boundary.

## The Real-World Problem (Why This Happens)

Support teams routinely ask engineers and users to attach **HAR (HTTP Archive) files** and **API gateway debug logs** to ServiceNow incidents and change requests to troubleshoot SSO or checkout outages. As demonstrated in high-profile real-world breaches (such as the 2023 Okta support-case HAR file vector affecting Cloudflare, 1Password, and BeyondTrust), those diagnostic traces routinely contain live session cookies (`sid=`, `Set-Cookie`), `Authorization: Bearer` JWTs, internal API keys, and customer PII.

Once a raw file is uploaded, those secrets have already crossed corporate proxies and landed in attachments, backups, and search indexes.

## Better Together: How Rust Bladius Complements ServiceNow Vault

ServiceNow Vault is the right enterprise foundation for protecting data inside the platform. Rust Bladius does not replace Vault; it closes the client-side pre-upload gap right in front of it:

- **ServiceNow Vault owns the platform:** Cloud Encryption (data at rest), Sensitive Data Discovery & Data Privacy (scanning tables/attachments, clone anonymization, and real-time two-way PII masking for Now Assist prompts), and proxy-based Edge Encryption.
- **Rust Bladius owns browser RAM before upload:** A ~320 KB Rust/WASM gate that intercepts raw HAR files, debug logs, configs, and CSVs *before byte #1 leaves the laptop*, strips live secrets and session cookies, replaces emails with deterministic HMAC tokens (`USR_8f3a1c`), and hands only the **sanitized** file (and optional AES-256-GCM ciphertext) to ServiceNow's OOTB Attachment API (`/api/now/attachment/file`) and `task` (`incident` / `change_request`) records.
- **Then Vault + Now Assist take over:** ServiceNow Vault protects the resulting attachments at rest and governs data privacy, while **Now Assist** safely triages and summarizes the clean, tokenized incident with zero raw secrets ever crossing the wire.

## Dynamic Rules Managed in ServiceNow (Zero Rust Edits)

Instead of hardcoding every company-specific secret format in Rust, **Rust Bladius** separates the **engine** (compiled Rust/WASM) from the **rules** (stored in ServiceNow table `x_snc_rustbladius_rule`).

When the Lux app loads, it fetches active rules from `x_snc_rustbladius_rule` and compiles them into an Aho-Corasick automaton in browser RAM in under 1 millisecond. ServiceNow admins can add new internal token prefixes (like `acme_tok_` or `x-sso-session:`) directly in ServiceNow with zero Rust changes and zero WASM recompiles.

## Five Controls Enforced in Browser RAM

1. **Pre-Ingest Scrubbing:** Single-pass Aho-Corasick automaton (immune to regex backtracking), HAR session cookie & JWT header decoding, Shannon entropy detection for unknown secrets, Luhn/SSA checksum validators, and dynamic ServiceNow table rules.
2. **Deterministic Blind Tokenization:** Replaces repeated emails with salted **HMAC-SHA256** tokens (`USR_8f3a1c`) so support engineers correlate events across thousands of log lines without seeing real email addresses.
3. **Local-Only Policy Verdict:** Evaluates findings locally and writes only the structured `PASS`/`WARN`/`FAIL` verdict and counts to `x_snc_rustbladius_intake_log` (linked via native OOTB `task` reference) and `work_notes`.
4. **Tamper-Evident Chain-of-Custody SHA-256:** Computes real SHA-256 digests of both the raw local file and the sanitized output in Rust.
5. **Optional Hold-Your-Own-Key (E2EE) Vault:** Encrypts the unredacted original in browser RAM (`AES-256-GCM` + `PBKDF2-HMAC-SHA256`) and stores pure ciphertext as a native OOTB `sys_attachment` (`.e2ee.json`), decryptable only in browser RAM with the passphrase.

## Why Rust/WASM at the Client-Side Boundary

JavaScript runs the interactive ServiceNow Lux UI and platform integration cleanly; compiled Rust/WASM accelerates the deterministic security and cryptographic boundary right beside it:

- **Zero-Exposure Boundary:** You cannot send raw secrets to a cloud LLM to keep them off the wire. Even an on-prem LLM still moves raw files across corporate proxies, API logs, and shared GPU VRAM. Browser Rust/WASM is ~320 KB, requires zero GPUs or external servers, and keeps raw bytes strictly in browser RAM.
- **Scale & Speed:** A 20 MB trace is ~5 million tokens for an LLM. Rust/WASM scans multi-MB traces in milliseconds on a standard laptop CPU while preserving untouched bytes bit-for-bit.
- **Exact Crypto & Determinism:** Real SHA-256 digests, AES-256-GCM authenticated encryption, and deterministic salted HMAC tokenization provide unit-tested mathematical guarantees.

## Commands

```bash
npm run test:rust       # Run Rust unit tests (Luhn, HAR/dynamic rules, HMAC, SHA-256, AES-256-GCM)
npm run build:wasm      # Compile Rust to WASM (opt-level=3) and inline into src/lux/wasm/
npm run lint            # ESLint with ServiceNow Lux SSR, A11y, i18n, and Style rules
npm run build           # Build ServiceNow Fluent + Lux bundle
npm run deploy          # Install onto Perelandra (now-sdk profile: perelandra)
```

## Live Endpoints (Perelandra)

- ServiceNow Lux App: `/aiux/rustbladius/home`
- Public Companion Guide: `/x_snc_rustbladius_guide.do`
