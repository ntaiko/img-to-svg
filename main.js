// IMG-TO-SVG // DESKTOP CLIENT LOGIC
// Pure Black & White ASCII style, no emojis.

let invoke = null;
let isTauriEnv = false;

// Attempt to load Tauri IPC
try {
  if (window.__TAURI__ && window.__TAURI__.core) {
    invoke = window.__TAURI__.core.invoke;
    isTauriEnv = true;
  }
} catch (e) {
  console.log("Not in Tauri environment, using browser mode");
}

// App State
const state = {
  currentFile: null,
  imageBase64: null,
  imageWidth: 0,
  imageHeight: 0,
  currentSvg: "",
  zoomLevel: 1.0,
  mode: "bw",
  invert: false,
  threshold: 128,
  autoThreshold: false,
  calculatedOtsuThreshold: 128,
  asciiCols: 100,
  asciiCharset: "standard",
  filterSpeckle: 4,
  smoothness: "ultra_smooth",
  transparencyMode: "auto",
  colorPrecision: 6,
  isComparingOriginal: false,
  language: localStorage.getItem("img_to_svg_lang") || "en",
  lastResult: null,
  lastElapsedMs: 0
};

// Bilingual Localization Dictionary (English & Shqip / Albanian)
const TRANSLATIONS = {
  en: {
    langBtn: "[ GJUHA: SHQIP ]",
    subtitle: "DESKTOP VECTORIZER // MONOCHROME ASCII EDITION // NO EMOJIS",
    sysOnline: "[SYS: ONLINE]",
    venvDetecting: "[VENV: DETECTING...]",
    venvActive: "[VENV: ACTIVE (.venv)]",
    venvFallback: "[VENV: FALLBACK / SYSTEM PY]",
    venvReady: "[VENV: READY]",
    engineStatus: "[ENGINE: PYTHON + VTRACER + PIL]",
    themeStatus: "[PALETTE: BLACK & WHITE]",
    panelLeft: "+--- [ 01: INPUT & CONTROLS ] --------------------------------------+",
    panelRight: "+--- [ 02: VECTOR SVG RESULT ] -----------------------------------+",
    dropPre: `+------------------------------------------+
|                                          |
|   [^] DRAG & DROP IMAGE FILE HERE        |
|       - OR CLICK TO BROWSE -             |
|                                          |
|   FORMATS: PNG, JPG, WEBP, BMP, GIF      |
+------------------------------------------+`,
    browseBtn: "[ SELECT IMAGE FILE ]",
    metaName: "FILE NAME:",
    metaRes: "RESOLUTION:",
    metaSize: "FILE SIZE:",
    metaNone: "NONE",
    sourcePreview: "// SOURCE PREVIEW:",
    noImage: "[ NO IMAGE LOADED ]",
    presetsLabel: "// USE-CASE PRESETS:",
    presetLogo: "[ LOGO / ICON ]",
    presetSmooth: "[ SMOOTH CURVES ]",
    presetContrast: "[ HIGH CONTRAST ]",
    presetDither: "[ RETRO DITHER ]",
    presetSketch: "[ LINE SKETCH ]",
    conversionMode: "+= [ CONVERSION MODE ] ==============================================+",
    modeBw: "B&W VECTOR PATHS (VTRACER SILHOUETTE)",
    modeAscii: "ASCII ART VECTOR (MONOSPACE TEXT SVG)",
    modeDither: "DITHERED RETRO (FLOYD-STEINBERG 1-BIT)",
    modeEdge: "CONTOUR LINE ART (EDGE OUTLINE)",
    modeVector: "SMOOTH VECTOR (MULTI-TONE CURVES)",
    colsLabel: "RESOLUTION (CHARS WIDE): ",
    charsetLabel: "ASCII CHARSET:",
    charsets: {
      standard: "STANDARD (@%#*+=-:. )",
      detailed: "DETAILED (70 SYMBOLS)",
      blocks: "BLOCK ELEMENTS (█▓▒░ )",
      binary: "BINARY MATRIX (01 )",
      minimal: "MINIMALIST (#. )"
    },
    thresholdLabel: "B&W THRESHOLD: ",
    autoOtsu: "[ AUTO OTSU ]",
    smoothnessLabel: "CURVE SMOOTHNESS / BEZIER FIDELITY:",
    smoothnessOpts: {
      ultra_smooth: "ULTRA-SMOOTH (LOGOS, CIRCLES & SCRIPT FONTS)",
      smooth: "SMOOTH (BALANCED SPLINES)",
      balanced: "STANDARD (BALANCED PRECISION)",
      geometric: "GEOMETRIC (SHARP / TECHNICAL CORNERS)"
    },
    transparencyLabel: "TRANSPARENCY / ALPHA HANDLING:",
    transparencyOpts: {
      auto: "AUTO (SMART SUBJECT COMPOSITING)",
      alpha_mask: "ALPHA SILHOUETTE (PURE LOGO MASK)",
      black: "COMPOSITE OVER SOLID BLACK",
      white: "COMPOSITE OVER SOLID WHITE"
    },
    colorPrecLabel: "COLOR PRECISION: ",
    speckleLabel: "SPECKLE FILTER (DENOISE): ",
    invertLabel: "INVERT POLARITY (NEGATIVE)",
    convertBtn: "[ >>> CONVERT IMAGE TO SVG <<< ]",
    tabViewport: "[ 1. SVG VIEWPORT ]",
    tabCode: "[ 2. SVG RAW SOURCE ]",
    tabStats: "[ 3. METRICS & STATS ]",
    zoomIn: "[+] ZOOM IN",
    zoomOut: "[-] ZOOM OUT",
    zoomReset: "[0] RESET ZOOM",
    toggleBg: "[*] TOGGLE BG",
    viewOrig: "[<>] VIEW ORIGINAL",
    viewSvg: "[*] VIEW SVG RESULT",
    placeholderPre: `+------------------------------------------+
|                                          |
|        [ AWAITING CONVERSION ]           |
|                                          |
|    1. SELECT OR DROP AN IMAGE            |
|    2. CHOOSE ASCII OR VECTOR MODE        |
|    3. CLICK [ CONVERT IMAGE TO SVG ]     |
|                                          |
+------------------------------------------+`,
    codeToolbar: "// SVG XML SOURCE VIEW:",
    copyXml: "[ COPY XML ]",
    xmlPlaceholder: "[ SVG XML will appear here after conversion ]",
    downloadSvg: "[ DOWNLOAD .SVG ]",
    copyClipboard: "[ COPY TO CLIPBOARD ]",
    clearAll: "[ CLEAR ALL ]",
    consoleTitle: ">>> SYSTEM LOG CONSOLE:",
    stats: {
      metric: "METRIC",
      value: "VALUE",
      status: "STATUS",
      completed: "COMPLETED",
      idle: "IDLE",
      mode: "MODE SELECTED",
      smoothness: "CURVE SMOOTHNESS",
      threshold: "THRESHOLD USED",
      transparency: "TRANSPARENCY HANDLING",
      inputRes: "INPUT RESOLUTION",
      outputSize: "OUTPUT VECTOR SIZE",
      elementCount: "XML VECTOR ELEMENT COUNT",
      polarity: "POLARITY (INVERTED)",
      engine: "ENGINE",
      time: "PROCESSING TIME",
      yes: "YES (NEGATIVE)",
      no: "NO (POSITIVE)"
    }
  },
  sq: {
    langBtn: "[ LANG: ENGLISH ]",
    subtitle: "VEKTORIZUES PËR DESKTOP // BOTIMI MONOKROM ASCII // PA EMOJI",
    sysOnline: "[SISTEMI: AKTIV]",
    venvDetecting: "[VENV: DUKE KËRKUAR...]",
    venvActive: "[VENV: AKTIV (.venv)]",
    venvFallback: "[VENV: REZERVË / SISTEMI PY]",
    venvReady: "[VENV: GATI]",
    engineStatus: "[MOTORI: PYTHON + VTRACER + PIL]",
    themeStatus: "[PALETA: BARDH E ZI]",
    panelLeft: "+--- [ 01: HYRJA DHE KONTROLLET ] ----------------------------------+",
    panelRight: "+--- [ 02: REZULTATI VEKTOR SVG ] ---------------------------------+",
    dropPre: `+------------------------------------------+
|                                          |
|   [^] TËRHIQ DHE LËSHO SKEDARIN KËTU     |
|       - OSE KLIKO PËR TË ZGJEDHUR -      |
|                                          |
|   FORMATET: PNG, JPG, WEBP, BMP, GIF     |
+------------------------------------------+`,
    browseBtn: "[ ZGJIDH SKEDARIN E FOTOS ]",
    metaName: "EMRI I SKEDARIT:",
    metaRes: "REZOLUCIONI:",
    metaSize: "MADHËSIA:",
    metaNone: "ASNJË",
    sourcePreview: "// PARAPAMJA E BURIMIT:",
    noImage: "[ ASNJË FOTO E NGARKUAR ]",
    presetsLabel: "// PARAPËRCAKTIMET:",
    presetLogo: "[ LOGO / IKONË ]",
    presetSmooth: "[ VIJA TË LËMUSHME ]",
    presetContrast: "[ KONTRAST I LARTË ]",
    presetDither: "[ RETRO DITHER ]",
    presetSketch: "[ SKICË VIJASH ]",
    conversionMode: "+= [ MËNYRA E KONVERTIMIT ] =======================================+",
    modeBw: "VIJA VEKTORE B&Z (SILUETË VTRACER)",
    modeAscii: "VEKTOR ARTI ASCII (TEKST MONOSPACE SVG)",
    modeDither: "RETRO ME PIKA (FLOYD-STEINBERG 1-BIT)",
    modeEdge: "KONTUR I VIJAVE (KORNIZË E SKAJEVE)",
    modeVector: "VEKTOR I LËMUAR (LAKORE ME SHUMË TONE)",
    colsLabel: "REZOLUCIONI (SIMBOLE NË GJERËSI): ",
    charsetLabel: "GRUPI I SIMBOLEVE ASCII:",
    charsets: {
      standard: "STANDARDE (@%#*+=-:. )",
      detailed: "E DETAJUAR (70 SIMBOLE)",
      blocks: "ELEMENTE BLLOKU (█▓▒░ )",
      binary: "MATRICË BINARE (01 )",
      minimal: "MINIMALISTE (#. )"
    },
    thresholdLabel: "PRAGU BARDH E ZI: ",
    autoOtsu: "[ OTSU AUTOMATIK ]",
    smoothnessLabel: "LËMUESHMËRIA E LAKOREVE / BEZIER:",
    smoothnessOpts: {
      ultra_smooth: "ULTRA-E LËMUAR (LOGO, RRATHË DHE FONTE KURSIVE)",
      smooth: "E LËMUAR (SPLINE TË BALANCUARA)",
      balanced: "STANDARDE (SAKTËSI E BALANCUAR)",
      geometric: "GJEOMETRIKE (CEPA TË MPREHTË / TEKNIKË)"
    },
    transparencyLabel: "MENAXHIMI I TRANSPARENCËS / ALFA:",
    transparencyOpts: {
      auto: "AUTO (PËRZIERJE INTELIGJENTE E SUBJEKTIT)",
      alpha_mask: "SILUETË ALFA (MASKË E PASTRË PËR LOGO)",
      black: "KOMPOZIM MBI TË ZEZË TË PLOTË",
      white: "KOMPOZIM MBI TË BARDHË TË PLOTË"
    },
    colorPrecLabel: "SAKTËSIA E NGJYRAVE: ",
    speckleLabel: "FILTRI I NJOLLAVE (ZBUTJE ZHURME): ",
    invertLabel: "INVERTO POLARITETIN (NEGATIV)",
    convertBtn: "[ >>> KONVERTO FOTON NË SVG <<< ]",
    tabViewport: "[ 1. HAPËSIRA SVG ]",
    tabCode: "[ 2. KODI BURIMOR SVG ]",
    tabStats: "[ 3. STATISTIKAT & MATJET ]",
    zoomIn: "[+] ZMADHO",
    zoomOut: "[-] ZVOGËLO",
    zoomReset: "[0] RILIDH ZMADHIMIN",
    toggleBg: "[*] NDRYSHO SFONDIN",
    viewOrig: "[<>] SHIKO ORIGJINALIN",
    viewSvg: "[*] SHIKO REZULTATIN SVG",
    placeholderPre: `+------------------------------------------+
|                                          |
|       [ DUKE PRITUR KONVERTIMIN ]        |
|                                          |
|    1. ZGJIDH OSE TËRHIQ NJË FOTO         |
|    2. ZGJIDH MËNYRËN ASCII OSE VEKTORE   |
|    3. KLIKO [ KONVERTO FOTON NË SVG ]    |
|                                          |
+------------------------------------------+`,
    codeToolbar: "// PAMJA E KODIT BURIMOR SVG XML:",
    copyXml: "[ KOPJO XML ]",
    xmlPlaceholder: "[ Kodi SVG XML do të shfaqet këtu pas konvertimit ]",
    downloadSvg: "[ SHKARKO .SVG ]",
    copyClipboard: "[ KOPJO NË KONEKTOR ]",
    clearAll: "[ PASTRO TË GJITHA ]",
    consoleTitle: ">>> KONSOLA E REGJISTRIT TË SISTEMIT:",
    stats: {
      metric: "METRIKA",
      value: "VLERA",
      status: "STATUSI",
      completed: "PËRFUNDUAR",
      idle: "NË PRITJE",
      mode: "MËNYRA E ZGJEDHUR",
      smoothness: "LËMUESHMËRIA E LAKOREVE",
      threshold: "PRAGU I PËRDORUR",
      transparency: "MENAXHIMI I TRANSPARENCËS",
      inputRes: "REZOLUCIONI I HYRJES",
      outputSize: "MADHËSIA E VEKTORIT",
      elementCount: "NUMRI I ELEMENTEVE XML",
      polarity: "POLARITETI (I INVERTUAR)",
      engine: "MOTORI",
      time: "KOHA E PËRPUNIMIT",
      yes: "PO (NEGATIV)",
      no: "JO (POZITIV)"
    }
  }
};

