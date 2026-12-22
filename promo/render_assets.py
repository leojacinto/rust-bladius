"""
Render warm cream (#edecea) 2048x2048 visual assets for the Rust Bladius 60fps square promo.
Respects the exact NowOxide template, color tokens, ServiceNowSans fonts, and Voronoi
rust-shedding ServiceNow Wasabi logo animation.
"""

from __future__ import annotations

import base64
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent
SHOTS_DIR = ROOT / "live_shots"
LOGO_PNG_PATH = Path(
    "/Users/leo.francia/WorkflowDataFabric-TypeE/public/virtual-on/servicenow-mark-wasabi.png"
)
RUST_SVG_V2_PATH = ROOT / "rust_blade_study" / "sn_logo_rust_blade.svg"

FONT_DIR = Path("/Library/Fonts/Managed")
FONT_BOLD = FONT_DIR / "ServiceNowSans-Bold_3316267867.ttf"
FONT_REG = FONT_DIR / "ServiceNowSans-Regular_3273201071.ttf"

FIRST_DEMO_SHOT = SHOTS_DIR / "01_demo_slate_sq.png"

WORK = ROOT / "build"
BARS_DIR = WORK / "top_bars"
HIGHLIGHTS_DIR = WORK / "highlight_cards"
for d in (BARS_DIR, HIGHLIGHTS_DIR):
    d.mkdir(parents=True, exist_ok=True)

OUT_VERTICAL_PNG = WORK / "00_diagram.png"
OUT_OUTRO_PNG = WORK / "99_outro.png"

TOP_BAR_H = 168
SIZE = 2048


def b64_file(p: Path) -> str:
    return base64.b64encode(p.read_bytes()).decode("ascii")


def prepare_demo_underlay() -> str:
    im = Image.open(FIRST_DEMO_SHOT).convert("RGB")
    if im.size != (SIZE, SIZE):
        im = im.resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    cropped = im.crop((0, 0, SIZE, SIZE - TOP_BAR_H))
    out_p = WORK / "demo_underlay_1880.jpg"
    cropped.save(out_p, quality=95)
    return b64_file(out_p)


def font_css(fb: str, fr: str) -> str:
    return f"""
  @font-face {{
    font-family: 'SNBold';
    src: url(data:font/ttf;base64,{fb}) format('truetype');
    font-weight: 700;
  }}
  @font-face {{
    font-family: 'SNReg';
    src: url(data:font/ttf;base64,{fr}) format('truetype');
    font-weight: 400;
  }}
"""


