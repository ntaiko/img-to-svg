from PIL import Image, ImageDraw, ImageFont
import math

def create_ascii_icon(output_path="app-icon.png", size=1024):
    # Create image with transparent background
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    # Rounded rectangle background
    corner_radius = 180
    margin = 40
    draw.rounded_rectangle(
        [(margin, margin), (size - margin, size - margin)],
        radius=corner_radius,
        fill=(12, 12, 12, 255),
        outline=(255, 255, 255, 255),
        width=8
    )

    # Inner subtle border
    draw.rounded_rectangle(
        [(margin + 24, margin + 24), (size - margin - 24, size - margin - 24)],
        radius=corner_radius - 20,
        outline=(50, 50, 50, 255),
        width=2
    )

    # Grid of characters
    cols = 38
    rows = 34
    
    inner_w = size - 2 * (margin + 48)
    inner_h = size - 2 * (margin + 48)
    
    char_w = inner_w / cols
    char_h = inner_h / rows
    
    font_size = int(char_h * 1.08)
    try:
        font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", font_size)
    except:
        font = ImageFont.load_default()

    # Monospaced ASCII ramp (dark to bright)
    ascii_ramp = " .:-=+*#%@"
    
    cx = (cols - 1) / 2.0
    cy = (rows - 1) / 2.0 - 0.5
    radius = 12.0

    # Center banner
    banner_rows = {
        int(cy - 1): "[ IMG -> SVG ]",
        int(cy + 1): ".: VECTOR :."
    }

    start_x = margin + 48
    start_y = margin + 48

    for r in range(rows):
        is_banner = r in banner_rows
        banner_text = banner_rows.get(r, "")
        banner_start_col = int(cx - len(banner_text) / 2) if is_banner else -999

        for c in range(cols):
            # Check if this cell is part of banner
            if is_banner and banner_start_col <= c < banner_start_col + len(banner_text):
                ch = banner_text[c - banner_start_col]
                color = (255, 255, 255, 255)
                is_bold_banner = True
            else:
                is_bold_banner = False
                # Calculate distance from center normalized
                dx = (c - cx) * 0.95
                dy = (r - cy) * 1.15
                dist_sq = dx*dx + dy*dy
                
                if dist_sq < radius * radius:
                    dz = math.sqrt(radius * radius - dist_sq)
                    nx = dx / radius
                    ny = dy / radius
                    nz = dz / radius
                    
                    # Light direction
                    lx, ly, lz = -0.45, -0.55, 0.70
                    length = math.sqrt(lx*lx + ly*ly + lz*lz)
                    lx, ly, lz = lx/length, ly/length, lz/length
                    
                    diffuse = max(0.0, nx*lx + ny*ly + nz*lz)
                    spec = math.pow(max(0.0, nz * 0.7 + diffuse * 0.3), 8) * 0.4
                    lum = min(1.0, diffuse * 0.85 + 0.15 + spec)

                    ramp_idx = int(lum * (len(ascii_ramp) - 1))
                    ch = ascii_ramp[ramp_idx]
                    
                    intensity = int(140 + lum * 115)
                    color = (intensity, intensity, intensity, 255)
                else:
                    # Outer decorative ASCII corners & accents
                    if (r == 0 or r == rows - 1) and (c == 0 or c == cols - 1):
                        ch = "+"
                        color = (120, 120, 120, 255)
                    elif (r == 0 or r == rows - 1) and (1 <= c <= cols - 2):
                        ch = "-"
                        color = (70, 70, 70, 255)
                    elif (c == 0 or c == cols - 1) and (1 <= r <= rows - 2):
                        ch = "|"
                        color = (70, 70, 70, 255)
                    elif (c % 5 == 0 and r % 5 == 0) and abs(c - cx) + abs(r - cy) < 22:
                        ch = "."
                        color = (50, 50, 50, 255)
                    else:
                        ch = " "
                        color = (0, 0, 0, 0)

            if ch != " ":
                px = start_x + c * char_w
                py = start_y + r * char_h
                if is_bold_banner:
                    # Draw a crisp black background box behind banner text for readability
                    draw.rectangle(
                        [(px - 1, py), (px + char_w + 1, py + char_h)],
                        fill=(10, 10, 10, 240)
                    )
                    draw.text((px, py), ch, font=font, fill=color)
                else:
                    draw.text((px, py), ch, font=font, fill=color)

    img.save(output_path, "PNG")
    print(f"[OK] Generated {output_path} ({size}x{size})")

if __name__ == "__main__":
    create_ascii_icon()