function applyLanguage(lang) {
  state.language = lang;
  localStorage.setItem("img_to_svg_lang", lang);
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  const langBtn = document.getElementById("lang-toggle-btn");
  if (langBtn) langBtn.textContent = t.langBtn;

  const subtitle = document.getElementById("ascii-subtitle");
  if (subtitle) subtitle.textContent = t.subtitle;

  const sysStatus = document.getElementById("sys-status");
  if (sysStatus) sysStatus.textContent = t.sysOnline;

  const engineStatus = document.getElementById("engine-status");
  if (engineStatus) engineStatus.textContent = t.engineStatus;

  const themeStatus = document.getElementById("theme-status");
  if (themeStatus) themeStatus.textContent = t.themeStatus;

  const panelLeft = document.getElementById("panel-title-left");
  if (panelLeft) panelLeft.textContent = t.panelLeft;

  const panelRight = document.getElementById("panel-title-right");
  if (panelRight) panelRight.textContent = t.panelRight;

  const dropZonePre = document.getElementById("drop-zone-pre");
  if (dropZonePre) dropZonePre.textContent = t.dropPre;

  const browseBtn = document.getElementById("browse-btn");
  if (browseBtn) browseBtn.textContent = t.browseBtn;

  const metaLblName = document.getElementById("meta-lbl-name");
  if (metaLblName) metaLblName.textContent = t.metaName;

  const metaLblRes = document.getElementById("meta-lbl-res");
  if (metaLblRes) metaLblRes.textContent = t.metaRes;

  const metaLblSize = document.getElementById("meta-lbl-size");
  if (metaLblSize) metaLblSize.textContent = t.metaSize;

  const metaName = document.getElementById("meta-name");
  if (metaName && !state.currentFile) metaName.textContent = t.metaNone;

  const lblSourcePreview = document.getElementById("lbl-source-preview");
  if (lblSourcePreview) lblSourcePreview.textContent = t.sourcePreview;

  const inputPlaceholder = document.getElementById("input-placeholder");
  if (inputPlaceholder) inputPlaceholder.textContent = t.noImage;

  const lblPresets = document.getElementById("lbl-presets");
  if (lblPresets) lblPresets.textContent = t.presetsLabel;

  document.querySelectorAll(".btn-preset").forEach(btn => {
    const p = btn.getAttribute("data-preset");
    if (p === "logo") btn.textContent = t.presetLogo;
    else if (p === "smooth") btn.textContent = t.presetSmooth;
    else if (p === "contrast") btn.textContent = t.presetContrast;
    else if (p === "dither") btn.textContent = t.presetDither;
    else if (p === "sketch") btn.textContent = t.presetSketch;
  });

  const lblConversionMode = document.getElementById("lbl-conversion-mode");
  if (lblConversionMode) lblConversionMode.textContent = t.conversionMode;

  const modeBw = document.getElementById("mode-text-bw");
  if (modeBw) modeBw.textContent = t.modeBw;
  const modeAscii = document.getElementById("mode-text-ascii");
  if (modeAscii) modeAscii.textContent = t.modeAscii;
  const modeDither = document.getElementById("mode-text-dither");
  if (modeDither) modeDither.textContent = t.modeDither;
  const modeEdge = document.getElementById("mode-text-edge");
  if (modeEdge) modeEdge.textContent = t.modeEdge;
  const modeVector = document.getElementById("mode-text-vector");
  if (modeVector) modeVector.textContent = t.modeVector;

  const lblAsciiCols = document.getElementById("lbl-ascii-cols");
  if (lblAsciiCols) {
    const val = document.getElementById("cols-val")?.textContent || "100";
    lblAsciiCols.innerHTML = `${t.colsLabel}<span id="cols-val">${val}</span>`;
  }

  const lblAsciiCharset = document.getElementById("lbl-ascii-charset");
  if (lblAsciiCharset) lblAsciiCharset.textContent = t.charsetLabel;

  const asciiCharsetSelect = document.getElementById("ascii-charset");
  if (asciiCharsetSelect) {
    Array.from(asciiCharsetSelect.options).forEach(opt => {
      if (t.charsets[opt.value]) opt.textContent = t.charsets[opt.value];
    });
  }

  const lblBwThreshold = document.getElementById("lbl-bw-threshold");
  if (lblBwThreshold) {
    const val = document.getElementById("threshold-val")?.textContent || "128";
    lblBwThreshold.innerHTML = `${t.thresholdLabel}<span id="threshold-val">${val}</span>`;
  }

  const autoThresholdBtn = document.getElementById("auto-threshold-btn");
  if (autoThresholdBtn) autoThresholdBtn.textContent = t.autoOtsu;

  const lblCurveSmoothness = document.getElementById("lbl-curve-smoothness");
  if (lblCurveSmoothness) lblCurveSmoothness.textContent = t.smoothnessLabel;

  const curveSmoothnessSelect = document.getElementById("curve-smoothness");
  if (curveSmoothnessSelect) {
    Array.from(curveSmoothnessSelect.options).forEach(opt => {
      if (t.smoothnessOpts[opt.value]) opt.textContent = t.smoothnessOpts[opt.value];
    });
  }

  const lblTransparencyMode = document.getElementById("lbl-transparency-mode");
  if (lblTransparencyMode) lblTransparencyMode.textContent = t.transparencyLabel;

  const transparencyModeSelect = document.getElementById("transparency-mode");
  if (transparencyModeSelect) {
    Array.from(transparencyModeSelect.options).forEach(opt => {
      if (t.transparencyOpts[opt.value]) opt.textContent = t.transparencyOpts[opt.value];
    });
  }

  const lblColorPrecision = document.getElementById("lbl-color-precision");
  if (lblColorPrecision) {
    const val = document.getElementById("color-prec-val")?.textContent || "6";
    lblColorPrecision.innerHTML = `${t.colorPrecLabel}<span id="color-prec-val">${val}</span>`;
  }

  const lblFilterSpeckle = document.getElementById("lbl-filter-speckle");
  if (lblFilterSpeckle) {
    const val = document.getElementById("speckle-val")?.textContent || "4";
    lblFilterSpeckle.innerHTML = `${t.speckleLabel}<span id="speckle-val">${val}</span>`;
  }

  const lblInvert = document.getElementById("lbl-invert");
  if (lblInvert) lblInvert.textContent = t.invertLabel;

  const convertBtn = document.getElementById("convert-btn");
  if (convertBtn) convertBtn.textContent = t.convertBtn;

  const tabViewport = document.getElementById("tab-btn-viewport");
  if (tabViewport) tabViewport.textContent = t.tabViewport;
  const tabCode = document.getElementById("tab-btn-code");
  if (tabCode) tabCode.textContent = t.tabCode;
  const tabStats = document.getElementById("tab-btn-stats");
  if (tabStats) tabStats.textContent = t.tabStats;

  const zoomInBtn = document.getElementById("zoom-in-btn");
  if (zoomInBtn) zoomInBtn.textContent = t.zoomIn;
  const zoomOutBtn = document.getElementById("zoom-out-btn");
  if (zoomOutBtn) zoomOutBtn.textContent = t.zoomOut;
  const zoomResetBtn = document.getElementById("zoom-reset-btn");
  if (zoomResetBtn) zoomResetBtn.textContent = t.zoomReset;
  const toggleBgBtn = document.getElementById("toggle-bg-btn");
  if (toggleBgBtn) toggleBgBtn.textContent = t.toggleBg;
  const compareBtn = document.getElementById("compare-btn");
  if (compareBtn) compareBtn.textContent = state.isComparingOriginal ? t.viewSvg : t.viewOrig;

  const svgPlaceholderPre = document.getElementById("svg-placeholder-pre");
  if (svgPlaceholderPre) svgPlaceholderPre.textContent = t.placeholderPre;

  const lblCodeToolbar = document.getElementById("lbl-code-toolbar");
  if (lblCodeToolbar) lblCodeToolbar.textContent = t.codeToolbar;

  const copyCodeBtn = document.getElementById("copy-code-btn");
  if (copyCodeBtn) copyCodeBtn.textContent = t.copyXml;

  const svgRawText = document.getElementById("svg-raw-text");
  if (svgRawText) svgRawText.placeholder = t.xmlPlaceholder;

  const downloadSvgBtn = document.getElementById("download-svg-btn");
  if (downloadSvgBtn) downloadSvgBtn.textContent = t.downloadSvg;

  const copyClipboardBtn = document.getElementById("copy-clipboard-btn");
  if (copyClipboardBtn) copyClipboardBtn.textContent = t.copyClipboard;

  const clearBtn = document.getElementById("clear-btn");
  if (clearBtn) clearBtn.textContent = t.clearAll;

  const lblConsoleTitle = document.getElementById("lbl-console-title");
  if (lblConsoleTitle) lblConsoleTitle.textContent = t.consoleTitle;

  if (state.lastResult) {
    updateStats(state.lastResult, state.lastElapsedMs);
  }
}