def build_rust_intro_html(fb: str, fr: str, rust_svg_text: str) -> str:
    svg_15 = rust_svg_text.replace("--dur: 1.00s;", "--dur: 1.50s;")
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
{font_css(fb, fr)}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 2048px; height: 2048px; overflow: hidden;
    background: radial-gradient(circle at 50% 42%, #f4f3f0 0%, #edecea 58%, #e3e2de 100%);
    color: #16191c; font-family: 'SNReg', sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    position: relative;
  }}
  .ring {{ position: absolute; inset: 0; pointer-events: none; }}
  .mark-wrap {{
    width: 820px; height: 860px; margin-bottom: -140px; margin-top: -40px;
    display: flex; align-items: center; justify-content: center;
    z-index: 5; overflow: visible;
  }}
  .mark-wrap svg {{
    width: 820px; height: 860px; overflow: visible;
    filter: drop-shadow(0 16px 32px rgba(22, 25, 28, 0.08));
  }}
  .eyebrow {{
    font-family: 'SNBold'; font-size: 36px; letter-spacing: 3.5px;
    color: #1f8f77; text-transform: uppercase; margin-bottom: 24px; z-index: 3;
  }}
  .title {{
    font-family: 'SNBold'; font-size: 94px; line-height: 1.1;
    letter-spacing: -2px; color: #032D42;
    text-align: center; max-width: 1700px; margin-bottom: 36px; z-index: 3;
  }}
  .sub {{
    font-family: 'SNReg'; font-size: 42px; color: #55595c;
    text-align: center; z-index: 3;
  }}
  .sub .dot {{ color: #62D84E; margin: 0 22px; font-family: 'SNBold'; }}
</style>
</head>
<body>
  <svg class="ring" width="2048" height="2048" viewBox="0 0 2048 2048">
    <circle cx="1024" cy="960" r="760" fill="none" stroke="#16191c" stroke-opacity="0.06" stroke-width="2"/>
    <circle cx="1024" cy="960" r="560" fill="none" stroke="#1f8f77" stroke-opacity="0.10" stroke-width="2" stroke-dasharray="10 14"/>
  </svg>
  <div class="mark-wrap" id="mark-wrap">{svg_15}</div>
  <div class="eyebrow">COMMUNITY EXPERIMENT</div>
  <div class="title">Rust Bladius: Zero-Exposure Log Intake</div>
  <div class="sub">
    Scrubs Logs in Browser RAM<span class="dot">&bull;</span>Runs in Employee Slate &amp; Lux<span class="dot">&bull;</span>Complements Vault
  </div>
</body>
</html>"""


STEPS = [
    ("01", "CATALOG ITEM INTAKE", "Scrub Before Upload", "5 MB HAR trace cleaned in 254 ms inside Employee Slate", "#1f8f77"),
    ("02", "HOW IT PROTECTS", "Browser-RAM Gate", "Strips cookies, JWTs & PII with rules stored in ServiceNow", "#c2410c"),
    ("03", "ONE SCOPED APP", "Full Audit Trail", "Clean attachments & SHA-256 proofs stored in x_snc_rustbladius", "#032D42"),
]


def build_morph_html(fb: str, fr: str, underlay_b64: str, t: float) -> str:
    e = t * t * (3 - 2 * t)
    v_rects = [(244, 520, 1560, 290), (244, 900, 1560, 290), (244, 1280, 1560, 290)]
    h_rects = [(64, 26, 616, 116), (716, 26, 616, 116), (1368, 26, 616, 116)]

    boxes_html = []
    for i, (_num, tag, title, desc, col) in enumerate(STEPS):
        vx, vy, vw, vh = v_rects[i]
        hx, hy, hw, hh = h_rects[i]
        x = vx + (hx - vx) * e
        y = vy + (hy - vy) * e
        w = vw + (hw - vw) * e
        h = vh + (hh - vh) * e
        title_sz = 56 + (30 - 56) * e
        tag_sz = 28 + (20 - 28) * e
        desc_op = max(0.0, 1.0 - e * 2.2)
        pad_l = 64 + (38 - 64) * e
        pad_r = 42 + (18 - 42) * e
        rad = 34 + (20 - 34) * e
        bar_w = 13 + (8 - 13) * e
        bar_inset_x = 28 + (16 - 28) * e
        bar_inset_y = 34 + (18 - 34) * e
        boxes_html.append(f"""
        <div style="
          position:absolute; left:{x:.1f}px; top:{y:.1f}px; width:{w:.1f}px; height:{h:.1f}px;
          background:#ffffff; border:3px solid #d5d4cf;
          border-radius:{rad:.1f}px; padding:18px {pad_r:.1f}px 18px {pad_l:.1f}px;
          display:flex; flex-direction:column; justify-content:center;
          box-shadow:0 18px 42px rgba(22,25,28,0.09);
          overflow:hidden;
        ">
          <div style="
            position:absolute; left:{bar_inset_x:.1f}px; top:{bar_inset_y:.1f}px; bottom:{bar_inset_y:.1f}px;
            width:{bar_w:.1f}px; border-radius:6px; background:{col};
          "></div>
          <div style="font-family:'SNBold'; font-size:{tag_sz:.1f}px; letter-spacing:2px; color:{col}; margin-bottom:{6*(1-e)+2:.1f}px;">
            {tag}
          </div>
          <div style="font-family:'SNBold'; font-size:{title_sz:.1f}px; color:#032D42; line-height:1.15; white-space:nowrap;">
            {title}
          </div>
          <div style="font-family:'SNReg'; font-size:34px; color:#55595c; margin-top:10px; opacity:{desc_op:.2f}; height:{46*desc_op:.1f}px; overflow:hidden;">
            {desc}
          </div>
        </div>""")

    hdr_op = max(0.0, 1.0 - e * 2.5)
    underlay_op = max(0.0, (e - 0.35) / 0.65)
    bg_h = 2048 + (TOP_BAR_H - 2048) * e

    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
{font_css(fb, fr)}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 2048px; height: 2048px; overflow: hidden;
    background: #edecea; position: relative; font-family: 'SNReg', sans-serif;
  }}
</style>
</head>
<body>
  <img src="data:image/jpeg;base64,{underlay_b64}" style="
    position:absolute; left:0; top:{TOP_BAR_H}px; width:2048px; height:{SIZE - TOP_BAR_H}px;
    opacity:{underlay_op:.3f};
  " />
  <div style="
    position:absolute; left:0; top:0; width:2048px; height:{bg_h:.1f}px;
    background:#edecea; border-bottom:2px solid #d5d3cd;
  "></div>
  <div style="
    position:absolute; left:0; top:165px; width:2048px; text-align:center;
    opacity:{hdr_op:.3f};
  ">
    <div style="font-family:'SNBold'; font-size:34px; letter-spacing:3px; color:#1f8f77; margin-bottom:16px;">
      HOW RUST BLADIUS WORKS
    </div>
    <div style="font-family:'SNBold'; font-size:80px; color:#032D42; letter-spacing:-1.5px;">
      Zero-Exposure Log Intake in Browser RAM
    </div>
  </div>
  {''.join(boxes_html)}
</body>
</html>"""


def build_top_bar_html(fb: str, fr: str, active_step: int) -> str:
    h_rects = [(64, 26, 616, 116), (716, 26, 616, 116), (1368, 26, 616, 116)]
    boxes = []
    for i, (_num, tag, title, _desc, _col) in enumerate(STEPS):
        step_num = i + 1
        x, y, w, h = h_rects[i]
        is_active = (step_num == active_step)
        bg = "#032d42" if is_active else "#e8e7e3"
        t_col = "#62d84e" if is_active else "#788088"
        m_col = "#ffffff" if is_active else "#55595c"
        b_style = "3px solid #1f8f77" if is_active else "2px solid #d5d4cf"
        shadow = "0 10px 26px rgba(3,45,66,0.22)" if is_active else "none"
        bar_col = "#62d84e" if is_active else "#b5b8b4"
        boxes.append(f"""
        <div style="
          position:absolute; left:{x}px; top:{y}px; width:{w}px; height:{h}px;
          background:{bg}; border:{b_style};
          border-radius:20px; padding:14px 18px 14px 38px;
          display:flex; flex-direction:column; justify-content:center;
          box-shadow:{shadow};
          opacity:{1.0 if is_active else 0.62};
        ">
          <div style="
            position:absolute; left:16px; top:18px; bottom:18px;
            width:8px; border-radius:6px; background:{bar_col};
          "></div>
          <div style="font-family:'SNBold'; font-size:20px; letter-spacing:2px; color:{t_col}; margin-bottom:4px;">
            {tag}
          </div>
          <div style="font-family:'SNBold'; font-size:30px; color:{m_col}; white-space:nowrap;">
            {title}
          </div>
        </div>""")
    return f"""<!DOCTYPE html>
<html><head><meta charset="utf-8" />
<style>{font_css(fb, fr)} * {{ box-sizing:border-box; margin:0; padding:0; }} html,body {{ width:2048px; height:{TOP_BAR_H}px; background:linear-gradient(180deg, #f3f2ef 0%, #edecea 100%); border-bottom:3px solid #1f8f77; box-shadow:0 8px 24px rgba(22,25,28,0.10); position:relative; overflow:hidden; }}</style>
</head><body>{''.join(boxes)}</body></html>"""


HIGHLIGHT_CARDS = [
    (
        "04_hl_browser_ram.png",
        "BROWSER RAM BOUNDARY",
        "Scrubs Secrets Before Byte #1 Leaves the Laptop",
        [
            ("Session Cookies & JWTs", "Strips active sid=, Set-Cookie headers, and verified JWTs from HAR files and API debug logs.", "#c2410c"),
            ("Consistent Anonymous IDs", "Replaces repeated emails with matching tokens (USR_8f3a1c) so engineers still trace incidents cleanly.", "#1f8f77"),
            ("Tamper-Evident SHA-256", "Computes exact fingerprints of both raw and clean files locally, plus optional AES-256-GCM sealing.", "#032D42"),
        ],
        "336 KB Rust/WASM binary runs inside browser memory: zero GPUs, zero external servers, zero raw leaks."
    ),
    (
        "05_hl_stored_rules.png",
        "ZERO CODE REBUILDS",
        "Detection Rules Sit in a Standard ServiceNow Table",
        [
            ("Stored in x_snc_rustbladius_rule", "Admins add company token prefixes (like acme_tok_ or x-sso-session:) straight in ServiceNow.", "#1f8f77"),
            ("Loaded at Runtime (< 1 ms)", "Rust/WASM reads active table rows on page load and enforces them immediately in browser RAM.", "#c2410c"),
            ("Built-In Math Checks", "Credit cards are checked with Luhn math so order IDs and timestamps are never falsely redacted.", "#032D42"),
        ],
        "JavaScript runs the ServiceNow UI; Rust/WASM enforces the fast, exact boundary without touching code for new rules."
    ),
    (
        "06_hl_vault_synergy.png",
        "BETTER TOGETHER WITH SERVICENOW VAULT",
        "Pre-Upload Gate + Platform Encryption + Safe AI",
        [
            ("1. Pre-Upload (Rust Bladius)", "Cleans raw HAR files and logs in browser RAM before they ever cross corporate proxies.", "#c2410c"),
            ("2. Storage (OOTB + Vault)", "Clean files land in standard sys_attachment linked to task, protected at rest by Vault Cloud Encryption.", "#1f8f77"),
            ("3. Governance & AI (Vault + Now Assist)", "Vault Data Privacy governs the platform while Now Assist safely summarizes clean tickets.", "#032D42"),
        ],
        "One scoped ServiceNow app (x_snc_rustbladius) built with Fluent, Lux, and Rust/WASM."
    ),
]


def build_highlight_card_html(fb: str, fr: str, eyebrow: str, heading: str, bullets: list[tuple[str, str, str]], note: str) -> str:
    rows_html = []
    for title, desc, col in bullets:
        rows_html.append(f"""
        <div style="
          background:#ffffff; border:3px solid #d5d4cf; border-radius:22px;
          padding:36px 44px 36px 56px; position:relative;
          box-shadow:0 14px 32px rgba(22,25,28,0.08);
        ">
          <div style="position:absolute; left:20px; top:26px; bottom:26px; width:10px; border-radius:6px; background:{col};"></div>
          <div style="font-family:'SNBold'; font-size:44px; color:#032D42; margin-bottom:10px;">{title}</div>
          <div style="font-family:'SNReg'; font-size:34px; color:#475569; line-height:1.35;">{desc}</div>
        </div>""")
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
{font_css(fb, fr)}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 2048px; height: {SIZE - TOP_BAR_H}px; overflow: hidden;
    background: #edecea; font-family: 'SNReg', sans-serif;
  }}
  body {{
    padding: 84px 96px 340px;
    display: flex; flex-direction: column; justify-content: flex-start;
  }}
  .eyebrow {{
    font-family: 'SNBold'; font-size: 32px; letter-spacing: 3px;
    color: #1f8f77; margin-bottom: 14px;
  }}
  .heading {{
    font-family: 'SNBold'; font-size: 64px; color: #032D42;
    letter-spacing: -1.2px; margin-bottom: 44px;
  }}
  .stack {{
    display: flex; flex-direction: column; gap: 28px;
  }}
  .note {{
    margin-top: 36px; font-family: 'SNReg'; font-size: 34px; color: #334155;
    border-left: 6px solid #1f8f77; padding-left: 24px; line-height: 1.35;
  }}
