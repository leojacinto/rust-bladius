#!/usr/bin/env python3
"""
Build src/server/guide/guide.html for the public ServiceNow UI Page:
  /x_snc_rustbladius_guide.do

Follows the exact NowOxide guide template:
  - <j:jelly trim="false"> so whitespace around <strong>, <em>, <code> is always preserved
  - All screenshots compressed to WebP and inlined as base64 data URIs (100% public, no login)
  - Embedded v2 Voronoi rust-shedding ServiceNow mark in the hero with smooth 5-second loop
  - Warm cream (#edecea) + ServiceNow Sans typography, sticky sidebar nav, click-to-zoom, Copy buttons
"""

from __future__ import annotations

import base64
import io
import json
import re
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SHOTS_DIR = ROOT / "promo" / "live_shots"
RUST_SVG_PATH = ROOT / "promo" / "rust_blade_study" / "sn_logo_rust_blade.svg"
OUT_HTML = ROOT / "src" / "server" / "guide" / "guide.html"
OUT_HTML.parent.mkdir(parents=True, exist_ok=True)

SHOTS = [
    ("slate_catalog", SHOTS_DIR / "01_demo_slate_sq.png"),
    ("lux_diff", SHOTS_DIR / "02_demo_diff_sq.png"),
    ("policy_rules", SHOTS_DIR / "03_demo_rules_sq.png"),
    ("clean_inc", SHOTS_DIR / "04_demo_incident_sq.png"),
    ("e2ee_vault", SHOTS_DIR / "05_demo_vault_sq.png"),
    ("audit_log", SHOTS_DIR / "06_demo_audit_log_sq.png"),
]


# Per-shot vertical trim/splice rules (in source pixels) to remove dead whitespace
# in the .do guide without altering the square promo source captures.
SHOT_CROPS = {
    "policy_rules": ("splice", 305, 835),
    "e2ee_vault": ("bottom", 716, 0),
    "audit_log": ("splice", 382, 845),
}


def apply_shot_crop(key: str, im: Image.Image) -> Image.Image:
    spec = SHOT_CROPS.get(key)
    if not spec:
        return im
    mode, y_top, y_bot = spec
    if mode == "bottom" and y_top < im.height:
        return im.crop((0, 0, im.width, y_top))
    if mode == "splice" and 0 < y_top < y_bot < im.height:
        top = im.crop((0, 0, im.width, y_top))
        bot = im.crop((0, y_bot, im.width, im.height))
        out = Image.new("RGB", (im.width, top.height + bot.height))
        out.paste(top, (0, 0))
        out.paste(bot, (0, top.height))
        return out
    return im


def png_to_webp_data_uri(key: str, path: Path, max_w: int = 1360, quality: int = 84) -> str:
    im = apply_shot_crop(key, Image.open(path).convert("RGB"))
    if im.width > max_w:
        new_h = int(round(im.height * (max_w / float(im.width))))
        im = im.resize((max_w, new_h), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="WEBP", quality=quality, method=6)
    b64 = base64.b64encode(buf.getvalue()).decode("ascii")
    return "data:image/webp;base64," + b64


def js_safe_json(obj: object) -> str:
    """Serialize to JSON with <, >, & escaped as \\uXXXX so XML/Jelly never reflows inline tags."""
    s = json.dumps(obj, ensure_ascii=False)
    return s.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")