// ASCII Charset maps for client-side fallback
const ASCII_CHARSETS = {
  standard: "@%#*+=-:. ",
  detailed: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  blocks: "█▓▒░ ",
  binary: "01 ",
  minimal: "#. "
};

// DOM Elements
const dropZone = document.getElementById("drop-zone");
const fileInput = document.getElementById("file-input");
const browseBtn = document.getElementById("browse-btn");
const inputMetaBox = document.getElementById("input-meta-box");
const metaName = document.getElementById("meta-name");
const metaRes = document.getElementById("meta-res");
const metaSize = document.getElementById("meta-size");
const inputPreviewImg = document.getElementById("input-preview-img");
const inputPlaceholder = document.getElementById("input-placeholder");
const convertBtn = document.getElementById("convert-btn");

// Progress
const progressContainer = document.getElementById("progress-container");
const progressStatus = document.getElementById("progress-status");
const progressBar = document.getElementById("progress-bar");

// Output Elements
const svgContainer = document.getElementById("svg-container");
const svgPlaceholder = document.getElementById("svg-placeholder");
const svgRenderTarget = document.getElementById("svg-render-target");
const svgCompareImg = document.getElementById("svg-compare-img");
const svgRawText = document.getElementById("svg-raw-text");
const statsTable = document.getElementById("stats-table");
const downloadSvgBtn = document.getElementById("download-svg-btn");
const copyClipboardBtn = document.getElementById("copy-clipboard-btn");
const copyCodeBtn = document.getElementById("copy-code-btn");
const clearBtn = document.getElementById("clear-btn");
const consoleOutput = document.getElementById("console-output");
const venvStatus = document.getElementById("venv-status");