</style>
</head>
<body>
  <div class="eyebrow">{eyebrow}</div>
  <div class="heading">{heading}</div>
  <div class="stack">{''.join(rows_html)}</div>
  <div class="note">{note}</div>
</body>
</html>"""


def build_outro_html(fb: str, fr: str, logo_b64: str) -> str:
    return f"""<!DOCTYPE html>
<html>
<head><meta charset="utf-8" />
<style>
{font_css(fb, fr)}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  html, body {{
    width: 2048px; height: 2048px; overflow: hidden;
    background: radial-gradient(circle at 50% 44%, #f4f3f0 0%, #edecea 58%, #e3e2de 100%);
    color: #16191c; font-family: 'SNReg', sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    position: relative;
  }}
  .ring {{ position: absolute; inset: 0; pointer-events: none; }}
  .mark {{
    width: 380px; height: auto; margin-bottom: 68px; z-index: 2;
    filter: drop-shadow(0 14px 28px rgba(22, 25, 28, 0.10));
  }}
  .title {{
    font-family: 'SNBold'; font-size: 88px; line-height: 1.12;
    letter-spacing: -1.5px; color: #032D42; text-align: center;
    max-width: 1680px; margin-bottom: 32px; z-index: 2;
  }}
  .stats {{
    font-family: 'SNBold'; font-size: 40px; color: #1f8f77;
    text-align: center; margin-bottom: 64px; z-index: 2;
  }}
  .stats .dot {{ color: #62D84E; margin: 0 22px; }}
  .cta {{
    position: relative;
    background: #032d42; color: #ffffff; border: 3px solid #1f8f77;
    border-radius: 24px; padding: 34px 72px 48px; text-align: center; z-index: 2;
    box-shadow: 0 10px 26px rgba(3, 45, 66, 0.22);
  }}
  .cta-bar {{
    position: absolute; left: 36px; right: 36px; bottom: 16px;
    height: 9px; border-radius: 6px; background: #62d84e;
  }}
  .cta-main {{
    font-family: 'SNBold'; font-size: 62px; color: #ffffff; letter-spacing: -0.5px;
  }}
  .cta-sub {{
    font-family: 'SNReg'; font-size: 34px; color: #b8d8e6; margin-top: 10px;
  }}
</style>
</head>
<body>
  <svg class="ring" width="2048" height="2048" viewBox="0 0 2048 2048">
    <circle cx="1024" cy="960" r="780" fill="none" stroke="#16191c" stroke-opacity="0.06" stroke-width="2"/>
  </svg>
  <img class="mark" src="data:image/png;base64,{logo_b64}" alt="ServiceNow" />
  <div class="title">Rust Bladius: Zero-Exposure Log Intake</div>
  <div class="stats">
    5 MB HAR in 254 ms<span class="dot">&bull;</span>Rules Stored in ServiceNow<span class="dot">&bull;</span>Zero External Compute
  </div>
  <div class="cta">
    <div class="cta-main">Repo in comments</div>
    <div class="cta-sub">Rust + wasm-pack + ServiceNow Lux + Fluent</div>
    <div class="cta-bar"></div>
  </div>
</body>
</html>"""


def render_static_assets() -> None:
    fb = b64_file(FONT_BOLD)
    fr = b64_file(FONT_REG)
    logo_b64 = b64_file(LOGO_PNG_PATH)
    underlay_b64 = prepare_demo_underlay()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": SIZE, "height": SIZE}, device_scale_factor=1)

        page.set_content(build_morph_html(fb, fr, underlay_b64, 0.0))
        page.screenshot(path=str(OUT_VERTICAL_PNG))

        page.set_content(build_outro_html(fb, fr, logo_b64))
        page.screenshot(path=str(OUT_OUTRO_PNG))

        page.set_viewport_size({"width": SIZE, "height": TOP_BAR_H})
        for step in (1, 2, 3):
            page.set_content(build_top_bar_html(fb, fr, step))
            page.screenshot(path=str(BARS_DIR / f"top_bar_active_{step}.png"))

        page.set_viewport_size({"width": SIZE, "height": SIZE - TOP_BAR_H})
        for fname, eyebrow, heading, bullets, note in HIGHLIGHT_CARDS:
            page.set_content(build_highlight_card_html(fb, fr, eyebrow, heading, bullets, note))
            page.screenshot(path=str(HIGHLIGHTS_DIR / fname))

        browser.close()
    print("Rendered static assets, top bars, and 3 plain-English highlight cards.")


if __name__ == "__main__":
    render_static_assets()
