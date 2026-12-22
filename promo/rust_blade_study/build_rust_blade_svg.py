#!/usr/bin/env python3
"""
Samurai-Blade Rust-Cut Study v2 for Rust Bladius:
1. Starts as a SOLID rusted ServiceNow mark (no pre-scored checkerboard).
2. Rapid multi-angle tapered katana slash arcs flash across the mark (steel-white core + subtle Wasabi edge).
3. Slices the rust crust into ~110 irregular razor-sharp triangles, wedges, and slivers (3-4 blade angles).
4. Shards are unclipped during motion (pre-clipped to the exact SN ring geometry in Python),
   so after the iconic samurai micro-slip pause they physically detach, scatter, and fall into open space!
"""

from __future__ import annotations

import math
import random
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT_SVG = ROOT / "sn_logo_rust_blade.svg"
OUT_HTML = ROOT / "preview.html"

SN_PATH_D = (
    "M102.59,6.26C98.5,6.24 95.11,9.59 95.08,13.69C95.06,15.86 95.97,17.83 97.43,19.21"
    "C97.96,19.71 98.78,19.76 99.36,19.31C100.21,18.65 101.3,18.25 102.56,18.25"
    "C103.81,18.25 104.91,18.65 105.76,19.31C106.34,19.76 107.16,19.7 107.7,19.2"
    "C109.14,17.83 110.03,15.9 110.03,13.76C110.01,9.63 106.69,6.28 102.59,6.26"
    "M102.54,17.5C100.32,17.5 98.81,15.83 98.81,13.77C98.81,11.7 100.33,10.01 102.54,10.01"
    "C104.76,10.01 106.27,11.71 106.27,13.77C106.28,15.83 104.76,17.5 102.54,17.5"
)
SN_TRANSFORM = "matrix(14.800,0,0,14.800,-1317.814,-50.548)"

RUST_COLORS = [
    "#8b3112", "#9a3412", "#7c2d12", "#a53b14",
    "#852e11", "#b04316", "#73270f", "#913514",
]

Point = tuple[float, float]
Poly = list[Point]


def clip_polygon_halfplane(poly: Poly, a: float, b: float, c: float, keep_pos: bool) -> Poly:
    if not poly:
        return []

    def side(p: Point) -> float:
        val = a * p[0] + b * p[1] + c
        return val if keep_pos else -val

    out: Poly = []
    n = len(poly)
    for i in range(n):
        cur = poly[i]
        nxt = poly[(i + 1) % n]
        sc = side(cur)
        sn = side(nxt)
        if sc >= -1e-7:
            out.append(cur)
        if (sc > 1e-7 and sn < -1e-7) or (sc < -1e-7 and sn > 1e-7):
            t = sc / (sc - sn)
            out.append((cur[0] + t * (nxt[0] - cur[0]), cur[1] + t * (nxt[1] - cur[1])))
    return out


def poly_area_and_centroid(poly: Poly) -> tuple[float, float, float]:
    if len(poly) < 3:
        return 0.0, 0.0, 0.0
    a2 = 0.0
    cx = 0.0
    cy = 0.0
    n = len(poly)
    for i in range(n):
        x0, y0 = poly[i]
        x1, y1 = poly[(i + 1) % n]
        cross = x0 * y1 - x1 * y0
        a2 += cross
        cx += (x0 + x1) * cross
        cy += (y0 + y1) * cross
    if abs(a2) < 1e-6:
        return 0.0, 0.0, 0.0
    return abs(a2) * 0.5, cx / (3.0 * a2), cy / (3.0 * a2)


def tapered_slash_path(x1: float, y1: float, x2: float, y2: float, half_w: float) -> str:
    """Create a razor-sharp tapered katana slash diamond/crescent polygon."""
    mx = (x1 + x2) * 0.5
    my = (y1 + y2) * 0.5
    dx = x2 - x1
    dy = y2 - y1
    L = math.hypot(dx, dy) or 1.0
    nx = -dy / L
    ny = dx / L
    # Slight curve/bend at midpoint for natural sword arc feel
    bend = half_w * 0.65
    p_top = (mx + nx * (half_w + bend), my + ny * (half_w + bend))
    p_bot = (mx - nx * (half_w - bend), my - ny * (half_w - bend))
    return (
        f"M {x1:.1f},{y1:.1f} "
        f"Q {p_top[0]:.1f},{p_top[1]:.1f} {x2:.1f},{y2:.1f} "
        f"Q {p_bot[0]:.1f},{p_bot[1]:.1f} {x1:.1f},{y1:.1f} Z"
    )