// Viewport Controls
const zoomInBtn = document.getElementById("zoom-in-btn");
const zoomOutBtn = document.getElementById("zoom-out-btn");
const zoomResetBtn = document.getElementById("zoom-reset-btn");
const toggleBgBtn = document.getElementById("toggle-bg-btn");
const compareBtn = document.getElementById("compare-btn");
const svgDisplayArea = document.getElementById("svg-display-area");

// Parameter Controls
const modeRadios = document.querySelectorAll('input[name="conversion-mode"]');
const presetBtns = document.querySelectorAll(".btn-preset");
const paramGroupAscii = document.getElementById("param-group-ascii");
const paramGroupThreshold = document.getElementById("param-group-threshold");
const paramGroupSmoothness = document.getElementById("param-group-smoothness");
const paramGroupTransparency = document.getElementById("param-group-transparency");
const paramGroupColor = document.getElementById("param-group-color");
const paramGroupSpeckle = document.getElementById("param-group-speckle");

const asciiColsInput = document.getElementById("ascii-cols");
const colsVal = document.getElementById("cols-val");
const asciiCharsetSelect = document.getElementById("ascii-charset");
const bwThresholdInput = document.getElementById("bw-threshold");
const thresholdVal = document.getElementById("threshold-val");
const autoThresholdBtn = document.getElementById("auto-threshold-btn");
const curveSmoothnessSelect = document.getElementById("curve-smoothness");
const transparencyModeSelect = document.getElementById("transparency-mode");
const colorPrecisionInput = document.getElementById("color-precision");
const colorPrecVal = document.getElementById("color-prec-val");
const filterSpeckleInput = document.getElementById("filter-speckle");
const speckleVal = document.getElementById("speckle-val");
const invertCheck = document.getElementById("invert-check");

