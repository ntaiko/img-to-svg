"""
processor.py - High-Fidelity Image to SVG Vector Engine
Supports:
1. B&W Vector Paths (High-precision silhouette with anti-aliasing super-sampling & Otsu threshold)
2. ASCII Art Vector SVG (monospace character grid with alpha transparency awareness)
3. Dithered Monochrome Vector (Floyd-Steinberg 1-bit with alpha isolation)
4. Contour Line Art (True edge outline without border bounding artifacts)
5. Multi-level Smooth Vector (Multi-tone curves with clean background compositing)
"""

import sys
import os
import re
import json
import argparse
import base64
from io import BytesIO
from PIL import Image, ImageOps, ImageFilter
import vtracer


def ensure_svg_viewbox(svg_content: str) -> str:
    """
    Ensures the SVG root element has a valid viewBox attribute.
    vtracer outputs width='W' and height='H' without a viewBox. When displayed in
    webviews/browsers with CSS max-width, an SVG without a viewBox cannot scale
    its internal coordinate system and clips any artwork beyond the container width,
    causing wider images (like rifles, cars, banners) to appear cut in half.
    """
    if not svg_content:
        return svg_content
    match = re.search(r'<svg\b([^>]*)>', svg_content, re.IGNORECASE)
    if not match:
        return svg_content
        
    attrs = match.group(1)
    if "viewBox" in attrs or "viewbox" in attrs:
        return svg_content
        
    width_match = re.search(r'\bwidth="([0-9.]+)"', attrs)
    height_match = re.search(r'\bheight="([0-9.]+)"', attrs)
    
    if width_match and height_match:
        w = width_match.group(1)
        h = height_match.group(1)
        new_tag = f'<svg{attrs} viewBox="0 0 {w} {h}" preserveAspectRatio="xMidYMid meet">'
        return svg_content[:match.start()] + new_tag + svg_content[match.end():]
        
    return svg_content


ASCII_CHARSETS = {
    "standard": "@%#*+=-:. ",
    "detailed": "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
    "blocks": "█▓▒░ ",
    "binary": "01 ",
    "minimal": "#. "
}

SMOOTHNESS_PRESETS = {
    "ultra_smooth": {"corner_threshold": 35, "length_threshold": 3.0, "max_iterations": 12},
    "smooth": {"corner_threshold": 45, "length_threshold": 3.5, "max_iterations": 10},
    "balanced": {"corner_threshold": 60, "length_threshold": 4.0, "max_iterations": 10},
    "geometric": {"corner_threshold": 95, "length_threshold": 5.0, "max_iterations": 8},
}


def run_vtracer(
    in_path: str,
    out_path: str,
    colormode: str = "binary",
    hierarchical: str = "stacked",
    mode: str = "spline",
    filter_speckle: int = 4,
    color_precision: int = 6,
    layer_difference: int = 16,
    corner_threshold: int = 45,
    length_threshold: float = 3.5,
    max_iterations: int = 10,
    splice_threshold: int = 45,
    path_precision: int = 2
):
    """
    Calls vtracer.convert_image_to_svg_py strictly using positional arguments
    to ensure 100% C-ABI safety across platforms and Python versions.
    """
    vtracer.convert_image_to_svg_py(
        os.path.abspath(in_path),
        os.path.abspath(out_path),
        str(colormode),
        str(hierarchical),
        str(mode),
        int(filter_speckle),
        int(color_precision),
        int(layer_difference),
        int(corner_threshold),
        float(length_threshold),
        int(max_iterations),
        int(splice_threshold),
        int(path_precision)
    )


def calculate_otsu_threshold(gray_img: Image.Image) -> int:
    """
    Computes optimal bimodal threshold using Otsu's algorithm.
    Maximizes between-class variance of the luminance distribution.
    """
    hist = gray_img.histogram()
    total = sum(hist)
    if total == 0:
        return 128
        
    sum_all = sum(i * hist[i] for i in range(256))
    current_max = 0.0
    best_threshold = 128
    sum_b = 0
    w_b = 0
    
    for t in range(256):
        w_b += hist[t]
        if w_b == 0:
            continue
        w_f = total - w_b
        if w_f == 0:
            break
        sum_b += t * hist[t]
        m_b = sum_b / w_b
        m_f = (sum_all - sum_b) / w_f
        var_between = w_b * w_f * ((m_b - m_f) ** 2)
        if var_between > current_max:
            current_max = var_between
            best_threshold = t
            
    return max(10, min(245, best_threshold))