def generate_katana_shards() -> tuple[list[tuple[Poly, float, float, float]], list[tuple[float, float, float, float]]]:
    """
    Slice the logo region with 22 multi-angle samurai cuts across 4 distinct angles
    -> ~115 irregular razor-sharp triangles, wedges, and slivers!
    """
    rng = random.Random(4207)
    base: Poly = [(82.0, 38.0), (318.0, 38.0), (318.0, 250.0), (82.0, 250.0)]
    polys: list[Poly] = [base]

    # 4 distinct katana flurry angles (steep /, shallow /, counter \, steep \)
    cut_specs = [
        (-34.0, 7),
        (46.0, 7),
        (-11.0, 4),
        (74.0, 4),
    ]
    cut_lines: list[tuple[float, float, float]] = []
    flash_segments: list[tuple[float, float, float, float]] = []

    for base_deg, count in cut_specs:
        for idx in range(count):
            frac = (idx + 0.5) / float(count)
            angle = math.radians(base_deg + rng.uniform(-7.0, 7.0))
            nx = -math.sin(angle)
            ny = math.cos(angle)
            px = 92.0 + frac * 216.0 + rng.uniform(-12.0, 12.0)
            py = 52.0 + ((idx * 0.6180339) % 1.0) * 184.0 + rng.uniform(-10.0, 10.0)
            c = -(nx * px + ny * py)
            cut_lines.append((nx, ny, c))
            # Pick 2 hero flash trails per angle (8 total crisp slashes)
            if idx in (count // 3, (2 * count) // 3):
                dx, dy = math.cos(angle) * 185.0, math.sin(angle) * 185.0
                flash_segments.append((px - dx, py - dy, px + dx, py + dy))

    for a, b, c in cut_lines:
        next_polys: list[Poly] = []
        for poly in polys:
            p1 = clip_polygon_halfplane(poly, a, b, c, True)
            p2 = clip_polygon_halfplane(poly, a, b, c, False)
            if len(p1) >= 3:
                next_polys.append(p1)
            if len(p2) >= 3:
                next_polys.append(p2)
        polys = next_polys

    # Keep ALL polygons that can touch the ServiceNow mark (zero gaps / zero missing pieces!)
    # Each polygon's inner <polygon> is clipped to #sn-mark-clip so only visible ring geometry renders.
    shards: list[tuple[Poly, float, float, float]] = []
    for poly in polys:
        area, cx, cy = poly_area_and_centroid(poly)
        if area < 0.5:
            continue
        # Only skip polygons completely outside the bounding box of the SN mark [70..330, 30..255]
        xs = [p[0] for p in poly]
        ys = [p[1] for p in poly]
        if max(xs) < 70.0 or min(xs) > 330.0 or max(ys) < 30.0 or min(ys) > 258.0:
            continue
        # Skip polygons completely inside the empty center hole (r < 48 for ALL vertices)
        if all(math.hypot(p[0] - 200.0, p[1] - 152.0) < 48.0 for p in poly):
            continue
        shards.append((poly, area, cx, cy))

    return shards, flash_segments


def build_svg() -> str:
    shards, flashes = generate_katana_shards()
    rng = random.Random(99)

    css_rules: list[str] = []
    shard_els: list[str] = []

    for i, (poly, _area, cx, cy) in enumerate(shards):
        col = RUST_COLORS[i % len(RUST_COLORS)]
        pts = " ".join(f"{x:.1f},{y:.1f}" for x, y in poly)

        # Samurai micro-slip vector along primary slash diagonal
        side = 1.0 if (cx - 200.0) * 0.65 + (cy - 150.0) * 0.75 >= 0 else -1.0
        slip_x = side * rng.uniform(2.5, 5.8)
        slip_y = side * rng.uniform(1.8, 4.2)

        # Unclipped physical scatter + gravity drop into open space below logo!
        rad_x = (cx - 200.0) * rng.uniform(0.55, 1.35)
        dx = rad_x + rng.uniform(-30.0, 30.0)
        dy = rng.uniform(165.0, 270.0)
        rot = rng.uniform(-220.0, 220.0)

        # Clean wave cascade right after the katana flurry completes (0.28..0.48), finishing cleanly by 0.94 * --dur
        wave = ((245.0 - cy) * 0.00048) + ((cx - 85.0) * 0.00030)
        delay = max(0.28, min(0.48, 0.30 + wave + rng.uniform(0.0, 0.07)))
        dur = rng.uniform(0.36, 0.45)

        css_rules.append(
            f"  .ks-{i} {{ --sx:{slip_x:.1f}px; --sy:{slip_y:.1f}px; --dx:{dx:.1f}px; --dy:{dy:.1f}px; --rot:{rot:.1f}deg; "
            f"transform-origin:{cx:.1f}px {cy:.1f}px; "
            f"animation: bladeShard calc(var(--dur)*{dur:.3f}) cubic-bezier(0.52,0.04,0.84,0.22) calc(var(--dur)*{delay:.3f}) forwards; }}"
        )
        # Wrap each shard in its own clipped-at-rest wrapper OR use individual clip-path on inner polygon
        # Trick: outer <g class="ks-i"> moves UNCLIPPED, inner <polygon clip-path="url(#sn-mark-clip)">
        # keeps exact curved logo edges while flying freely outside the logo silhouette!
        shard_els.append(
            f'    <g class="kshard ks-{i}"><polygon points="{pts}" fill="{col}" stroke="#431407" stroke-width="0.65" clip-path="url(#sn-mark-clip)" /></g>'
        )

    # Tapered razor katana slash arcs (flash rapidly 0.04..0.30 of --dur)
    flash_css: list[str] = []
    flash_els: list[str] = []
    for idx, (x1, y1, x2, y2) in enumerate(flashes):
        f_delay = 0.04 + idx * 0.032
        mx, my = (x1 + x2) * 0.5, (y1 + y2) * 0.5
        ang = math.degrees(math.atan2(y2 - y1, x2 - x1))
        outer_d = tapered_slash_path(x1, y1, x2, y2, 4.4)
        inner_d = tapered_slash_path(x1, y1, x2, y2, 1.8)
        flash_css.append(
            f"  .sl-{idx} {{ transform-origin:{mx:.1f}px {my:.1f}px; --ang:{ang:.1f}deg; "
            f"animation: katanaArc calc(var(--dur)*0.15) cubic-bezier(0.16,1,0.3,1) calc(var(--dur)*{f_delay:.3f}) forwards; }}"
        )
        flash_els.append(f'    <path class="sl-glow sl-{idx}" d="{outer_d}" fill="#62D84E" opacity="0" />')
        flash_els.append(f'    <path class="sl-core sl-{idx}" d="{inner_d}" fill="#ffffff" opacity="0" />')

    # Flying metallic sparks
    spark_css: list[str] = []
    spark_els: list[str] = []
    for s in range(36):
        sx = rng.uniform(95.0, 305.0)
        sy = rng.uniform(55.0, 235.0)
        sdx = rng.uniform(-95.0, 95.0)
        sdy = rng.uniform(-55.0, 120.0)
        sd = rng.uniform(0.08, 0.36)
        sr = rng.uniform(1.0, 2.3)
        scol = "#ffffff" if s % 3 != 0 else "#62D84E"
        spark_css.append(
            f"  .sp-{s} {{ --dx:{sdx:.1f}px; --dy:{sdy:.1f}px; "
            f"animation: sparkFly calc(var(--dur)*0.34) ease-out calc(var(--dur)*{sd:.3f}) forwards; }}"
        )
        spark_els.append(
            f'    <circle class="spark sp-{s}" cx="{sx:.1f}" cy="{sy:.1f}" r="{sr:.1f}" fill="{scol}" opacity="0" />'
        )

    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 420" width="800" height="840" overflow="visible" role="img" aria-label="ServiceNow logo sliced by katana slashes shedding {len(shards)} rust shards">
  <title>Rust Bladius Katana-Slash Rust Shed Study v2 ({len(shards)} Shards)</title>
  <defs>
    <clipPath id="sn-mark-clip" clipPathUnits="userSpaceOnUse">
      <path d="{SN_PATH_D}" transform="{SN_TRANSFORM}" />
    </clipPath>
    <linearGradient id="solid-rust-grad" x1="15%" y1="10%" x2="85%" y2="90%">
      <stop offset="0%" stop-color="#9a3412" />
      <stop offset="48%" stop-color="#7c2d12" />
      <stop offset="100%" stop-color="#6c240e" />
    </linearGradient>
    <linearGradient id="sheen-grad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0" />
      <stop offset="45%" stop-color="#ffffff" stop-opacity="0.55" />
      <stop offset="55%" stop-color="#ffffff" stop-opacity="0.55" />
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0" />
    </linearGradient>
    <filter id="oxide-grain" filterUnits="userSpaceOnUse" x="60" y="20" width="280" height="260">
      <feTurbulence type="fractalNoise" baseFrequency="0.13" numOctaves="3" seed="29" result="noise" />
      <feColorMatrix type="matrix" in="noise" result="grain" values="
        0.50 0    0    0 0.22
        0.18 0    0    0 0.04
        0.04 0    0    0 0.01
        0    0    0    0.45 0.42" />
      <feComposite in="grain" in2="SourceGraphic" operator="in" result="clipped" />
      <feBlend in="SourceGraphic" in2="clipped" mode="multiply" />
    </filter>
    <filter id="oxide-grain-fall" filterUnits="userSpaceOnUse" x="-140" y="-40" width="680" height="660">
      <feTurbulence type="fractalNoise" baseFrequency="0.13" numOctaves="3" seed="29" result="noise" />
      <feColorMatrix type="matrix" in="noise" result="grain" values="
        0.50 0    0    0 0.22
        0.18 0    0    0 0.04
        0.04 0    0    0 0.01
        0    0    0    0.45 0.42" />
      <feComposite in="grain" in2="SourceGraphic" operator="in" result="clipped" />
      <feBlend in="SourceGraphic" in2="clipped" mode="multiply" />
    </filter>
    <filter id="slash-blur" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="2.4" />
    </filter>
  </defs>

  <style>
    :root {{ --dur: 1.50s; }}
    .kshard, .spark, .sheen-bar {{ will-change: transform, opacity; }}

    /* Solid rusted crust covers the logo cleanly at t=0, vanishing the instant slashes land */
    @keyframes coverDrop {{
      0%, 16% {{ opacity: 1; }}
      22%, 100% {{ opacity: 0; }}
    }}
    .solid-cover {{
      animation: coverDrop var(--dur) linear 0s forwards;
    }}

    /* Shards are hidden behind solid cover, then slip along blade cut, hold briefly, and scatter/fall */
    @keyframes bladeShard {{
      0%   {{ transform: translate(0px, 0px) rotate(0deg) scale(1); opacity: 1; }}
      16%  {{ transform: translate(var(--sx), var(--sy)) rotate(0deg) scale(0.985); opacity: 1; }}
      28%  {{ transform: translate(var(--sx), var(--sy)) rotate(calc(var(--rot) * 0.04)) scale(0.97); opacity: 1; }}
      78%  {{ opacity: 0.90; }}
      100% {{ transform: translate(var(--dx), var(--dy)) rotate(var(--rot)) scale(0.45); opacity: 0; }}
    }}

    /* Tapered katana arc flashes across and dissolves cleanly */
    @keyframes katanaArc {{
      0%   {{ opacity: 0; transform: scale(0.35); }}
      25%  {{ opacity: 1; transform: scale(1.03); }}
      70%  {{ opacity: 0.85; transform: scale(1.0); }}
      100% {{ opacity: 0; transform: scale(0.92); }}
    }}

    @keyframes sparkFly {{
      0%   {{ transform: translate(0px, 0px) scale(1); opacity: 0; }}
      18%  {{ opacity: 1; }}
      100% {{ transform: translate(var(--dx), var(--dy)) scale(0.15); opacity: 0; }}
    }}

    @keyframes sheenSweep {{
      0%   {{ transform: translateX(-250px); opacity: 0; }}
      25%  {{ opacity: 1; }}
      100% {{ transform: translateX(250px); opacity: 0; }}
    }}
    .sheen-bar {{
      opacity: 0;
      animation: sheenSweep calc(var(--dur) * 0.30) ease-out calc(var(--dur) * 0.70) forwards;
    }}

{chr(10).join(css_rules)}
{chr(10).join(flash_css)}
{chr(10).join(spark_css)}
  </style>

  <!-- 1. Clean Wasabi green ServiceNow mark revealed underneath -->
  <g id="clean-mark">
    <path d="{SN_PATH_D}" transform="{SN_TRANSFORM}" fill="#62D84E" />
    <g clip-path="url(#sn-mark-clip)">
      <rect class="sheen-bar" x="150" y="10" width="90" height="300" fill="url(#sheen-grad)" transform="skewX(-22)" />
    </g>
  </g>

  <!-- 2. ~115 razor-cut rust shards with wide-open filter box so confetti falls freely over text -->
  <g id="rust-shards" filter="url(#oxide-grain-fall)">
{chr(10).join(shard_els)}
  </g>

  <!-- 3. Solid rust cover at t=0 wrapped in <g> so oxide-grain runs in viewBox space (crisp texture, zero smudge) -->
  <g class="solid-cover" filter="url(#oxide-grain)">
    <path d="{SN_PATH_D}" transform="{SN_TRANSFORM}" fill="url(#solid-rust-grad)" />
  </g>

  <!-- 4. Tapered samurai katana flash arcs + steel sparks (no feGaussianBlur GPU dot artifact) -->
  <g id="katana-flashes" fill-opacity="0.48">
{chr(10).join(e for e in flash_els if 'sl-glow' in e)}
  </g>
  <g id="katana-cores">
{chr(10).join(e for e in flash_els if 'sl-core' in e)}
  </g>
  <g id="steel-sparks">
{chr(10).join(spark_els)}
  </g>
</svg>
"""
    print(f"Generated {len(shards)} irregular katana-cut rust shards + {len(flashes)} tapered blade arcs.")
    return svg


def build_preview_html(svg_text: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Rust Bladius — Samurai Blade Slash Study</title>
<style>
  * {{ box-sizing: border-box; }}
  body {{
    margin: 0; min-height: 100vh;
    background: radial-gradient(circle at 50% 42%, #f4f3f0 0%, #edecea 58%, #e3e2de 100%);
    color: #032D42;
    font-family: "ServiceNow Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 24px;
  }}
  .stage {{
    width: 460px; height: 480px;
    display: flex; align-items: center; justify-content: center;
    filter: drop-shadow(0 16px 32px rgba(22, 25, 28, 0.10));
  }}
  .stage svg {{ width: 440px; height: 460px; }}
  .controls {{
    display: flex; flex-wrap: wrap; gap: 10px; align-items: center;
    margin-top: 12px; background: #ffffff; border: 1px solid #d5d4cf;
    border-radius: 10px; padding: 10px 16px;
    box-shadow: 0 6px 18px rgba(3, 45, 66, 0.08);
  }}
  button {{
    border: 1px solid #032D42; background: #032D42; color: #ffffff;
    border-radius: 6px; padding: 7px 14px; font-weight: 600; font-size: 13px; cursor: pointer;
  }}
  button.sec {{ background: #ffffff; color: #032D42; border-color: #cbd5e1; }}
  label {{ font-size: 13px; font-weight: 600; display: inline-flex; align-items: center; gap: 6px; }}
  input[type="range"] {{ width: 180px; accent-color: #1f8f77; }}
  .meta {{ font-size: 13px; color: #55595c; margin-top: 10px; }}
</style>
</head>
<body>
  <div class="stage" id="stage">{svg_text}</div>
  <div class="controls">
    <button type="button" id="replayBtn">Replay (1.5s)</button>
    <button type="button" class="sec" id="slowBtn">Slow-Mo (2.5s)</button>
    <label>Scrub <input id="scrub" type="range" min="0" max="1500" value="0" /></label>
    <span id="timeLbl" style="font-family:monospace;font-size:12px;">0.00s</span>
  </div>
  <div class="meta">Rust Bladius Katana-Slash Study v2 — pure SVG + CSS animations (unclipped falling shards)</div>
  <script>
    const stage = document.getElementById('stage');
    const origSvg = stage.innerHTML;
    const scrub = document.getElementById('scrub');
    const timeLbl = document.getElementById('timeLbl');

    function play(durSec) {{
      stage.innerHTML = origSvg.replace('--dur: 1.50s;', `--dur: ${{durSec.toFixed(2)}}s;`);
      scrub.max = Math.round(durSec * 1000);
      scrub.value = 0;
      timeLbl.textContent = '0.00s';
    }}
    document.getElementById('replayBtn').onclick = () => play(1.5);
    document.getElementById('slowBtn').onclick = () => play(2.5);
    scrub.oninput = () => {{
      const ms = Number(scrub.value);
      timeLbl.textContent = (ms / 1000).toFixed(2) + 's';
      stage.querySelectorAll('*').forEach(el => {{
        el.getAnimations().forEach(a => {{ a.pause(); a.currentTime = ms; }});
      }});
    }};
  </script>
</body>
</html>
"""


def main() -> None:
    svg_text = build_svg()
    OUT_SVG.write_text(svg_text, encoding="utf-8")
    OUT_HTML.write_text(build_preview_html(svg_text), encoding="utf-8")
    print(f"Wrote {OUT_SVG} ({len(svg_text)/1024:.1f} KB) and {OUT_HTML}")


if __name__ == "__main__":
    main()
