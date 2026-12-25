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

## UBUNTU LINUX (22.04 OR NEWER, 64-BIT INTEL/AMD)

### Option A: Install the .deb (recommended)

1. **Download the package.** Sign in to GitHub, open the
   [Actions page](https://github.com/ntaiko/img-to-svg/actions/workflows/build.yml),
   open the latest successful run, and download the `img-to-svg-ubuntu-22.04`
   artifact.

2. **Unzip and install it:**
   ```bash
   cd ~/Downloads
   sudo apt update
   sudo apt install -y unzip python3 python3-venv
   unzip img-to-svg-ubuntu-22.04.zip -d img-to-svg
   sudo apt install -y ./img-to-svg/deb/*.deb
   ```

3. **Install the Python engine's dependencies** (needed once; without them the
   app opens but cannot convert images):
   ```bash
   sudo python3 -m venv /usr/lib/img-to-svg/_up_/.venv
   sudo /usr/lib/img-to-svg/_up_/.venv/bin/pip install vtracer==0.6.15 pillow svgwrite
   ```

4. **Start the app.** Open **img-to-svg** from the applications menu, or run:
   ```bash
   app
   ```

To uninstall:
```bash
sudo apt remove img-to-svg
sudo rm -rf /usr/lib/img-to-svg
```

### Option B: Run from source

1. **Install the system packages:**
   ```bash
   sudo apt update
   sudo apt install -y git curl wget file build-essential python3 python3-venv \
     libwebkit2gtk-4.1-dev libxdo-dev libssl-dev \
     libayatana-appindicator3-dev librsvg2-dev
   ```

2. **Install Rust** (1.90 or newer):
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   . "$HOME/.cargo/env"
   ```

3. **Install Node.js 22** or newer from [nodejs.org](https://nodejs.org/en/download).
   Ubuntu's own `nodejs` package may be too old. Check with `node -v`.

4. **Get the code and its dependencies:**
   ```bash
   git clone https://github.com/ntaiko/img-to-svg.git
   cd img-to-svg
   npm ci
   python3 -m venv .venv
   .venv/bin/pip install -r requirements.txt
   ```

5. **Start the app:**
   ```bash
   npm run tauri dev
   ```

---

## QUICK START (WINDOWS)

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