// Tabs
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanes = document.querySelectorAll(".tab-pane");

// Logger
function log(msg, type = "normal") {
  const line = document.createElement("div");
  line.className = `log-line ${type === "error" ? "log-error" : type === "success" ? "log-success" : ""}`;
  const time = new Date().toTimeString().split(" ")[0];
  line.textContent = `[${time}] ${msg}`;
  consoleOutput.appendChild(line);
  consoleOutput.scrollTop = consoleOutput.scrollHeight;
}

// Initialize Tauri Connection
async function initTauri() {
  if (!invoke) {
    try {
      const module = await import("@tauri-apps/api/core");
      invoke = module.invoke;
      isTauriEnv = true;
    } catch (e) {
      log("[SYS] Tauri core not found. Running in standalone web mode.", "normal");
    }
  }

  if (isTauriEnv && invoke) {
    try {
      const status = await invoke("get_system_status");
      log(`[SYS] Tauri backend connected. OS: ${status.os} (${status.arch})`, "success");
      if (status.python_exists) {
        venvStatus.textContent = "[VENV: ACTIVE (.venv)]";
        log(`[VENV] Python engine ready: ${status.python_path}`, "success");
      } else {
        venvStatus.textContent = "[VENV: FALLBACK / SYSTEM PY]";
        log(`[WARN] .venv python not found at default path, using fallback`, "normal");
      }
    } catch (err) {
      log(`[ERROR] System check error: ${err}`, "error");
      venvStatus.textContent = "[VENV: READY]";
    }
  } else {
    venvStatus.textContent = "[VENV: CLIENT-SIDE ACTIVE]";
  }
}

// Mode Selection Handler
function updateModeUI() {
  modeRadios.forEach(radio => {
    const parent = radio.closest(".radio-label");
    const custom = parent.querySelector(".custom-radio");
    if (radio.checked) {
      custom.textContent = "[*]";
      state.mode = radio.value;
    } else {
      custom.textContent = "[ ]";
    }
  });

  // Toggle parameter panels based on mode
  if (state.mode === "ascii") {
    paramGroupAscii.classList.remove("hidden-element");
    paramGroupThreshold.classList.add("hidden-element");
    paramGroupSmoothness.classList.add("hidden-element");
    paramGroupTransparency.classList.remove("hidden-element");
    paramGroupColor.classList.add("hidden-element");
    paramGroupSpeckle.classList.add("hidden-element");
  } else if (state.mode === "bw") {
    paramGroupAscii.classList.add("hidden-element");
    paramGroupThreshold.classList.remove("hidden-element");
    paramGroupSmoothness.classList.remove("hidden-element");
    paramGroupTransparency.classList.remove("hidden-element");
    paramGroupColor.classList.add("hidden-element");
    paramGroupSpeckle.classList.remove("hidden-element");
  } else if (state.mode === "vector") {
    paramGroupAscii.classList.add("hidden-element");
    paramGroupThreshold.classList.add("hidden-element");
    paramGroupSmoothness.classList.remove("hidden-element");
    paramGroupTransparency.classList.remove("hidden-element");
    paramGroupColor.classList.remove("hidden-element");
    paramGroupSpeckle.classList.remove("hidden-element");
  } else if (state.mode === "edge") {
    paramGroupAscii.classList.add("hidden-element");
    paramGroupThreshold.classList.add("hidden-element");
    paramGroupSmoothness.classList.remove("hidden-element");
    paramGroupTransparency.classList.remove("hidden-element");
    paramGroupColor.classList.add("hidden-element");
    paramGroupSpeckle.classList.remove("hidden-element");
  } else {
    // dither
    paramGroupAscii.classList.add("hidden-element");
    paramGroupThreshold.classList.add("hidden-element");
    paramGroupSmoothness.classList.add("hidden-element");
    paramGroupTransparency.classList.remove("hidden-element");
    paramGroupColor.classList.add("hidden-element");
    paramGroupSpeckle.classList.remove("hidden-element");
  }

  log(`[CONFIG] Switched mode: ${state.mode.toUpperCase()}`);
}

function setMode(modeValue) {
  modeRadios.forEach(r => {
    r.checked = r.value === modeValue;
  });
  updateModeUI();
}

modeRadios.forEach(radio => {
  radio.addEventListener("change", updateModeUI);
});

// Presets
presetBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    presetBtns.forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    const preset = btn.getAttribute("data-preset");
    applyPreset(preset);
  });
});

function applyPreset(preset) {
  if (preset === "logo") {
    setMode("bw");
    state.smoothness = "ultra_smooth";
    curveSmoothnessSelect.value = "ultra_smooth";
    state.transparencyMode = "auto";
    transparencyModeSelect.value = "auto";
    state.filterSpeckle = 4;
    filterSpeckleInput.value = 4;
    speckleVal.textContent = "4";
    if (state.calculatedOtsuThreshold) {
      state.threshold = state.calculatedOtsuThreshold;
      bwThresholdInput.value = state.threshold;
      thresholdVal.textContent = state.threshold;
    }
    log("[PRESET] LOGO & ICON activated (Ultra-Smooth Splines + Auto Otsu)");
  } else if (preset === "smooth") {
    setMode("vector");
    state.smoothness = "smooth";
    curveSmoothnessSelect.value = "smooth";
    state.transparencyMode = "auto";
    transparencyModeSelect.value = "auto";
    state.colorPrecision = 6;
    colorPrecisionInput.value = 6;
    colorPrecVal.textContent = "6";
    log("[PRESET] SMOOTH CURVES activated (Multi-Tone Vector paths)");
  } else if (preset === "contrast") {
    setMode("bw");
    state.smoothness = "balanced";
    curveSmoothnessSelect.value = "balanced";
    state.threshold = 128;
    bwThresholdInput.value = 128;
    thresholdVal.textContent = "128";
    log("[PRESET] HIGH CONTRAST activated (Standard B&W threshold 128)");
  } else if (preset === "dither") {
    setMode("dither");
    state.filterSpeckle = 2;
    filterSpeckleInput.value = 2;
    speckleVal.textContent = "2";
    state.transparencyMode = "auto";
    transparencyModeSelect.value = "auto";
    log("[PRESET] RETRO DITHER activated (1-bit Floyd-Steinberg)");
  } else if (preset === "sketch") {
    setMode("edge");
    state.smoothness = "smooth";
    curveSmoothnessSelect.value = "smooth";
    state.filterSpeckle = 2;
    filterSpeckleInput.value = 2;
    speckleVal.textContent = "2";
    state.transparencyMode = "auto";
    transparencyModeSelect.value = "auto";
    log("[PRESET] LINE SKETCH activated (Contour Edge Detection)");
  }
}