def prepare_image(img: Image.Image, transparency_mode: str = "auto") -> tuple:
    """
    Intelligently inspects and prepares an image, especially for transparent logos/assets.
    Returns (prepared_rgb_image, alpha_channel_or_none, has_alpha_bool, avg_foreground_luminance)
    """
    has_alpha = False
    alpha = None
    avg_lum = 128
    
    if img.mode in ("RGBA", "LA") or ("transparency" in img.info):
        rgba = img.convert("RGBA")
        alpha = rgba.split()[3]
        min_a, max_a = alpha.getextrema()
        if min_a < 255:
            has_alpha = True
            
            # Analyze non-transparent foreground luminance
            opaque_lums = []
            flat = rgba.get_flattened_data() if hasattr(rgba, "get_flattened_data") else rgba.getdata()
            step = max(1, len(flat) // 4000)
            for p in flat[::step]:
                if len(p) >= 4 and p[3] > 32:
                    opaque_lums.append(int(0.299 * p[0] + 0.587 * p[1] + 0.114 * p[2]))
            if opaque_lums:
                avg_lum = sum(opaque_lums) / len(opaque_lums)
                
            if transparency_mode == "alpha_mask":
                # Pure silhouette from alpha matte
                alpha_rgb = Image.merge("RGB", (alpha, alpha, alpha))
                return alpha_rgb, alpha, True, avg_lum
            elif transparency_mode == "black" or (transparency_mode == "auto" and avg_lum >= 115):
                # Light subject: composite onto solid black
                bg = Image.new("RGBA", rgba.size, (0, 0, 0, 255))
                bg.paste(rgba, (0, 0), rgba)
                return bg.convert("RGB"), alpha, True, avg_lum
            else:
                # Dark subject or explicit white: composite onto solid white
                bg = Image.new("RGBA", rgba.size, (255, 255, 255, 255))
                bg.paste(rgba, (0, 0), rgba)
                return bg.convert("RGB"), alpha, True, avg_lum
                
    return img.convert("RGB"), None, False, avg_lum


def image_to_ascii_svg(
    img: Image.Image,
    cols: int = 100,
    charset_name: str = "standard",
    invert: bool = False,
    bg_color: str = "#000000",
    fg_color: str = "#FFFFFF",
    transparency_mode: str = "auto"
) -> str:
    """
    Converts an image into an SVG consisting of ASCII characters.
    Transparent pixels are properly preserved as spaces rather than noise.
    """
    chars = ASCII_CHARSETS.get(charset_name, ASCII_CHARSETS["standard"])
    if invert:
        chars = chars[::-1]
    
    orig_w, orig_h = img.size
    aspect = orig_h / orig_w
    font_aspect = 0.55
    rows = max(1, int(cols * aspect * font_aspect))
    
    # Handle alpha
    has_alpha = False
    alpha_mask = None
    if img.mode in ("RGBA", "LA") or ("transparency" in img.info):
        rgba = img.convert("RGBA")
        a = rgba.split()[3]
        if a.getextrema()[0] < 255:
            has_alpha = True
            alpha_mask = a.resize((cols, rows), Image.Resampling.BILINEAR)
            
    prep_img, _, _, _ = prepare_image(img, transparency_mode)
    gray = prep_img.convert("L").resize((cols, rows), Image.Resampling.LANCZOS)
    pixels = gray.load()
    alpha_pixels = alpha_mask.load() if has_alpha and alpha_mask else None
    
    char_len = len(chars)
    lines = []
    
    for r in range(rows):
        line_chars = []
        for c in range(cols):
            if alpha_pixels and alpha_pixels[c, r] < 40:
                line_chars.append(" ")
            else:
                val = pixels[c, r]
                char_idx = int((val / 255) * (char_len - 1))
                line_chars.append(chars[char_idx])
        lines.append("".join(line_chars))
        
    font_size = 12
    char_width = font_size * 0.60
    line_height = font_size * 1.15
    svg_width = int(cols * char_width + 20)
    svg_height = int(rows * line_height + 20)
    
    svg_parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="0 0 {svg_width} {svg_height}" width="{svg_width}" height="{svg_height}">',
        f'  <rect width="100%" height="100%" fill="{bg_color}"/>',
        f'  <style>',
        f'    .ascii-text {{ font-family: ui-monospace, "Cascadia Code", "Courier New", Courier, monospace; font-size: {font_size}px; fill: {fg_color}; white-space: pre; font-weight: bold; letter-spacing: 0; }}',
        f'  </style>',
        f'  <g class="ascii-text" xml:space="preserve">'
    ]
    
    for i, line in enumerate(lines):
        y = 20 + i * line_height
        escaped_line = (
            line.replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace('"', "&quot;")
            .replace(" ", "&#160;")
        )
        svg_parts.append(f'    <text x="10" y="{y:.1f}" xml:space="preserve">{escaped_line}</text>')
        
    svg_parts.append('  </g>')
    svg_parts.append('</svg>')
    
    return "\n".join(svg_parts)