def main() -> None:
    shots_map = {k: png_to_webp_data_uri(k, p) for k, p in SHOTS if p.exists()}
    rust_svg_text = RUST_SVG_PATH.read_text(encoding="utf-8")
    rust_svg_text = rust_svg_text.replace(' filter="url(#oxide-grain)"', '').replace(' filter="url(#oxide-grain-fall)"', '')
    rust_svg_text = rust_svg_text.replace('--dur: 1.00s;', '--dur: 1.50s;')
    rust_svg_text = rust_svg_text.replace(
        '.dust {',
        '.vtile, .dust, .sheen-bar { will-change: transform, opacity; }\n    .dust {',
    )
    rust_svg_b64 = base64.b64encode(rust_svg_text.encode("utf-8")).decode("ascii")
    rust_svg_uri = "data:image/svg+xml;base64," + rust_svg_b64

    rust_loop_text = re.sub(
        r"cubic-bezier\([^)]+\)\s+calc\(var\(--dur\)\s*\*\s*([0-9.]+)\)",
        lambda m: f"cubic-bezier(0.55, 0.03, 0.85, 0.24) calc(var(--dur) * {m.group(1)} + 0.65s)",
        rust_svg_text,
    )
    rust_loop_text = rust_loop_text.replace(
        "ease-out calc(var(--dur) * 0.64) forwards",
        "ease-out calc(var(--dur) * 0.64 + 0.65s) forwards",
    )
    rust_loop_uri = "data:image/svg+xml;base64," + base64.b64encode(rust_loop_text.encode("utf-8")).decode("ascii")

    clean_logo_svg = (
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420" width="800" height="840">'
        '<path d="M102.59,6.26C98.5,6.24 95.11,9.59 95.08,13.69C95.06,15.86 95.97,17.83 97.43,19.21'
        'C97.96,19.71 98.78,19.76 99.36,19.31C100.21,18.65 101.3,18.25 102.56,18.25'
        'C103.81,18.25 104.91,18.65 105.76,19.31C106.34,19.76 107.16,19.7 107.7,19.2'
        'C109.14,17.83 110.03,15.9 110.03,13.76C110.01,9.63 106.69,6.28 102.59,6.26'
        'M102.54,17.5C100.32,17.5 98.81,15.83 98.81,13.77C98.81,11.7 100.33,10.01 102.54,10.01'
        'C104.76,10.01 106.27,11.71 106.27,13.77C106.28,15.83 104.76,17.5 102.54,17.5" '
        'transform="matrix(14.800,0,0,14.800,-1317.814,-50.548)" fill="#62D84E" /></svg>'
    )
    clean_logo_uri = "data:image/svg+xml;base64," + base64.b64encode(clean_logo_svg.encode("utf-8")).decode("ascii")

    shots_json = js_safe_json(shots_map)

    nav_icons = {
        "home": '<path fill="currentColor" d="M10 1.9 2 8v10h6v-6h4v6h6V8z"/>',
        "spark": '<path fill="currentColor" d="M10 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
        "list": '<path fill="currentColor" d="M3 5h14v2H3zM3 9h14v2H3zM3 13h14v2H3z"/>',
        "layers": '<path fill="currentColor" d="M10 2 2 6l8 4 8-4-8-4zm-8 7.5 8 4 8-4v2.1l-8 4-8-4V9.5zm0 4 8 4 8-4v2.1l-8 4-8-4v-2.1z"/>',
        "data": '<path fill="currentColor" d="M3 3h2v14H3zM7.5 8h2v9h-2zM12 5h2v12h-2zM16.5 10h2v7h-2z"/>',
        "link": '<path fill="currentColor" d="M8 11a3 3 0 0 1 0-4l2-2a3 3 0 0 1 4 4l-1 1-1-1 1-1a1.5 1.5 0 0 0-2-2l-2 2a1.5 1.5 0 0 0 0 2zm4-2a3 3 0 0 1 0 4l-2 2a3 3 0 0 1-4-4l1-1 1 1-1 1a1.5 1.5 0 0 0 2 2l2-2a1.5 1.5 0 0 0 0-2z"/>',
    }
    nav_items = [
        ("#overview", "home", "Overview", True),
        ("#demo", "list", "Demo Walkthrough", False),
        ("#why-rust", "spark", "Why Rust/WASM Here", False),
        ("#stored-rules", "layers", "Rules Stored in ServiceNow", False),
        ("#vault", "data", "Complements ServiceNow Vault", False),
        ("#run-locally", "link", "Clone and Deploy", False),
    ]
    nav_html = "".join(
        f'<a class="guide-nav-item{" active" if is_act else ""}" href="{href}">'
        f'<span class="ico"><svg class="nav-svg" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false">{nav_icons[ico]}</svg></span>'
        f'<span class="lbl">{label}</span></a>'
        for href, ico, label, is_act in nav_items
    )
    nav_json = js_safe_json(nav_html)

    hero_sub_html = (
        'A standalone ServiceNow Lux and Fluent application (<code>x_snc_rustbladius</code>) '
        'that scrubs HAR files, API debug logs, configs, and CSVs in browser RAM using compiled '
        'Rust/WebAssembly before a single byte leaves the laptop.'
    )

    guide_foot_html = (
        'Community Experiment &#8226; Prepared by '
        '<a href="https://www.linkedin.com/in/leojmfrancia/" target="_blank" rel="noopener noreferrer">Leo Francia</a>, '
        'not an official ServiceNow guide.'
    )

    guide_body_html = """
      <p><strong>Rust Bladius</strong> (<code>x_snc_rustbladius</code>) solves a common real-world problem: engineers and employees routinely attach raw <strong>HAR (HTTP Archive) files</strong> and <strong>API debug logs</strong> to ServiceNow <code>incident</code> and <code>change_request</code> tickets. Those files often contain active session cookies, Bearer JWTs, API keys, and customer PII.</p>
      <p>By compiling Rust to a <code>336 KB</code> WebAssembly binary packaged inside ServiceNow, scrubbing, blind tokenization, SHA-256 hashing, and optional AES-256-GCM encryption execute strictly in browser memory before anything hits the network.</p>

      <h2 id="demo">1. Demo Walkthrough</h2>

      <h3>Employee Slate Catalog Item (Single Submit)</h3>
      <p>When an employee searches for uploading a diagnostic log in <strong>Employee Slate</strong>, the native Record Producer renders the Rust/WASM scrubber directly inside the form. Dropping a 5 MB HAR file strips secrets in ~250 ms and stages the clean payload so clicking the single OOTB <strong>Submit</strong> button creates one Incident with only the sanitized attachment and SHA-256 proof.</p>
      <figure class="shot">
        <img data-shot="slate_catalog" alt="Rust Bladius running inside the Employee Slate catalog item" />
        <figcaption>Employee Slate Catalog Item: 5 MB HAR file scrubbed locally in browser RAM with zero external servers and one OOTB Submit button. Click any screenshot to zoom.</figcaption>
      </figure>

      <h3>Full Lux App: Raw vs. Sanitized Diff and SHA-256 Proof</h3>
      <p>Opening <code>/aiux/rustbladius/home</code> provides the full analyst workbench: drag-and-drop or synthetic HAR trace generation, side-by-side raw vs. sanitized diff preview, deterministic <code>USR_xxxxxx</code> email tokens, dual SHA-256 chain-of-custody hashes, and optional E2EE sealing.</p>
      <figure class="shot">
        <img data-shot="lux_diff" alt="Rust Bladius Lux diff preview and SHA-256 hashes" />
        <figcaption>Raw file stays strictly in local browser memory while deterministic HMAC tokens preserve user correlation across thousands of log lines.</figcaption>
      </figure>

      <h3>Created Incident with OOTB Sanitized Attachment</h3>
      <p>Submitting writes only the clean file via ServiceNow's standard <code>sys_attachment</code> API and stamps the policy verdict and SHA-256 fingerprints into OOTB <code>work_notes</code>.</p>
      <figure class="shot">
        <img data-shot="clean_inc" alt="ServiceNow Incident with sanitized HAR attachment and SHA-256 work note" />
        <figcaption>Standard ServiceNow Incident (INC0019963) with sanitized_checkout-sso-256kb.har.log attached and verifiable SHA-256 proof in work notes.</figcaption>
      </figure>

      <h3>Hold-Your-Own-Key (E2EE) Vault Unseal</h3>
      <p>When compliance requires retaining the untouched original, Rust Bladius encrypts it in browser RAM with <code>AES-256-GCM</code> and stores pure ciphertext in <code>sys_attachment</code>. Only someone holding the passphrase can decrypt and verify the original SHA-256 in browser memory.</p>
      <figure class="shot">
        <img data-shot="e2ee_vault" alt="E2EE Vault decryption in browser RAM with SHA-256 verification" />
        <figcaption>Browser-RAM decryption from OOTB sys_attachment with automatic SHA-256 integrity verification.</figcaption>
      </figure>

      <h3>Scoped Intake Audit Log</h3>
      <p>Every scan writes a structured audit record to <code>x_snc_rustbladius_intake_log</code> linked to the OOTB <code>task</code> table for native Related Lists and reporting.</p>
      <figure class="shot">
        <img data-shot="audit_log" alt="Rust Bladius Intake Audit Log table in ServiceNow" />
        <figcaption>Structured audit trail showing verdicts, redacted counts, and linked tasks inside x_snc_rustbladius.</figcaption>
      </figure>

      <h2 id="why-rust">2. Why Rust/WASM at the Intake Boundary?</h2>
      <p>JavaScript runs the ServiceNow UI and REST calls cleanly; compiled Rust/WASM accelerates the deterministic security and cryptographic boundary right beside it.</p>
      <ul>
        <li><strong>Zero-exposure boundary:</strong> You cannot send raw secrets to a cloud LLM to keep them off the wire. Even an on-prem LLM still moves raw files across corporate proxies, API logs, and shared GPU VRAM. Browser Rust/WASM stays strictly in browser RAM.</li>
        <li><strong>Speed and exactness:</strong> A 5 MB to 20 MB log dump is millions of LLM tokens. Rust/WASM scans 5 MB in 161 to 254 ms on a standard laptop CPU while preserving every untouched byte bit-for-bit.</li>
        <li><strong>Real cryptography:</strong> LLMs cannot compute SHA-256 digests, AES-256-GCM encryption, or deterministic HMAC tokenization across tens of thousands of rows.</li>
      </ul>

      <h3>Verified Benchmark on Perelandra: In-Platform JS vs. Browser-RAM Rust/WASM</h3>
      <p>To measure the platform cost without Rust, the exact same 256 KB and 5 MB HAR payloads (bit-for-bit identical <code>raw_sha256</code> and identical finding counts) were benchmarked in a throwaway server-side JavaScript endpoint on Perelandra against Rust/WASM in browser RAM:</p>
      <div class="tablewrap">
        <table>
          <thead>
            <tr>
              <th>Payload</th>
              <th>In-Platform Rhino JS</th>
              <th>Rust/WASM in Browser RAM</th>
              <th>Speedup</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>256 KB</strong> (510 secrets, 1,396 PII)</td>
              <td>277 ms (0.90 MB/s)</td>
              <td><strong>26.7 ms</strong> (9.4 MB/s)</td>
              <td><strong>10.4x</strong></td>
            </tr>
            <tr>
              <td><strong>5 MB</strong> (10,166 secrets, 27,951 PII)</td>
              <td>4,844 ms cold / 4,489 ms warm (1.03 - 1.11 MB/s)</td>
              <td><strong>254.5 ms</strong> cold / <strong>161.5 ms</strong> warm (19.6 - 31.0 MB/s)</td>
              <td><strong>19x to 28x</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p>On the 5 MB payload, native Java <code>GlideDigest</code> SHA-256 took only 7 to 8 ms, while the Rhino JS scrubbing loop itself held a Perelandra app-node worker thread for 4.5 to 4.8 seconds, after raw secrets would already have crossed the wire.</p>

      <h2 id="stored-rules">3. Rules Stored in ServiceNow (Zero Rust Rebuilds)</h2>
      <p>Instead of hardcoding company-specific secret prefixes in Rust, custom rules sit in the ServiceNow table <code>x_snc_rustbladius_rule</code>. On page load, Rust/WASM fetches active rows and compiles them into a fast matcher in under 1 millisecond.</p>
      <figure class="shot">
        <img data-shot="policy_rules" alt="ServiceNow table storing custom Rust Bladius policy rules" />
        <figcaption>Admins add new prefixes (such as acme_tok_ or x-sso-session:) directly in x_snc_rustbladius_rule with zero Rust edits.</figcaption>
      </figure>

      <h2 id="vault">4. Better Together with ServiceNow Vault</h2>
      <p><strong>ServiceNow Vault</strong> owns platform-level protection: Cloud Encryption at rest, Sensitive Data Discovery and Data Privacy (including two-way PII masking for Now Assist prompts and clone anonymization), and proxy-based Edge Encryption. <strong>Rust Bladius</strong> sits upstream in browser RAM to stop raw HAR and debug-log leaks before byte #1 leaves the laptop, then hands clean attachments into OOTB <code>sys_attachment</code>, Vault, and Now Assist.</p>

      <h2 id="run-locally">5. Clone and Deploy</h2>
      <p>The full source code (Rust workspace, Lux UI, EmployeeWorks Service Portal widget, Fluent metadata, and square promo scripts) is available on GitHub at <a href="https://github.com/leojacinto/rust-bladius" target="_blank" rel="noopener noreferrer">github.com/leojacinto/rust-bladius</a>.</p>
      <div class="pre-wrap"><button type="button" class="copy-btn">Copy</button><pre><code>git clone https://github.com/leojacinto/rust-bladius.git
cd rust-bladius
npm install
npm run test:rust
npm run build:wasm
npm run build &amp;&amp; npm run deploy</code></pre></div>
"""

    hero_sub_json = js_safe_json(hero_sub_html)
    guide_body_json = js_safe_json(guide_body_html)
    guide_foot_json = js_safe_json(guide_foot_html)

    html = f"""<?xml version="1.0" encoding="utf-8" ?>
<j:jelly trim="false" xmlns:j="jelly:core" xmlns:g="glide">
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Rust Bladius: Zero-Exposure Log Intake Guide</title>
<link rel="icon" href="data:," />
<style>
:root{{--bg:#edecea;--nav:#efeeeb;--active:#e3e2de;--ink:#16191c;--ink2:#55595c;--ink3:#767a7e;--line:#d9d8d3;--card:#ffffff;--dark:#0b1417;--accent:#1f8f77;--navy:#032D42;--wasabi:#62D84E;}}
*{{box-sizing:border-box;}}
html{{scroll-behavior:smooth;}}
body{{margin:0;background:var(--bg);color:var(--ink);font-family:"ServiceNow Sans",-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-size:16px;line-height:1.62;}}
.guide-top{{position:fixed;top:0;left:0;right:0;height:56px;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:0 20px;background:var(--bg);z-index:5;}}
.guide-top-left{{display:flex;align-items:center;gap:12px;}}
.guide-brand{{font-size:15px;font-weight:600;color:var(--ink);}}
.guide-menu{{display:none;border:0;background:transparent;font-size:22px;cursor:pointer;color:var(--ink);}}
.guide-repo-link{{font-size:13.5px;font-weight:600;color:var(--ink);text-decoration:none;background:transparent;padding:6px 12px;border-radius:8px;}}
.guide-repo-link:hover{{background:#e3e2de;}}
.guide-side{{position:fixed;top:56px;left:0;bottom:0;width:280px;background:var(--nav);padding:12px 8px 32px;overflow-y:auto;}}
.guide-nav-item{{display:flex;align-items:center;gap:12px;width:100%;min-height:40px;padding:8px 10px;margin-bottom:6px;border-radius:8px;color:var(--ink);font-size:14px;font-weight:400;text-decoration:none;}}
.guide-nav-item:hover{{background:#e8e7e3;}}
.guide-nav-item.active{{background:var(--active);color:var(--ink);font-weight:600;}}
.guide-nav-item .ico{{display:inline-flex;width:20px;height:20px;flex:none;color:var(--ink);}}
.guide-nav-item .nav-svg{{display:block;}}
.guide-nav-item .lbl{{flex:1;min-width:0;line-height:1.35;}}
main{{margin-left:280px;padding:88px 40px 80px;}}
.guide-wrap{{max-width:830px;margin:0 auto;}}
.hero{{padding:8px 0 24px;margin-bottom:20px;display:flex;align-items:center;gap:28px;flex-wrap:wrap;}}
.hero-mark{{position:relative;width:158px;height:166px;flex:none;}}
.hero-mark img{{position:absolute;inset:0;width:158px;height:166px;display:block;}}
.hero-copy{{flex:1;min-width:260px;}}
.eyebrow{{font-size:12px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:var(--accent);margin-bottom:8px;}}
.guide-title{{font-size:38px;line-height:1.15;margin:0 0 10px;letter-spacing:-0.5px;color:var(--navy);}}
.guide-sub{{color:var(--ink2);font-size:17px;margin:0 0 16px;}}
.hero-stats{{display:flex;flex-wrap:wrap;gap:18px;font-size:13.5px;font-weight:600;color:var(--navy);}}
.guide-body h2{{font-size:26px;line-height:1.25;margin:48px 0 12px;letter-spacing:-0.3px;color:var(--navy);scroll-margin-top:76px;}}
.guide-body h3{{font-size:19px;margin:28px 0 8px;color:var(--ink);scroll-margin-top:76px;}}
.guide-body p{{margin:0 0 14px;}}
.guide-body a,.guide-foot a{{color:#0b5cad;}}
.guide-body code{{background:#e3e2de;border-radius:4px;padding:1px 5px;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:0.88em;}}
.guide-body pre{{background:var(--dark);color:#e8eef0;border-radius:12px;padding:16px 18px;overflow-x:auto;line-height:1.5;margin:0;padding-top:38px;}}
.guide-body pre code{{background:transparent;padding:0;color:inherit;font-size:13.5px;}}
.pre-wrap{{position:relative;margin:14px 0 18px;}}
.copy-btn{{position:absolute;top:8px;right:10px;border:1px solid rgba(255,255,255,.22);background:rgba(255,255,255,.1);color:#e8eef0;font:inherit;font-size:12px;font-weight:600;padding:4px 10px;border-radius:6px;cursor:pointer;}}
.copy-btn:hover{{background:rgba(255,255,255,.2);}}
figure.shot{{margin:16px 0 24px;background:var(--card);border-radius:12px;overflow:hidden;box-shadow:0 1px 4px rgba(11,20,23,.06);}}
figure.shot img{{display:block;width:100%;height:auto;cursor:zoom-in;}}
figure.shot figcaption{{padding:10px 14px;font-size:13.5px;color:var(--ink2);background:#f7f7f5;}}
.tablewrap{{overflow-x:auto;margin:16px 0 22px;}}
table{{border-collapse:collapse;width:100%;background:var(--card);border-radius:10px;overflow:hidden;font-size:14.5px;}}
th,td{{padding:10px 14px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;}}
th{{background:#e3e2de;font-weight:600;color:var(--ink);}}
ul,ol{{padding-left:24px;margin:0 0 16px;}}
li{{margin:6px 0;}}
.guide-foot{{margin-top:64px;color:var(--ink3);font-size:13px;}}
.lab-zoom{{position:fixed;inset:0;background:rgba(11,20,23,.88);display:flex;align-items:center;justify-content:center;z-index:20;cursor:zoom-out;}}
.lab-zoom img{{max-width:94vw;max-height:94vh;border-radius:8px;}}
@media (max-width:900px){{
  .guide-side{{transform:translateX(-100%);transition:transform .2s;z-index:10;}}
  body.navopen .guide-side{{transform:none;}}
  main{{margin-left:0;padding:80px 16px 64px;}}
  .guide-menu{{display:block;}}
  .guide-title{{font-size:28px;}}
}}
</style>
</head>
<body>
<header class="guide-top">
  <div class="guide-top-left">
    <button type="button" class="guide-menu" id="menuBtn" aria-label="Toggle navigation">&#9776;</button>
    <span class="guide-brand">Rust Bladius Companion Guide</span>
  </div>
  <a class="guide-repo-link" href="https://github.com/leojacinto/rust-bladius" target="_blank" rel="noopener noreferrer">GitHub Repository</a>
</header>

<nav class="guide-side" id="sideNav" aria-label="Guide sections"></nav>

<main>
  <div class="guide-wrap">
    <section class="hero" id="overview">
      <div class="hero-mark">
        <img src="{clean_logo_uri}" alt="" aria-hidden="true" />
        <img id="rustLogoImg" src="{rust_svg_uri}" alt="ServiceNow logo shedding oxidized rust" />
      </div>
      <div class="hero-copy">
        <div class="eyebrow">Community Experiment</div>
        <h1 class="guide-title">Rust Bladius: Zero-Exposure Log Intake</h1>
        <p class="guide-sub" id="heroSub"></p>
        <div class="hero-stats">
          <span>5 MB HAR in 254 ms</span>
          <span>Rules stored in ServiceNow</span>
          <span>Zero external compute</span>
        </div>
      </div>
    </section>

    <article class="guide-body" id="guideBody"></article>

    <footer class="guide-foot" id="guideFoot"></footer>
  </div>
</main>

<script>
(function () {{
  var SHOTS = {shots_json};
  var RUST_LOOP_SVG = "{rust_loop_uri}";
  var NAV_HTML = {nav_json};
  var HERO_SUB_HTML = {hero_sub_json};
  var GUIDE_BODY_HTML = {guide_body_json};
  var GUIDE_FOOT_HTML = {guide_foot_json};

  var sideNavEl = document.getElementById('sideNav');
  if (sideNavEl) sideNavEl.innerHTML = NAV_HTML;
  var heroSubEl = document.getElementById('heroSub');
  if (heroSubEl) heroSubEl.innerHTML = HERO_SUB_HTML;
  var bodyEl = document.getElementById('guideBody');
  if (bodyEl) bodyEl.innerHTML = GUIDE_BODY_HTML;
  var footEl = document.getElementById('guideFoot');
  if (footEl) footEl.innerHTML = GUIDE_FOOT_HTML;

  document.querySelectorAll('img[data-shot]').forEach(function (img) {{
    var k = img.getAttribute('data-shot');
    if (SHOTS[k]) img.src = SHOTS[k];
  }});

  var logoImg = document.getElementById('rustLogoImg');
  var reduceMotion = false;
  if (window.matchMedia) {{
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }}
  if (logoImg) {{
    if (reduceMotion) {{
      logoImg.style.display = 'none';
    }} else {{
      function cycleRustReveal() {{
        logoImg.style.transition = 'none';
        logoImg.style.opacity = '0';
        logoImg.src = '';
        setTimeout(function () {{
          logoImg.src = RUST_LOOP_SVG;
          setTimeout(function () {{
            logoImg.style.transition = 'opacity 0.55s ease-in-out';
            logoImg.style.opacity = '1';
          }}, 40);
        }}, 40);
      }}
      setInterval(cycleRustReveal, 6650);
    }}
  }}

  bodyEl.addEventListener('click', function (e) {{
    var img = e.target.closest('figure.shot img');
    if (img && img.src) {{
      var ov = document.createElement('div');
      ov.className = 'lab-zoom';
      ov.setAttribute('role', 'dialog');
      ov.setAttribute('aria-label', 'Zoomed screenshot');
      var big = document.createElement('img');
      big.src = img.src;
      big.alt = img.alt || '';
      ov.appendChild(big);
      function closeZoom() {{
        if (ov.parentNode) ov.parentNode.removeChild(ov);
        document.removeEventListener('keydown', onKey);
      }}
      function onKey(ev) {{ if (ev.key === 'Escape') closeZoom(); }}
      ov.addEventListener('click', closeZoom);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(ov);
      return;
    }}
    var btn = e.target.closest('button.copy-btn');
    if (btn) {{
      var code = btn.parentNode.querySelector('code');
      if (!code) return;
      var text = code.innerText || code.textContent || '';
      if (navigator.clipboard && navigator.clipboard.writeText) {{
        navigator.clipboard.writeText(text).then(function () {{
          btn.textContent = 'Copied!';
          setTimeout(function () {{ btn.textContent = 'Copy'; }}, 1500);
        }});
      }}
    }}
  }});

  var menuBtn = document.getElementById('menuBtn');
  if (menuBtn) {{
    menuBtn.addEventListener('click', function () {{
      document.body.classList.toggle('navopen');
    }});
  }}

  var navLinks = [].slice.call(document.querySelectorAll('.guide-nav-item'));
  var sections = navLinks.map(function (a) {{
    return document.querySelector(a.getAttribute('href'));
  }}).filter(Boolean);

  function spy() {{
    var y = window.scrollY + 120;
    var activeId = sections[0] ? sections[0].id : 'overview';
    sections.forEach(function (sec) {{
      if (y >= sec.offsetTop) activeId = sec.id;
    }});
    navLinks.forEach(function (a) {{
      a.classList.toggle('active', a.getAttribute('href') === '#' + activeId);
    }});
  }}
  window.addEventListener('scroll', spy, {{ passive: true }});
  navLinks.forEach(function (a) {{
    a.addEventListener('click', function () {{ document.body.classList.remove('navopen'); }});
  }});
}})();
</script>
</body>
</html>
</j:jelly>
"""

    OUT_HTML.write_text(html, encoding="utf-8")
    print(f"Wrote {OUT_HTML} ({len(html) / 1024:.1f} KB)")


if __name__ == "__main__":
    main()