// Parameter Slider & Select Handlers
asciiColsInput.addEventListener("input", (e) => {
  state.asciiCols = parseInt(e.target.value);
  colsVal.textContent = state.asciiCols;
});

asciiCharsetSelect.addEventListener("change", (e) => {
  state.asciiCharset = e.target.value;
  log(`[CONFIG] ASCII Charset: ${state.asciiCharset}`);
});

bwThresholdInput.addEventListener("input", (e) => {
  state.threshold = parseInt(e.target.value);
  thresholdVal.textContent = state.threshold;
});

autoThresholdBtn.addEventListener("click", async () => {
  if (!state.imageBase64) {
    log("[WARN] Upload an image first to calculate optimal threshold", "normal");
    return;
  }
  await analyzeImage(state.imageBase64);
});

curveSmoothnessSelect.addEventListener("change", (e) => {
  state.smoothness = e.target.value;
  log(`[CONFIG] Curve Smoothness: ${state.smoothness.toUpperCase()}`);
});

transparencyModeSelect.addEventListener("change", (e) => {
  state.transparencyMode = e.target.value;
  log(`[CONFIG] Transparency Mode: ${state.transparencyMode.toUpperCase()}`);
});

if (colorPrecisionInput) {
  colorPrecisionInput.addEventListener("input", (e) => {
    state.colorPrecision = parseInt(e.target.value);
    colorPrecVal.textContent = state.colorPrecision;
  });
}

filterSpeckleInput.addEventListener("input", (e) => {
  state.filterSpeckle = parseInt(e.target.value);
  speckleVal.textContent = state.filterSpeckle;
});

invertCheck.addEventListener("change", (e) => {
  state.invert = e.target.checked;
  const custom = e.target.closest(".checkbox-label").querySelector(".custom-checkbox");
  custom.textContent = state.invert ? "[X]" : "[ ]";
  log(`[CONFIG] Invert polarity: ${state.invert ? "ON" : "OFF"}`);
});

// Image Analysis (Automatic Otsu Thresholding & Transparency Detection)
async function analyzeImage(b64) {
  if (isTauriEnv && invoke) {
    try {
      log("[ANALYZE] Inspecting image histogram & transparency...");
      const rawRes = await invoke("convert_image", {
        payload: JSON.stringify({
          image_base64: b64,
          action: "get_otsu_threshold",
          transparency_mode: state.transparencyMode
        })
      });
      const res = typeof rawRes === "string" ? JSON.parse(rawRes) : rawRes;
      if (res && res.success && res.threshold !== undefined) {
        state.calculatedOtsuThreshold = res.threshold;
        state.threshold = res.threshold;
        bwThresholdInput.value = res.threshold;
        thresholdVal.textContent = res.threshold;
        log(`[ANALYZE] Transparency: ${res.has_alpha ? "DETECTED" : "NONE"} | Optimal Otsu threshold: ${res.threshold} (Avg Lum: ${res.avg_luminance})`, "success");
      }
    } catch (e) {
      console.log("Analysis error:", e);
    }
  }
}

// File Handling
function handleFile(file) {
  if (!file || !file.type.startsWith("image/")) {
    log("[ERROR] Invalid file type. Please upload a raster image.", "error");
    return;
  }

  state.currentFile = file;
  metaName.textContent = file.name;
  metaSize.textContent = `${(file.size / 1024).toFixed(1)} KB`;

  const reader = new FileReader();
  reader.onload = (e) => {
    state.imageBase64 = e.target.result;
    const img = new Image();
    img.onload = () => {
      state.imageWidth = img.naturalWidth;
      state.imageHeight = img.naturalHeight;
      metaRes.textContent = `${state.imageWidth} x ${state.imageHeight} PX`;

      inputPreviewImg.src = state.imageBase64;
      inputPreviewImg.classList.remove("hidden-element");
      inputPlaceholder.classList.add("hidden-element");

      convertBtn.disabled = false;
      log(`[FILE] Loaded "${file.name}" (${state.imageWidth}x${state.imageHeight}px)`, "success");

      // Auto-analyze threshold
      analyzeImage(state.imageBase64);
    };
    img.src = state.imageBase64;
  };
  reader.readAsDataURL(file);
}

// Drag & Drop
browseBtn.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("click", (e) => {
  if (e.target !== browseBtn) fileInput.click();
});

fileInput.addEventListener("change", (e) => {
  if (e.target.files && e.target.files[0]) {
    handleFile(e.target.files[0]);
  }
});

dropZone.addEventListener("dragover", (e) => {
  e.preventDefault();
  dropZone.classList.add("dragover");
});

dropZone.addEventListener("dragleave", () => {
  dropZone.classList.remove("dragover");
});

dropZone.addEventListener("drop", (e) => {
  e.preventDefault();
  dropZone.classList.remove("dragover");
  if (e.dataTransfer.files && e.dataTransfer.files[0]) {
    handleFile(e.dataTransfer.files[0]);
  }
});

// Tabs Switching
tabBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    const targetTab = btn.getAttribute("data-tab");
    tabBtns.forEach(b => b.classList.remove("active"));
    tabPanes.forEach(p => p.classList.add("hidden-element"));

    btn.classList.add("active");
    document.getElementById(targetTab).classList.remove("hidden-element");
  });
});

// Viewport Zoom, Background & Compare
function updateZoom() {
  svgContainer.style.transform = `scale(${state.zoomLevel})`;
}

zoomInBtn.addEventListener("click", () => {
  state.zoomLevel = Math.min(state.zoomLevel + 0.25, 4.0);
  updateZoom();
  log(`[ZOOM] Level: ${Math.round(state.zoomLevel * 100)}%`);
});

zoomOutBtn.addEventListener("click", () => {
  state.zoomLevel = Math.max(state.zoomLevel - 0.25, 0.25);
  updateZoom();
  log(`[ZOOM] Level: ${Math.round(state.zoomLevel * 100)}%`);
});

zoomResetBtn.addEventListener("click", () => {
  state.zoomLevel = 1.0;
  updateZoom();
  log("[ZOOM] Reset to 100%");
});

toggleBgBtn.addEventListener("click", () => {
  svgDisplayArea.classList.toggle("invert-bg");
  const isInvert = svgDisplayArea.classList.contains("invert-bg");
  log(`[VIEWPORT] Background toggled: ${isInvert ? "LIGHT" : "DARK"}`);
});