def image_to_bw_vector(
    img: Image.Image,
    threshold: int = 128,
    auto_threshold: bool = False,
    invert: bool = False,
    filter_speckle: int = 4,
    smoothness: str = "smooth",
    transparency_mode: str = "auto"
) -> tuple:
    """
    Converts image to silky-smooth high-contrast vector paths via:
    1. Alpha-aware compositing or pure alpha mask silhouette
    2. Optional Otsu automatic thresholding
    3. 2x Lanczos super-sampling + edge anti-aliasing pre-filtering
    4. Spline curve fitting with corner and length threshold tuning
    """
    prep_img, alpha, has_alpha, avg_lum = prepare_image(img, transparency_mode)
    gray = prep_img.convert("L")
    
    # If pure alpha mask requested and alpha is present:
    if transparency_mode == "alpha_mask" and has_alpha and alpha:
        gray = alpha
        
    # Auto threshold if requested or invalid
    effective_threshold = threshold
    if auto_threshold or threshold <= 0:
        effective_threshold = calculate_otsu_threshold(gray)
        
    if invert:
        gray = ImageOps.invert(gray)
        
    # Super-sampling anti-aliasing:
    # Upscale 2x using Lanczos if reasonable resolution to eliminate 1px staircase jaggies
    w, h = gray.size
    scale_factor = 2 if max(w, h) <= 1200 else 1
    if scale_factor > 1:
        upscaled = gray.resize((w * scale_factor, h * scale_factor), Image.Resampling.LANCZOS)
    else:
        upscaled = gray
        
    # Slight Gaussian anti-aliasing to smooth edge staircases before thresholding
    blur_radius = 0.7 if scale_factor > 1 else 0.5
    blurred = upscaled.filter(ImageFilter.GaussianBlur(radius=blur_radius))
    bw = blurred.point(lambda p: 255 if p > effective_threshold else 0).convert("RGB")
    
    preset = SMOOTHNESS_PRESETS.get(smoothness, SMOOTHNESS_PRESETS["smooth"])
    
    temp_in = os.path.abspath(f"_temp_in_bw_{os.getpid()}.png")
    temp_out = os.path.abspath(f"_temp_out_bw_{os.getpid()}.svg")
    
    try:
        bw.save(temp_in)
        run_vtracer(
            temp_in,
            temp_out,
            colormode="binary",
            hierarchical="stacked",
            mode="spline",
            filter_speckle=filter_speckle,
            corner_threshold=preset["corner_threshold"],
            length_threshold=preset["length_threshold"],
            max_iterations=preset["max_iterations"],
            splice_threshold=45,
            path_precision=2
        )
        with open(temp_out, "r", encoding="utf-8") as f:
            svg_content = f.read()
        return svg_content, effective_threshold
    finally:
        for f in (temp_in, temp_out):
            if os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass


def image_to_dither_vector(
    img: Image.Image,
    invert: bool = False,
    filter_speckle: int = 2,
    transparency_mode: str = "auto"
) -> str:
    """
    Applies Floyd-Steinberg dithering for retro newspaper / 1-bit aesthetic.
    Safely eliminates transparent background noise to prevent multi-megabyte dot explosions.
    """
    prep_img, alpha, has_alpha, _ = prepare_image(img, transparency_mode)
    gray = prep_img.convert("L")
    if invert:
        gray = ImageOps.invert(gray)
        
    dithered = gray.convert("1", dither=Image.Dither.FLOYDSTEINBERG).convert("RGB")
    
    # If transparent, mask out the background so only the foreground has dither
    if has_alpha and alpha:
        bg_color = (255, 255, 255) if invert else (0, 0, 0)
        clean_bg = Image.new("RGB", img.size, bg_color)
        dithered = Image.composite(dithered, clean_bg, alpha)
        
    temp_in = os.path.abspath(f"_temp_in_dither_{os.getpid()}.png")
    temp_out = os.path.abspath(f"_temp_out_dither_{os.getpid()}.svg")
    
    try:
        dithered.save(temp_in)
        run_vtracer(
            temp_in,
            temp_out,
            colormode="binary",
            hierarchical="stacked",
            mode="spline",
            filter_speckle=filter_speckle,
            corner_threshold=80,
            length_threshold=2.0
        )
        with open(temp_out, "r", encoding="utf-8") as f:
            svg_content = f.read()
        return svg_content
    finally:
        for f in (temp_in, temp_out):
            if os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass


