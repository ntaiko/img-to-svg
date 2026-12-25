# IMG-TO-SVG // MONOCHROME ASCII STUDIO

```
+========================================================================================================+
|  ___ __  __  ____      _____ ___    ______     ______      ______ _____ _   _ ____ ___ ___             |
| |_ _|  \/  |/ ___|    |_   _/ _ \  / ___\ \   / / ___|    / / ___|_   _| | | |  _ \_ _/ _ \            |
|  | || |\/| | |  _ _____ | || | | | \___ \\ \ / / |  _    / /\___ \ | | | | | | | | | | | | |           |
|  | || |  | | |_| |_____|| || |_| |  ___) |\ V /| |_| |  / /  ___) || | | |_| | |_| | | |_| |           |
| |___|_|  |_|\____|      |_| \___/  |____/  \_/  \____| /_/  |____/ |_|  \___/|____/___|___/            |
|                                                                                                        |
|  >> DESKTOP VECTORIZER // MONOCHROME ASCII EDITION // NO EMOJIS                                       |
+========================================================================================================+
```

A desktop application built with **Tauri 2**, **Rust**, and a **Python Virtual Environment (`.venv`)** that converts raster images (PNG, JPG, WEBP, BMP, GIF) into scalable vector graphics (SVG).

---

## FEATURES & DESIGN SPECIFICATIONS

- **Monochrome Black & White ASCII Theme**:
  - High-contrast pure `#000000` & `#FFFFFF` styling.
  - Authentic ASCII box borders, headers, and bracket buttons (`[ ]`, `[*]`, `[X]`).
  - Zero emojis anywhere in the interface or output.
- **Conversion Engines**:
  1. **ASCII Art Vector SVG**: Maps pixel luminance to monospace ASCII characters (`@%#*+=-:. ` or custom charsets) placed inside vector `<text>` elements in an SVG.
  2. **B&W Threshold Vector**: High-contrast silhouette vectorization using `vtracer` with adjustable threshold slider (0-255).
  3. **Dithered Retro Vector**: Floyd-Steinberg 1-bit dithering vectorized into crisp paths for vintage newspaper / retro computing aesthetic.
  4. **Contour Line Art Vector**: Edge detection filter converted into vector outlines.
  5. **Smooth Vector**: Multi-tone vector curves with denoising (speckle filter).
- **Interactive SVG Viewport**:
  - Pan, zoom in (`[+]`), zoom out (`[-]`), reset zoom (`[0]`).
  - Dark / Light background toggle (`[*]`).
  - Live SVG XML source code inspector.
  - Real-time vector metrics (path count, byte size, dimensions, execution time).
  - One-click SVG file download and clipboard copy.

---

## ARCHITECTURE

- **Frontend**: HTML5, CSS3, Vanilla JS / Vite.
- **Tauri Core (Rust)**:
  - Spawns and manages the Python engine located in `.venv`.
  - Exposes IPC commands: `convert_image`, `get_system_status`, `save_svg_file`.
- **Python Engine (`processor.py`)**:
  - Runs in project virtual environment (`.venv`).
  - Dependencies: `vtracer`, `pillow`, `svgwrite`.

---

## QUICK START

### 1. Launch with One Click
Double click or run:
```powershell
.\run.bat
```

### 2. Manual Launch
Ensure dependencies are installed in `.venv`:
```powershell
# Activate or check venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

# Start Tauri development desktop app
npm run tauri dev
```

### 3. Build Production Executable
```powershell
npm run tauri build
```
The compiled `.exe` will be located in `src-tauri/target/release/`.
