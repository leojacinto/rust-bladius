"""
Render the native 60fps 2048x2048 1:1 square promo MP4 for Rust Bladius:
  promo/rustbladius_promo_2048_60fps.mp4

Follows the exact NowOxide 60fps format:
  - Voronoi rust-shedding ServiceNow Wasabi logo intro (90 frames @ 60fps)
  - 3-box vertical overview -> 72-frame smooth morph into horizontal top bar
  - Demo first (3 square Perelandra shots) -> 3 plain-English highlight cards
  - Bright outro hold card ("Repo in comments", zero fade to black)
"""

from __future__ import annotations

import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

import render_assets as ra

ROOT = Path(__file__).resolve().parent
SHOTS_DIR = ROOT / "live_shots"
WORK = ROOT / "build"
HIGHLIGHTS_DIR = WORK / "highlight_cards"
INTRO60_DIR = WORK / "intro_frames_60fps"
MORPH60_DIR = WORK / "morph_frames_60fps"
BARS_DIR = WORK / "top_bars"
OV_DIR = WORK / "overlays"
for d in (INTRO60_DIR, MORPH60_DIR, OV_DIR):
    d.mkdir(parents=True, exist_ok=True)

SIZE = 2048
TOP_BAR_H = 168
FPS = 60
INTRO_ANIM_FRAMES = 90   # 1.50s @ 60fps
MORPH_FRAMES = 72        # 1.20s @ 60fps
BLEND_FRAMES = 12        # 0.20s @ 60fps

OUT_VIDEO_60 = ROOT / "rustbladius_promo_2048_60fps.mp4"

# (source_path, duration_seconds, card_key, active_step_1_to_3)
TIMELINE = [
    # Demo First (all real Perelandra UI screenshots, zero PowerPoint slides)
    (SHOTS_DIR / "01_demo_slate_sq.png",       4.0, "d1", 1),
    (SHOTS_DIR / "02_demo_diff_sq.png",        4.0, "d2", 1),
    (SHOTS_DIR / "03_demo_rules_sq.png",       3.8, "d3", 2),
    (SHOTS_DIR / "04_demo_incident_sq.png",    4.0, "h1", 2),
    (SHOTS_DIR / "05_demo_vault_sq.png",       4.0, "h2", 2),
    (SHOTS_DIR / "06_demo_audit_log_sq.png",   4.0, "h3", 3),
]

CARD_TEXT = {
    "d1": (
        "EMPLOYEE SLATE CATALOG ITEM",
        "Scrub a 5 MB HAR File Right Inside the Form",
        "10,166 secrets stripped in browser RAM; one Submit creates a clean Incident",
    ),
    "d2": (
        "RUST BLADIUS IN SERVICENOW LUX",
        "Raw Stays Local, Only Clean Proof Crosses the Wire",
        "Consistent USR_xxxxxx tokens + SHA-256 fingerprints before upload",
    ),
    "d3": (
        "RULES STORED IN SERVICENOW",
        "Add New Secret Prefixes Without Touching Rust",
        "Rows in x_snc_rustbladius_rule load into Rust/WASM in under 1 millisecond",
    ),
    "h1": (
        "STANDARD INCIDENT + ATTACHMENT",
        "Clean Log Attached via OOTB sys_attachment",
        "INC0019963 gets sanitized HAR output + tamper-evident SHA-256 work note",
    ),
    "h2": (
        "HOLD-YOUR-OWN-KEY E2EE VAULT",
        "Optional AES-256-GCM Ciphertext Decrypted in RAM",
        "ServiceNow stores pure ciphertext; passphrase verifies SHA-256 locally",
    ),
    "h3": (
        "ONE SCOPED SERVICENOW APP",
        "Verifiable Audit Trail Linked to OOTB Task",
        "Every intake verdict, finding count & SHA-256 stored in x_snc_rustbladius",
    ),
}