def image_to_edge_vector(
    img: Image.Image,
    filter_speckle: int = 2,
    transparency_mode: str = "auto",
    smoothness: str = "smooth"
) -> str:
    """
    Detects subject contours without creating rectangular frame artifacts from transparency.
    """
    prep_img, alpha, has_alpha, _ = prepare_image(img, transparency_mode)
    gray = prep_img.convert("L")
    
    # Pre-blur slightly to avoid micro-noise
    smooth_gray = gray.filter(ImageFilter.GaussianBlur(radius=0.8))
    edges = smooth_gray.filter(ImageFilter.FIND_EDGES)
    
    # Invert and threshold edges
    edge_bin = ImageOps.invert(edges).point(lambda p: 255 if p > 210 else 0).convert("RGB")
    
    preset = SMOOTHNESS_PRESETS.get(smoothness, SMOOTHNESS_PRESETS["smooth"])
    temp_in = os.path.abspath(f"_temp_in_edge_{os.getpid()}.png")
    temp_out = os.path.abspath(f"_temp_out_edge_{os.getpid()}.svg")
    
    try:
        edge_bin.save(temp_in)
        run_vtracer(
            temp_in,
            temp_out,
            colormode="binary",
            hierarchical="stacked",
            mode="spline",
            filter_speckle=filter_speckle,
            corner_threshold=preset["corner_threshold"],
            length_threshold=preset["length_threshold"]
        )
        with open(temp_out, "r", encoding="utf-8") as f:
            svg_content = f.read()
        return svg_content
    finally:
        for f in (temp_in, temp_out):
            if os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass


def image_to_smooth_vector(
    img: Image.Image,
    filter_speckle: int = 4,
    color_precision: int = 6,
    transparency_mode: str = "auto",
    smoothness: str = "smooth"
) -> str:
    """
    Smooth multi-color vectorization with clean transparency handling.
    """
    prep_img, _, _, _ = prepare_image(img, transparency_mode)
    
    preset = SMOOTHNESS_PRESETS.get(smoothness, SMOOTHNESS_PRESETS["smooth"])
    temp_in = os.path.abspath(f"_temp_in_smooth_{os.getpid()}.png")
    temp_out = os.path.abspath(f"_temp_out_smooth_{os.getpid()}.svg")
    
    try:
        prep_img.save(temp_in)
        run_vtracer(
            temp_in,
            temp_out,
            colormode="color",
            hierarchical="stacked",
            mode="spline",
            filter_speckle=filter_speckle,
            color_precision=color_precision,
            corner_threshold=preset["corner_threshold"],
            length_threshold=preset["length_threshold"]
        )
        with open(temp_out, "r", encoding="utf-8") as f:
            svg_content = f.read()
        return svg_content
    finally:
        for f in (temp_in, temp_out):
            if os.path.exists(f):
                try:
                    os.remove(f)
                except Exception:
                    pass