compareBtn.addEventListener("click", () => {
  if (!state.currentSvg || !state.imageBase64) return;
  state.isComparingOriginal = !state.isComparingOriginal;
  const t = TRANSLATIONS[state.language] || TRANSLATIONS.en;
  if (state.isComparingOriginal) {
    svgRenderTarget.classList.add("hidden-element");
    svgCompareImg.src = state.imageBase64;
    svgCompareImg.classList.remove("hidden-element");
    compareBtn.classList.add("active");
    compareBtn.textContent = t.viewSvg;
    log(state.language === "sq" ? "[PAMJA] U kalua te fotoja origjinale" : "[VIEWPORT] Switched to Original Bitmap overlay");
  } else {
    svgCompareImg.classList.add("hidden-element");
    svgRenderTarget.classList.remove("hidden-element");
    compareBtn.classList.remove("active");
    compareBtn.textContent = t.viewOrig;
    log(state.language === "sq" ? "[PAMJA] U kalua te rezultati vektor SVG" : "[VIEWPORT] Switched to Vector SVG result");
  }
});

// Progress Bar Helper
function setProgress(percent, text) {
  progressContainer.classList.remove("hidden-element");
  progressStatus.textContent = `>> ${text}`;
  const totalSlots = 20;
  const filledSlots = Math.round((percent / 100) * totalSlots);
  const emptySlots = totalSlots - filledSlots;
  const bar = "[" + "#".repeat(filledSlots) + ".".repeat(emptySlots) + `] ${percent}%`;
  progressBar.textContent = bar;
}

function hideProgress() {
  setTimeout(() => {
    progressContainer.classList.add("hidden-element");
  }, 600);
}

// Client-side fallback ASCII generator (works standalone in web browser)
function generateClientAsciiSvg(imgEl, cols, charsetName, invert) {
  const chars = ASCII_CHARSETS[charsetName] || ASCII_CHARSETS.standard;
  const charList = invert ? chars.split("").reverse() : chars.split("");
  
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  
  const aspect = imgEl.naturalHeight / imgEl.naturalWidth;
  const fontAspect = 0.55;
  const rows = Math.max(1, Math.round(cols * aspect * fontAspect));
  
  canvas.width = cols;
  canvas.height = rows;
  ctx.drawImage(imgEl, 0, 0, cols, rows);
  
  const imgData = ctx.getImageData(0, 0, cols, rows);
  const data = imgData.data;
  const lines = [];
  
  for (let r = 0; r < rows; r++) {
    let line = "";
    for (let c = 0; c < cols; c++) {
      const idx = (r * cols + c) * 4;
      const alpha = data[idx + 3];
      if (alpha < 40) {
        line += " ";
      } else {
        const gray = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2];
        const charIdx = Math.floor((gray / 255) * (charList.length - 1));
        line += charList[charIdx];
      }
    }
    lines.push(line);
  }
  
  const fontSize = 12;
  const charWidth = fontSize * 0.60;
  const lineHeight = fontSize * 1.15;
  const svgWidth = Math.round(cols * charWidth + 20);
  const svgHeight = Math.round(rows * lineHeight + 20);
  const bgColor = invert ? "#FFFFFF" : "#000000";
  const fgColor = invert ? "#000000" : "#FFFFFF";
  
  const svgParts = [
    `<svg xmlns="http://www.w3.org/2000/svg" xml:space="preserve" viewBox="0 0 ${svgWidth} ${svgHeight}" width="${svgWidth}" height="${svgHeight}">`,
    `  <rect width="100%" height="100%" fill="${bgColor}"/>`,
    `  <style>`,
    `    .ascii-text { font-family: ui-monospace, "Cascadia Code", "Courier New", Courier, monospace; font-size: ${fontSize}px; fill: ${fgColor}; white-space: pre; font-weight: bold; letter-spacing: 0; }`,
    `  </style>`,
    `  <g class="ascii-text" xml:space="preserve">`
  ];
  
  lines.forEach((line, i) => {
    const y = (20 + i * lineHeight).toFixed(1);
    const escaped = line
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/ /g, "&#160;");
    svgParts.push(`    <text x="10" y="${y}" xml:space="preserve">${escaped}</text>`);
  });
  
  svgParts.push(`  </g>`);
  svgParts.push(`</svg>`);
  
  return svgParts.join("\n");
}

// Convert Trigger
convertBtn.addEventListener("click", async () => {
  if (!state.imageBase64) return;

  convertBtn.disabled = true;
  const startTime = performance.now();
  log(`[CONVERT] Starting conversion: MODE=${state.mode.toUpperCase()} SMOOTHNESS=${state.smoothness.toUpperCase()} THRESHOLD=${state.threshold}`);
  setProgress(15, "PREPROCESSING & ANTI-ALIASING IMAGE DATA...");

  const params = {
    image_base64: state.imageBase64,
    mode: state.mode,
    threshold: state.threshold,
    invert: state.invert,
    ascii_cols: state.asciiCols,
    ascii_charset: state.asciiCharset,
    filter_speckle: state.filterSpeckle,
    smoothness: state.smoothness,
    transparency_mode: state.transparencyMode,
    color_precision: state.colorPrecision
  };

  try {
    let result = null;

    if (isTauriEnv && invoke) {
      setProgress(45, "EXECUTING VTRACER ENGINE (SPLINE CURVE FITTING)...");
      const rawRes = await invoke("convert_image", { payload: JSON.stringify(params) });
      result = typeof rawRes === "string" ? JSON.parse(rawRes) : rawRes;
    } else {
      // Standalone browser mode fallback
      setProgress(50, "PROCESSING IN STANDALONE BROWSER MODE...");
      await new Promise(r => setTimeout(r, 100));
      const clientSvg = generateClientAsciiSvg(
        inputPreviewImg,
        state.asciiCols,
        state.asciiCharset,
        state.invert
      );
      result = {
        success: true,
        svg: clientSvg,
        orig_width: state.imageWidth,
        orig_height: state.imageHeight,
        svg_size_bytes: new Blob([clientSvg]).size,
        mode: state.mode
      };
    }

    setProgress(85, "RENDERING VECTOR SVG OUTPUT...");

    if (result && result.success && result.svg) {
      state.currentSvg = result.svg;
      displaySvg(result.svg);

      const elapsed = Math.round(performance.now() - startTime);
      setProgress(100, `COMPLETE IN ${elapsed} MS!`);
      log(`[SUCCESS] Vector SVG generated successfully in ${elapsed} ms (${result.svg_size_bytes} bytes)`, "success");

      updateStats(result, elapsed);
      downloadSvgBtn.disabled = false;
      copyClipboardBtn.disabled = false;
    } else {
      throw new Error(result?.error || "Unknown conversion error");
    }
  } catch (err) {
    log(`[ERROR] Conversion failed: ${err.message || err}`, "error");
    setProgress(100, "CONVERSION FAILED");
  } finally {
    convertBtn.disabled = false;
    hideProgress();
  }
});