def render_card_png(key: str) -> Image.Image:
    badge, head, sub = CARD_TEXT[key]
    img = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    f_badge = ImageFont.truetype(str(ra.FONT_BOLD), 34)
    f_head = ImageFont.truetype(str(ra.FONT_BOLD), 52)
    f_sub = ImageFont.truetype(str(ra.FONT_REG), 35)

    card_x0, card_y0 = 96, 1615
    card_x1, card_y1 = SIZE - 96, 1892

    draw.rounded_rectangle(
        [card_x0 + 8, card_y0 + 12, card_x1 + 8, card_y1 + 12],
        radius=20,
        fill=(0, 0, 0, 120),
    )
    draw.rounded_rectangle(
        [card_x0, card_y0, card_x1, card_y1],
        radius=20,
        fill=(3, 45, 66, 255),
        outline=(98, 216, 78, 255),
        width=4,
    )
    draw.rounded_rectangle(
        [card_x0 + 24, card_y0 + 32, card_x0 + 38, card_y1 - 32],
        radius=6,
        fill=(98, 216, 78, 255),
    )

    tx = card_x0 + 68
    draw.text((tx, card_y0 + 34), badge, font=f_badge, fill=(98, 216, 78, 255))
    draw.text((tx, card_y0 + 94), head, font=f_head, fill=(255, 255, 255, 255))
    draw.text((tx, card_y0 + 184), sub, font=f_sub, fill=(208, 228, 238, 255))

    out_png = OV_DIR / f"card_{key}.png"
    img.save(out_png)
    return img


def compose_frame(shot_path: Path, top_bar: Image.Image, card_rgba: Image.Image) -> Image.Image:
    im = Image.open(shot_path).convert("RGB")
    target_h = SIZE - TOP_BAR_H
    # Aspect-preserving scale to width=2048 (NEVER stretch!)
    w, h = im.size
    new_h = int(round(h * (SIZE / float(w))))
    scaled = im.resize((SIZE, new_h), Image.Resampling.LANCZOS)
    canvas = Image.new("RGB", (SIZE, SIZE), (237, 236, 234))
    canvas.paste(top_bar, (0, 0))
    if new_h >= target_h:
        body = scaled.crop((0, 0, SIZE, target_h))
        canvas.paste(body, (0, TOP_BAR_H))
    else:
        canvas.paste(scaled, (0, TOP_BAR_H))
    comp = canvas.convert("RGBA")
    comp.alpha_composite(card_rgba)
    return comp.convert("RGB")


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        text=True,
    ).strip()
    return float(out)


def render_60fps_sequences() -> None:
    fb = ra.b64_file(ra.FONT_BOLD)
    fr = ra.b64_file(ra.FONT_REG)
    rust_svg_text = ra.RUST_SVG_V2_PATH.read_text(encoding="utf-8")
    underlay_b64 = ra.prepare_demo_underlay()

    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": SIZE, "height": SIZE}, device_scale_factor=1)

        # 1. 90 native 60fps Voronoi rust-shedding SN logo intro frames
        page.set_content(ra.build_rust_intro_html(fb, fr, rust_svg_text))
        page.evaluate("""() => {
          const anims = document.getElementById('mark-wrap').getAnimations({ subtree: true });
          anims.forEach(a => a.pause());
        }""")
        for i in range(INTRO_ANIM_FRAMES):
            t_ms = (i / float(INTRO_ANIM_FRAMES - 1)) * 1500.0
            page.evaluate(
                """(ms) => {
                  const anims = document.getElementById('mark-wrap').getAnimations({ subtree: true });
                  anims.forEach(a => { a.pause(); a.currentTime = ms; });
                }""",
                t_ms,
            )
            page.screenshot(path=str(INTRO60_DIR / f"i_{i:03d}.png"))
        print(f"Rendered {INTRO_ANIM_FRAMES} native 60fps rust-shedding intro frames.")

        # 2. 72 native 60fps vertical-to-horizontal morph frames
        for i in range(MORPH_FRAMES):
            t = (i + 1) / float(MORPH_FRAMES)
            page.set_content(ra.build_morph_html(fb, fr, underlay_b64, t))
            page.screenshot(path=str(MORPH60_DIR / f"f_{i:03d}.png"))
        print(f"Rendered {MORPH_FRAMES} native 60fps morph frames.")

        browser.close()