def process(params: dict) -> dict:
    mode = params.get("mode", "bw")
    input_b64 = params.get("image_base64", "")
    input_path = params.get("input_path", "")
    
    if input_b64:
        if "," in input_b64:
            input_b64 = input_b64.split(",", 1)[1]
        img_bytes = base64.b64decode(input_b64)
        img = Image.open(BytesIO(img_bytes))
    elif input_path and os.path.exists(input_path):
        img = Image.open(input_path)
    else:
        return {"success": False, "error": "No image input provided"}
        
    orig_w, orig_h = img.size
    
    # Just calculate threshold query action
    if params.get("action") == "get_otsu_threshold":
        prep, _, has_a, avg_l = prepare_image(img, params.get("transparency_mode", "auto"))
        t = calculate_otsu_threshold(prep.convert("L"))
        return {
            "success": True,
            "threshold": t,
            "has_alpha": has_a,
            "avg_luminance": round(avg_l, 1)
        }
    
    max_dim = 1600
    if orig_w > max_dim or orig_h > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
        
    invert = params.get("invert", False)
    threshold = int(params.get("threshold", 128))
    auto_threshold = bool(params.get("auto_threshold", False))
    cols = int(params.get("ascii_cols", 100))
    charset = params.get("ascii_charset", "standard")
    filter_speckle = int(params.get("filter_speckle", 4))
    smoothness = params.get("smoothness", "smooth")
    transparency_mode = params.get("transparency_mode", "auto")
    color_precision = int(params.get("color_precision", 6))
    
    used_threshold = threshold
    
    if mode == "ascii":
        svg_str = image_to_ascii_svg(
            img, 
            cols=cols, 
            charset_name=charset, 
            invert=invert,
            bg_color="#000000" if not invert else "#FFFFFF",
            fg_color="#FFFFFF" if not invert else "#000000",
            transparency_mode=transparency_mode
        )
    elif mode == "bw":
        svg_str, used_threshold = image_to_bw_vector(
            img, 
            threshold=threshold, 
            auto_threshold=auto_threshold,
            invert=invert, 
            filter_speckle=filter_speckle,
            smoothness=smoothness,
            transparency_mode=transparency_mode
        )
    elif mode == "dither":
        svg_str = image_to_dither_vector(
            img, 
            invert=invert, 
            filter_speckle=filter_speckle,
            transparency_mode=transparency_mode
        )
    elif mode == "edge":
        svg_str = image_to_edge_vector(
            img, 
            filter_speckle=filter_speckle,
            transparency_mode=transparency_mode,
            smoothness=smoothness
        )
    elif mode == "vector":
        svg_str = image_to_smooth_vector(
            img, 
            filter_speckle=filter_speckle,
            color_precision=color_precision,
            transparency_mode=transparency_mode,
            smoothness=smoothness
        )
        svg_str, used_threshold = image_to_bw_vector(
            img, 
            threshold=threshold, 
            auto_threshold=auto_threshold,
            invert=invert,
            filter_speckle=filter_speckle,
            smoothness=smoothness,
            transparency_mode=transparency_mode
        )
        
    svg_str = ensure_svg_viewbox(svg_str)

    return {
        "success": True,
        "svg": svg_str,
        "orig_width": orig_w,
        "orig_height": orig_h,
        "svg_size_bytes": len(svg_str.encode("utf-8")),
        "mode": mode,
        "used_threshold": used_threshold
    }


def main():
    if len(sys.argv) > 1 and sys.argv[1] == "--json":
        raw_in = sys.stdin.read()
        try:
            params = json.loads(raw_in)
            result = process(params)
            print(json.dumps(result))
        except Exception as e:
            print(json.dumps({"success": False, "error": str(e)}))
    else:
        parser = argparse.ArgumentParser(description="High-Fidelity Image to SVG Processor")
        parser.add_argument("input", help="Path to input image")
        parser.add_argument("-o", "--output", help="Path to output SVG", default="output.svg")
        parser.add_argument("-m", "--mode", choices=["ascii", "bw", "dither", "edge", "vector"], default="bw")
        parser.add_argument("-t", "--threshold", type=int, default=128)
        parser.add_argument("--auto-threshold", action="store_true")
        parser.add_argument("-c", "--cols", type=int, default=100)
        parser.add_argument("--smoothness", choices=["ultra_smooth", "smooth", "balanced", "geometric"], default="smooth")
        parser.add_argument("--transparency", choices=["auto", "alpha_mask", "white", "black"], default="auto")
        parser.add_argument("--invert", action="store_true")
        args = parser.parse_args()
        
        params = {
            "input_path": args.input,
            "mode": args.mode,
            "threshold": args.threshold,
            "auto_threshold": args.auto_threshold,
            "ascii_cols": args.cols,
            "smoothness": args.smoothness,
            "transparency_mode": args.transparency,
            "invert": args.invert
        }
        res = process(params)
        if res.get("success"):
            with open(args.output, "w", encoding="utf-8") as f:
                f.write(res["svg"])
            print(f"Saved SVG to {args.output} ({res['svg_size_bytes']} bytes, threshold={res.get('used_threshold')})")
        else:
            print("Error:", res.get("error"))


if __name__ == "__main__":
    main()