// Display SVG in Viewport and Code Viewer
function displaySvg(svgString) {
  let processedSvg = svgString;
  if (!/viewBox=/i.test(processedSvg)) {
    const wMatch = processedSvg.match(/width="([0-9.]+)"/i);
    const hMatch = processedSvg.match(/height="([0-9.]+)"/i);
    if (wMatch && hMatch) {
      processedSvg = processedSvg.replace(
        /<svg\b([^>]*)>/i,
        `<svg$1 viewBox="0 0 ${wMatch[1]} ${hMatch[1]}" preserveAspectRatio="xMidYMid meet">`
      );
    }
  }

  svgPlaceholder.classList.add("hidden-element");
  svgRenderTarget.innerHTML = processedSvg;
  svgRenderTarget.classList.remove("hidden-element");
  svgCompareImg.classList.add("hidden-element");
  state.isComparingOriginal = false;
  compareBtn.classList.remove("active");
  compareBtn.textContent = "[<>] VIEW ORIGINAL";
  
  svgRawText.value = processedSvg;
  state.zoomLevel = 1.0;
  updateZoom();

  // Auto-switch to Viewport tab so the user sees the SVG preview immediately
  tabBtns.forEach(b => b.classList.remove("active"));
  tabPanes.forEach(p => p.classList.add("hidden-element"));
  const viewportBtn = document.querySelector('[data-tab="tab-viewport"]');
  if (viewportBtn) viewportBtn.classList.add("active");
  const viewportPane = document.getElementById("tab-viewport");
  if (viewportPane) viewportPane.classList.remove("hidden-element");
}

// Update Stats Table
function updateStats(result, elapsedMs) {
  state.lastResult = result;
  state.lastElapsedMs = elapsedMs;
  const t = TRANSLATIONS[state.language]?.stats || TRANSLATIONS.en.stats;
  const elementCount = (result.svg.match(/<(path|text|circle|rect|polygon)/g) || []).length;
  const sizeKb = (result.svg_size_bytes / 1024).toFixed(1);

  statsTable.textContent = `+--------------------------------------------------------------+
| ${t.metric.padEnd(29)}| ${t.value.padEnd(30)}|
+------------------------------+-------------------------------+
| ${t.status.padEnd(29)}| ${t.completed.padEnd(30)}|
| ${t.mode.padEnd(29)}| ${state.mode.toUpperCase().padEnd(30)}|
| ${t.smoothness.padEnd(29)}| ${state.smoothness.toUpperCase().padEnd(30)}|
| ${t.threshold.padEnd(29)}| ${String(result.used_threshold !== undefined ? result.used_threshold : state.threshold).padEnd(30)}|
| ${t.transparency.padEnd(29)}| ${state.transparencyMode.toUpperCase().padEnd(30)}|
| ${t.inputRes.padEnd(29)}| ${(state.imageWidth + " x " + state.imageHeight + " PX").padEnd(30)}|
| ${t.outputSize.padEnd(29)}| ${(result.svg_size_bytes + " B (" + sizeKb + " KB)").padEnd(30)}|
| ${t.elementCount.padEnd(29)}| ${String(elementCount).padEnd(30)}|
| ${t.polarity.padEnd(29)}| ${(state.invert ? t.yes : t.no).padEnd(30)}|
| ${t.engine.padEnd(29)}| ${(isTauriEnv ? "PYTHON .VENV (VTRACER)" : "STANDALONE WEBKIT").padEnd(30)}|
| ${t.time.padEnd(29)}| ${(elapsedMs + " MS").padEnd(30)}|
+--------------------------------------------------------------+`;
}

// Download SVG
downloadSvgBtn.addEventListener("click", () => {
  if (!state.currentSvg) return;
  const blob = new Blob([state.currentSvg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const baseName = state.currentFile ? state.currentFile.name.replace(/\.[^/.]+$/, "") : "image";
  a.href = url;
  a.download = `${baseName}_${state.mode}.svg`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  log(state.language === "sq" ? `[RUAJTJA] U shkarkua SVG: "${a.download}"` : `[SAVE] Downloaded SVG: "${a.download}"`, "success");
});

// Copy Code
async function copySvgCode() {
  if (!state.currentSvg) return;
  try {
    await navigator.clipboard.writeText(state.currentSvg);
    log(state.language === "sq" ? "[KONEKTOR] Kodi SVG XML u kopjua në kujtesë!" : "[CLIPBOARD] SVG XML copied to clipboard!", "success");
  } catch (err) {
    log(`[ERROR] Clipboard copy failed: ${err}`, "error");
  }
}

copyClipboardBtn.addEventListener("click", copySvgCode);
copyCodeBtn.addEventListener("click", copySvgCode);

// Clear All
clearBtn.addEventListener("click", () => {
  state.currentFile = null;
  state.imageBase64 = null;
  state.currentSvg = "";
  state.lastResult = null;
  state.lastElapsedMs = 0;
  state.isComparingOriginal = false;
  inputPreviewImg.src = "";
  inputPreviewImg.classList.add("hidden-element");
  inputPlaceholder.classList.remove("hidden-element");
  const t = TRANSLATIONS[state.language] || TRANSLATIONS.en;
  metaName.textContent = t.metaNone;
  metaRes.textContent = "0 x 0 PX";
  metaSize.textContent = "0 KB";
  svgRenderTarget.innerHTML = "";
  svgCompareImg.src = "";
  svgCompareImg.classList.add("hidden-element");
  compareBtn.classList.remove("active");
  compareBtn.textContent = t.viewOrig;
  svgPlaceholder.classList.remove("hidden-element");
  svgRawText.value = "";
  convertBtn.disabled = true;
  downloadSvgBtn.disabled = true;
  copyClipboardBtn.disabled = true;
  log(state.language === "sq" ? "[SISTEMI] Hapësira e punës u pastrua. Gati për ngarkim të ri." : "[SYS] Workspace cleared. Ready for new input.");
});

// Init on Load
window.addEventListener("DOMContentLoaded", () => {
  const langToggleBtn = document.getElementById("lang-toggle-btn");
  if (langToggleBtn) {
    langToggleBtn.addEventListener("click", () => {
      const nextLang = state.language === "en" ? "sq" : "en";
      applyLanguage(nextLang);
      log(nextLang === "sq" ? "[SISTEMI] Gjuha u ndryshua në Shqip." : "[SYS] Language switched to English.", "success");
    });
  }

  applyLanguage(state.language);
  initTauri();
  updateModeUI();
});