def encode_60fps() -> None:
    cards = {k: render_card_png(k) for k in CARD_TEXT}
    bars = {
        step: Image.open(BARS_DIR / f"top_bar_active_{step}.png").convert("RGB")
        for step in (1, 2, 3)
    }

    cmd = [
        "ffmpeg", "-y",
        "-f", "rawvideo", "-vcodec", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{SIZE}x{SIZE}", "-r", str(FPS), "-i", "-",
        "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart",
        str(OUT_VIDEO_60),
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
    assert proc.stdin is not None

    total_frames = 0

    intro_paths = sorted(INTRO60_DIR.glob("i_*.png"))
    assert len(intro_paths) == INTRO_ANIM_FRAMES
    first_intro_bytes = Image.open(intro_paths[0]).convert("RGB").tobytes()
    for _ in range(16):
        proc.stdin.write(first_intro_bytes)
        total_frames += 1

    last_intro_im = None
    for ip in intro_paths:
        iim = Image.open(ip).convert("RGB")
        proc.stdin.write(iim.tobytes())
        total_frames += 1
        last_intro_im = iim

    assert last_intro_im is not None
    last_intro_bytes = last_intro_im.tobytes()
    for _ in range(40):
        proc.stdin.write(last_intro_bytes)
        total_frames += 1

    vert_im = Image.open(WORK / "00_diagram.png").convert("RGB")
    for b in range(1, 17):
        proc.stdin.write(Image.blend(last_intro_im, vert_im, b / 17.0).tobytes())
        total_frames += 1

    vert_bytes = vert_im.tobytes()
    for _ in range(156):
        proc.stdin.write(vert_bytes)
        total_frames += 1

    morph_paths = sorted(MORPH60_DIR.glob("f_*.png"))
    assert len(morph_paths) == MORPH_FRAMES
    last_morph_im = None
    for mp in morph_paths:
        mim = Image.open(mp).convert("RGB")
        proc.stdin.write(mim.tobytes())
        total_frames += 1
        last_morph_im = mim

    composed = []
    for shot_path, dur_s, ckey, step in TIMELINE:
        assert shot_path.exists(), f"Missing frame: {shot_path}"
        composed.append((compose_frame(shot_path, bars[step], cards[ckey]), dur_s))

    assert last_morph_im is not None
    first_shot = composed[0][0]
    for b in range(1, 21):
        proc.stdin.write(Image.blend(last_morph_im, first_shot, b / 21.0).tobytes())
        total_frames += 1

    for idx, (cur_comp, dur_s) in enumerate(composed):
        is_last = idx == len(composed) - 1
        blend = 0 if is_last else BLEND_FRAMES
        hold_frames = max(30, int(round(dur_s * FPS)) - blend)
        cur_bytes = cur_comp.tobytes()
        for _ in range(hold_frames):
            proc.stdin.write(cur_bytes)
            total_frames += 1
        if not is_last:
            nxt_comp = composed[idx + 1][0]
            for b in range(1, blend + 1):
                proc.stdin.write(Image.blend(cur_comp, nxt_comp, b / (blend + 1)).tobytes())
                total_frames += 1

    outro_im = Image.open(WORK / "99_outro.png").convert("RGB")
    last_frame = composed[-1][0]
    for b in range(1, 17):
        proc.stdin.write(Image.blend(last_frame, outro_im, b / 17.0).tobytes())
        total_frames += 1

    outro_bytes = outro_im.tobytes()
    for _ in range(192):
        proc.stdin.write(outro_bytes)
        total_frames += 1

    proc.stdin.close()
    assert proc.stderr is not None
    err = proc.stderr.read()
    proc.wait()
    if proc.returncode != 0:
        raise RuntimeError(f"60fps video encode failed: {err.decode('utf-8', 'ignore')}")

    final_dur = probe_duration(OUT_VIDEO_60)
    size_mb = OUT_VIDEO_60.stat().st_size / (1024 * 1024)
    print(f"FINAL_VIDEO_60FPS: {OUT_VIDEO_60}")
    print(f"DURATION: {final_dur:.2f}s | FPS: {FPS} | FRAMES: {total_frames} | SIZE: {size_mb:.2f} MB | RES: {SIZE}x{SIZE}")


def main() -> None:
    import sys
    if "--encode-only" not in sys.argv:
        ra.render_static_assets()
        render_60fps_sequences()
    encode_60fps()


if __name__ == "__main__":
    main()
