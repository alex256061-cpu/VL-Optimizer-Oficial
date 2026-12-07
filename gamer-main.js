'use strict';
// ─────────────────────────────────────────────────────────────────────────────
// Aba Gamer — porte do GDZ Optimizer 1.1.30 (app-main.js desobfuscado).
//
// O C# em gamer-cs.js é o MESMO helper do GDZ: lê a janela em primeiro plano,
// aplica saturação NVIDIA (NVAPI) / AMD (ADL) / filtro do Windows (Magnification),
// aplica gama/temperatura (curva do monitor) e avisa qual jogo está na frente.
// O Node conversa com ele por linhas no stdin/stdout.
//
// Não é injeção no jogo: a mira é uma janela transparente por cima e as cores são
// do driver/Windows. O GDZ só libera esta aba para plano com "*" (todos os recursos).
// ─────────────────────────────────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
const { StringDecoder } = require('string_decoder');
const { app, BrowserWindow, screen, globalShortcut } = require('electron');
const MARCA = require('./marca');
const { CS: GAMER_CS, BOOT: GAMER_BOOT } = require('./gamer-cs');

const SRC = path.join(__dirname, 'src');
const SETTINGS_FILE = path.join(process.env.LOPT_DATA_DIR || MARCA.dirDados, 'gamer.json');

// ── util ─────────────────────────────────────────────────────────────────────
function runPS(script, timeout = 15000) {
  return new Promise((resolve) => {
    try {
      execFile('powershell.exe',
        ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
        { windowsHide: true, timeout, maxBuffer: 2 * 1024 * 1024 },
        (err, stdout) => resolve(err ? '' : String(stdout || '')));
    } catch (e) { resolve(''); }
  });
}

const CLAMP = (v, min, max, fallback) => {
  if (v === null || v === '' || !Number.isFinite(Number(v))) return fallback;
  return Math.max(min, Math.min(max, Math.round(Number(v))));
};

// ── mira ─────────────────────────────────────────────────────────────────────
const XH_BOX = 256;
const XH_KEY_RE = /^(?:[A-Z0-9]|F(?:[1-9]|1[0-9]|2[0-4])|Insert|Home|End|PageUp|PageDown|Delete|num[0-9])$/;
const XH_FREE_KEY_RE = /^(?:F(?:[1-9]|1[0-9]|2[0-4])|Insert|Home|End|PageUp|PageDown|Delete|num[0-9])$/;
function validHotkey(v) {
  if (typeof v !== 'string' || v.length > 48) return false;
  const parts = v.split('+');
  const key = parts.pop();
  const mods = new Set(parts);
  if (mods.size !== parts.length || ![...mods].every((m) => ['CommandOrControl', 'Alt', 'Shift'].includes(m))) return false;
  if (!XH_KEY_RE.test(key)) return false;
  const hasCtrlOrAlt = mods.has('CommandOrControl') || mods.has('Alt');
  return hasCtrlOrAlt || XH_FREE_KEY_RE.test(key);
}
const XH_DEFAULT = {
  on: false,
  model: 'classica',
  color: '#00ff6a',
  size: 8,
  thick: 2,
  gap: 4,
  dot: false,
  outline: true,
  outlineColor: '#000000',
  outlineW: 1,
  opacity: 100,
  offX: 0,
  offY: 0,
  displayId: null,
  onlyGame: true,
  hotkey: 'CommandOrControl+Alt+X',
};
const HEX_RE = /^#[0-9a-f]{6}$/i;
function cleanCrosshair(o) {
  o = o && typeof o === 'object' ? o : {};
  return {
    on: o.on === true,
    model: typeof o.model === 'string' && /^[a-z0-9-]{1,24}$/.test(o.model) ? o.model : XH_DEFAULT.model,
    color: HEX_RE.test(o.color) ? o.color.toLowerCase() : XH_DEFAULT.color,
    size: CLAMP(o.size, 1, 40, XH_DEFAULT.size),
    thick: CLAMP(o.thick, 1, 10, XH_DEFAULT.thick),
    gap: CLAMP(o.gap, 0, 30, XH_DEFAULT.gap),
    dot: o.dot === true,
    outline: o.outline !== false,
    outlineColor: HEX_RE.test(o.outlineColor) ? o.outlineColor.toLowerCase() : XH_DEFAULT.outlineColor,
    outlineW: CLAMP(o.outlineW, 1, 3, XH_DEFAULT.outlineW),
    opacity: CLAMP(o.opacity, 20, 100, XH_DEFAULT.opacity),
    offX: CLAMP(o.offX, -50, 50, 0),
    offY: CLAMP(o.offY, -50, 50, 0),
    displayId: Number.isSafeInteger(o.displayId) ? o.displayId : null,
    onlyGame: o.onlyGame !== false,
    hotkey: o.hotkey === '' ? '' : validHotkey(o.hotkey) ? o.hotkey : XH_DEFAULT.hotkey,
    used: o.used === true || o.on === true,
  };
}
const cleanVibrance = (o) => ({
  on: !!o && o.on === true,
  pct: CLAMP(o && o.pct, 0, 100, 50),
  gamma: CLAMP(o && o.gamma, 0, 100, 0),
  temp: CLAMP(o && o.temp, -50, 50, 0),
});
const VIB_DEV_RE = /^\\\\\.\\DISPLAY\d{1,3}$/;
const RAMP_B64_RE = /^[A-Za-z0-9+/]{2048}$/;
const vibGroup = (kind) => (kind === 'ramp' ? 'ramp' : 'sat');
function cleanVibRestore(list) {
  return (Array.isArray(list) ? list : []).filter((x) =>
    x && typeof x.dev === 'string' && VIB_DEV_RE.test(x.dev) &&
    (((x.kind === 'nv' || x.kind === 'amd') && Number.isInteger(x.orig) && Math.abs(x.orig) <= 1000) ||
      (x.kind === 'ramp' && typeof x.data === 'string' && RAMP_B64_RE.test(x.data)))
  ).slice(0, 4).map((x) => x.kind === 'ramp'
    ? { kind: 'ramp', dev: x.dev, data: x.data }
    : { kind: x.kind, dev: x.dev, orig: x.orig });
}
function cleanServerAddr(v) {
  const s = String(v == null ? '' : v).trim().slice(0, 300)
    .replace(/^connect\s+/i, '').replace(/^fivem:\/\/connect\//i, '')
    .replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  let m = /^(?:www\.)?cfx\.re\/join\/([a-z0-9]{4,10})$/i.exec(s);
  if (m) return 'cfx.re/join/' + m[1].toLowerCase();
  if (/^[a-z0-9]{6}$/i.test(s) && /\d/.test(s)) return 'cfx.re/join/' + s.toLowerCase();
  m = /^((?:\d{1,3}\.){3}\d{1,3}|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24})(?::(\d{1,5}))?$/i.exec(s);
  if (m && s.length <= 260 && (!m[2] || (Number(m[2]) >= 1 && Number(m[2]) <= 65535))) return s.toLowerCase();
  return null;
}
const cleanServerName = (v) => String(v == null ? '' : v).replace(/[\x00-\x1f<>"'`&\\]/g, '').trim().slice(0, 32);
function cleanServers(list) {
  const out = [];
  for (const s of (Array.isArray(list) ? list : []).slice(0, 8)) {
    const addr = s && cleanServerAddr(s.addr);
    if (addr && !out.some((x) => x.addr === addr)) {
      out.push({ name: cleanServerName(s.name) || addr, addr });
    }
  }
  return out;
}

// ── estado ───────────────────────────────────────────────────────────────────
const DEFAULT_SETTINGS = {
  crosshair: { ...XH_DEFAULT },
  vibrance: { on: false, pct: 50, gamma: 0, temp: 0 },
  vibRestore: [],
  fivemServers: [],
  mouseSpeedOrig: null,
};
function loadSettings() {
  try {
    const raw = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf8'));
    return {
      crosshair: raw && raw.crosshair,
      vibrance: raw && raw.vibrance,
      vibRestore: raw && raw.vibRestore,
      fivemServers: raw && raw.fivemServers,
      mouseSpeedOrig: raw && raw.mouseSpeedOrig,
    };
  } catch (e) { return {}; }
}
function saveSettings() {
  try {
    fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 1), 'utf8');
  } catch (e) { }
}

let settings = (() => {
  const lido = loadSettings();
  const s = {
    ...DEFAULT_SETTINGS,
    ...lido,
    crosshair: cleanCrosshair(lido.crosshair),
    vibrance: cleanVibrance(lido.vibrance),
    vibRestore: cleanVibRestore(lido.vibRestore),
    fivemServers: cleanServers(lido.fivemServers),
  };
  if (!Number.isInteger(s.mouseSpeedOrig) || s.mouseSpeedOrig < 1 || s.mouseSpeedOrig > 20) s.mouseSpeedOrig = null;
  return s;
})();

let allowed = false;
let deps = null;
const gamer = {
  proc: null, buf: '', caps: null,
  fg: { game: false, exe: '', dev: '' },
  applied: { sat: null, ramp: null },
  err: null, previewUntil: 0, previewTimer: null, restarts: 0,
};
const xh = { win: null, timer: null, flashUntil: 0, hotkeyOk: null, hotkeyReg: '', sig: '' };
const FG_NONE = { game: false, exe: '', dev: '' };
const gamerAllowed = () => allowed;

function gamerSend(line, proc = gamer.proc) {
  if (!proc || !proc.stdin || !proc.stdin.writable) return;
  try { proc.stdin.write(line + '\n'); } catch (e) { }
}
function gamerLine(line) {
  const p = line.trim().split('|');
  if (p[0] === 'GDZ_READY') {
    gamer.caps = { nv: p[1] === '1', amd: p[2] === '1' };
    gamer.restarts = 0;
    enviarPadroes();
  } else if (p[0] === 'GDZ_FG') {
    const game = p[1] === '1';
    const mudou = game !== gamer.fg.game;
    gamer.fg = { game, exe: String(p[2] || '').slice(0, 80), dev: String(p[3] || '').slice(0, 40) };
    if (mudou) xhRefresh();
  } else if (p[0] === 'GDZ_VIB') {
    const acao = p[1], kind = p[2], dev = p[3];
    const grupo = vibGroup(kind);
    const outros = settings.vibRestore.filter((x) => vibGroup(x.kind) !== grupo);
    if (acao === 'on') {
      gamer.applied[grupo] = { kind, dev };
      if (kind === 'nv' || kind === 'amd') {
        settings.vibRestore = cleanVibRestore([...outros, { kind, dev, orig: Number(p[4]) }]);
        saveSettings();
      } else if (kind === 'ramp') {
        settings.vibRestore = cleanVibRestore([...outros, { kind, dev, data: p[4] }]);
        saveSettings();
      }
    } else if (acao === 'off') {
      gamer.applied[grupo] = null;
      if (p[5] === '1' && outros.length !== settings.vibRestore.length) {
        settings.vibRestore = outros;
        saveSettings();
      }
    } else if (acao === 'restored') {
      settings.vibRestore = settings.vibRestore.filter((x) => x.kind !== kind || x.dev !== dev);
      saveSettings();
    }
  } else if (p[0] === 'GDZ_ERR') {
    gamer.err = p.slice(1).join('|').slice(0, 200);
  }
}

// nome dos processos dos jogos instalados — a lista que o C# usa para saber
// se a janela da frente é jogo. No GDZ é `allGames()` (catálogo + biblioteca).
function gamerGamePatterns() {
  const set = new Set(['gta5', 'gta5_enhanced', 'fivem_*gtaprocess']);
  const add = (raw) => {
    const n = String(raw || '').toLowerCase().replace(/\.exe$/, '');
    if (n && n !== 'fivem' && /^[a-z0-9_.*() -]{1,80}$/.test(n)) set.add(n);
  };
  try {
    // 1) tabela de processos do modo automático (a mesma lista de jogos do GDZ)
    const conhecidos = deps && typeof deps.knownProcs === 'function' ? deps.knownProcs() : [];
    for (const item of (Array.isArray(conhecidos) ? conhecidos : [])) add(Array.isArray(item) ? item[0] : item);
    // 2) catálogo do gamesScan: proc (Riot/Roblox/etc.) + executável descoberto
    for (const g of (deps && deps.games ? deps.games() : []) || []) {
      for (const raw of (Array.isArray(g.proc) ? g.proc : g.proc ? [g.proc] : [])) add(raw);
      if (g.exe) add(require('path').basename(g.exe));
    }
  } catch (e) { }
  return [...set].join(';');
}
function enviarPadroes() {
  if (gamer.proc) gamerSend('games|' + gamerGamePatterns());
}

function gamerStart() {
  if (gamer.proc) return;
  const dec = new StringDecoder('utf8');
  let proc;
  try {
    proc = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', Buffer.from(GAMER_BOOT, 'utf16le').toString('base64')], {
      windowsHide: true,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
  } catch (e) {
    gamer.err = 'Não foi possível abrir o auxiliar: ' + e.message;
    return;
  }
  gamer.proc = proc;
  gamer.buf = '';
  gamer.caps = null;
  gamer.err = null;
  gamer.fg = FG_NONE;
  gamer.applied = { sat: null, ramp: null };
  proc.stdin.on('error', () => { });
  proc.stdout.on('data', (d) => {
    gamer.buf += dec.write(d);
    const linhas = gamer.buf.split(/\r?\n/);
    gamer.buf = linhas.pop();
    for (const l of linhas) if (l) gamerLine(l);
  });
  proc.on('error', (e) => { gamer.err = e.message; });
  proc.on('exit', () => {
    if (gamer.proc !== proc) return;
    const tinhaCaps = !!gamer.caps;
    gamer.proc = null;
    gamer.caps = null;
    gamer.fg = FG_NONE;
    gamer.applied = { sat: null, ramp: null };
    if (!tinhaCaps) gamer.err = gamer.err || 'O auxiliar não abriu (o PowerShell pode estar bloqueado por um antivírus).';
    xhRefresh();
    if (tinhaCaps && gamer.restarts < 3) {
      gamer.restarts++;
      setTimeout(gamerSync, 3000);
    }
  });
  gamerSend(Buffer.from(GAMER_CS, 'utf8').toString('base64'), proc);
  const restore = settings.vibRestore.map((x) => x.kind + ',' + x.dev + ',' + (x.kind === 'ramp' ? x.data : x.orig)).join(';');
  if (restore) gamerSend('restore|' + restore, proc);
  gamerSend('games|' + gamerGamePatterns(), proc);
}
function gamerStop() {
  const proc = gamer.proc;
  if (!proc) return;
  gamer.proc = null;
  gamer.caps = null;
  gamer.fg = FG_NONE;
  gamerSend('quit', proc);
  try { proc.stdin.end(); } catch (e) { }
  setTimeout(() => { try { if (proc.exitCode === null) proc.kill(); } catch (e) { } }, 4000);
}
function gamerSync() {
  const ok = gamerAllowed();
  const xhCfg = settings.crosshair;
  const precisa = (ok && (settings.vibrance.on || (xhCfg.on && xhCfg.onlyGame) || Date.now() < gamer.previewUntil)) ||
    (!!deps && typeof deps.logado === 'function' && deps.logado() && settings.vibRestore.length > 0);
  if (precisa) gamerStart(); else gamerStop();
  const vib = settings.vibrance;
  gamerSend('vib|' + (ok && vib.on ? 1 : 0) + '|' + vib.pct + '|' + vib.gamma + '|' + vib.temp);
  xhRegisterHotkey();
  clearInterval(xh.timer);
  xh.timer = ok && xhCfg.on ? setInterval(xhRefresh, 1000) : null;
  xhRefresh();
}

// ── mira na tela ─────────────────────────────────────────────────────────────
function xhDisplay() {
  const id = settings.crosshair.displayId;
  return (id != null && screen.getAllDisplays().find((d) => d.id === id)) || screen.getPrimaryDisplay();
}
function xhBounds() {
  const b = xhDisplay().bounds;
  return {
    width: XH_BOX,
    height: XH_BOX,
    x: Math.round(b.x + (b.width - XH_BOX) / 2),
    y: Math.round(b.y + (b.height - XH_BOX) / 2),
  };
}
function xhVisible() {
  const c = settings.crosshair;
  if (!gamerAllowed() || !c.on) return false;
  if (Date.now() < xh.flashUntil) return true;
  return !c.onlyGame || gamer.fg.game;
}
function xhPush() {
  const win = xh.win;
  if (!win || win.isDestroyed()) return;
  let center = null;
  try {
    const rect = screen.dipToScreenRect(win, win.getBounds());
    const disp = screen.dipToScreenRect(null, xhDisplay().bounds);
    const c = {
      x: Math.floor(disp.x + disp.width / 2) - rect.x,
      y: Math.floor(disp.y + disp.height / 2) - rect.y,
    };
    if (c.x > 0 && c.y > 0 && c.x < rect.width && c.y < rect.height) center = c;
  } catch (e) { }
  win.webContents.send('crosshair-update', { cfg: settings.crosshair, center });
}
function xhOpen() {
  const win = new BrowserWindow({
    ...xhBounds(),
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload-crosshair.js'),
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: false,
      devTools: !app.isPackaged,
    },
  });
  win.setAlwaysOnTop(true, 'screen-saver');
  win.setIgnoreMouseEvents(true);
  win.setVisibleOnAllWorkspaces(true);
  win.loadFile(path.join(SRC, 'crosshair.html'));
  win.webContents.once('did-finish-load', () => {
    xh.sig = '';
    xhPush();
    if (xhVisible() && !win.isDestroyed()) win.showInactive();
  });
  win.on('resize', () => xhPush());
  win.on('move', () => xhPush());
  win.on('closed', () => {
    if (xh.win === win) { xh.win = null; xh.sig = ''; }
  });
  xh.win = win;
}
function xhRefresh() {
  if (!settings.crosshair.on || !gamerAllowed()) {
    if (xh.win && !xh.win.isDestroyed()) xh.win.close();
    xh.win = null;
    return;
  }
  if (!xh.win || xh.win.isDestroyed()) { xhOpen(); return; }
  const win = xh.win;
  const b = xhBounds();
  const atual = win.getBounds();
  if (Math.abs(b.x - atual.x) > 2 || Math.abs(b.y - atual.y) > 2) win.setBounds(b);
  const sig = JSON.stringify([settings.crosshair, win.getBounds()]);
  if (sig !== xh.sig && !win.webContents.isLoading()) {
    xh.sig = sig;
    xhPush();
  }
  if (xhVisible()) {
    if (!win.isVisible()) { xhPush(); win.showInactive(); }
    win.moveTop();
  } else if (win.isVisible()) {
    win.hide();
  }
}
function xhRegisterHotkey() {
  const key = gamerAllowed() && settings.crosshair.used ? settings.crosshair.hotkey : '';
  if (key === xh.hotkeyReg && (xh.hotkeyOk !== null || !key)) return;
  if (xh.hotkeyReg) {
    try { globalShortcut.unregister(xh.hotkeyReg); } catch (e) { }
  }
  xh.hotkeyReg = '';
  xh.hotkeyOk = null;
  if (!key) return;
  try {
    xh.hotkeyOk = globalShortcut.register(key, () => {
      settings.crosshair.on = !settings.crosshair.on;
      saveSettings();
      gamerSync();
    });
  } catch (e) { xh.hotkeyOk = false; }
  if (xh.hotkeyOk) xh.hotkeyReg = key;
}

// ── FiveM ────────────────────────────────────────────────────────────────────
function fivemExe() {
  const p = path.join(process.env.LOCALAPPDATA || '', 'FiveM', 'FiveM.exe');
  return fs.existsSync(p) ? p : null;
}
let _fivemProto = { at: 0, ok: false };
function fivemProtocol() {
  if (Date.now() - _fivemProto.at < 60000) return Promise.resolve(_fivemProto.ok);
  return new Promise((resolve) => {
    execFile('reg', ['query', 'HKCU\\Software\\Classes\\fivem', '/ve'], { windowsHide: true, timeout: 5000 }, (err) => {
      _fivemProto = { at: Date.now(), ok: !err };
      resolve(!err);
    });
  });
}

// ── configurações de mouse ───────────────────────────────────────────────────
const K_MOUSE = 'HKCU:\\Control Panel\\Mouse';
const MOUSE_SPEED_PS = (valor) => `
Add-Type -Namespace VL -Name MouseSpeed -MemberDefinition '[DllImport("user32.dll")] public static extern bool SystemParametersInfo(int a, int b, System.IntPtr c, int d); [DllImport("user32.dll", EntryPoint = "SystemParametersInfo")] public static extern bool SpiGet(int a, int b, ref int c, int d);' -ErrorAction SilentlyContinue
` + (valor ? `[VL.MouseSpeed]::SystemParametersInfo(0x71, 0, [IntPtr]${valor}, 3) | Out-Null` : '') + `
$v = 0; [VL.MouseSpeed]::SpiGet(0x70, 0, [ref]$v, 0) | Out-Null
$a = [string](Get-ItemProperty '${K_MOUSE}' -ErrorAction SilentlyContinue).MouseSpeed
Write-Output ('VL_SPEED: ' + $v + '|' + $a)`;
const validSpeed = (n) => Number.isInteger(n) && n >= 1 && n <= 20;
async function mouseSpeedRun(valor) {
  if (valor && !validSpeed(valor)) return null;
  const out = await runPS(MOUSE_SPEED_PS(valor), 15000);
  const m = /VL_SPEED:\s*(\d+)\|(\S*)/.exec(out || '');
  if (m && validSpeed(Number(m[1]))) return { value: Number(m[1]), accel: m[2] !== '0' };
  return null;
}

// ── API pública ──────────────────────────────────────────────────────────────
function status() {
  const primary = screen.getPrimaryDisplay().id;
  const displays = screen.getAllDisplays().map((d, i) => {
    let size = { width: Math.round(d.size.width * d.scaleFactor), height: Math.round(d.size.height * d.scaleFactor) };
    try { size = screen.dipToScreenRect(null, d.bounds); } catch (e) { }
    const par = (n) => n - (n % 2);
    return {
      id: d.id,
      primary: d.id === primary,
      label: 'Monitor ' + (i + 1) + (d.id === primary ? ' (principal)' : '') + ': ' + par(size.width) + '×' + par(size.height),
    };
  });
  const gpu = gamer.caps && gamer.caps.nv ? 'nv' : gamer.caps && gamer.caps.amd ? 'amd' : (deps && typeof deps.gpuKind === 'function' ? deps.gpuKind() : 'win');
  return {
    success: true,
    crosshair: settings.crosshair,
    hotkeyOk: xh.hotkeyOk,
    vibrance: settings.vibrance,
    gpu,
    helper: { running: !!gamer.proc, ready: !!gamer.caps, caps: gamer.caps, err: gamer.err },
    fg: gamer.fg,
    applied: gamer.applied.sat || gamer.applied.ramp ? { sat: gamer.applied.sat && gamer.applied.sat.kind, ramp: !!gamer.applied.ramp } : null,
    displays,
    servers: settings.fivemServers,
    autoMode: !!(deps && deps.autoOn()),
    fivem: !!fivemExe(),
  };
}

function init(opts) {
  deps = opts || {};
  const H = deps.H;
  if (typeof H !== 'function') throw new Error('gamer: H ausente');

  H('gamer-status', async () => {
    const fivem = !!fivemExe() || await fivemProtocol();
    const r = status();
    r.fivem = fivem;
    return r;
  });
  H('gamer-crosshair-set', async (arg) => {
    if (!arg || typeof arg !== 'object') return { success: false, error: 'Configuração inválida.' };
    const patch = {};
    for (const k of Object.keys(XH_DEFAULT)) if (Object.prototype.hasOwnProperty.call(arg, k)) patch[k] = arg[k];
    if ('hotkey' in patch && patch.hotkey !== '' && !validHotkey(patch.hotkey)) {
      return { success: false, error: 'Use Ctrl ou Alt junto com a tecla (ou uma tecla F, Insert, Home...): uma letra sozinha travaria a digitação.' };
    }
    const antes = settings.crosshair;
    settings.crosshair = cleanCrosshair({ ...antes, ...patch, used: antes.used || patch.on === true || 'hotkey' in patch });
    saveSettings();
    const mudou = Object.keys(XH_DEFAULT).some((k) => k !== 'hotkey' && k !== 'onlyGame' && settings.crosshair[k] !== antes[k]);
    if (settings.crosshair.on && mudou) xh.flashUntil = Date.now() + 2500;
    gamerSync();
    const warning = 'hotkey' in patch && settings.crosshair.hotkey && xh.hotkeyOk === false
      ? 'Esse atalho já é usado por outro programa. Escolha outro.' : null;
    return { success: true, crosshair: settings.crosshair, hotkeyOk: xh.hotkeyOk, warning };
  });
  H('gamer-vibrance-set', async (arg = {}) => {
    const { on, pct, gamma, temp } = arg || {};
    const atual = settings.vibrance;
    settings.vibrance = cleanVibrance({
      on: typeof on === 'boolean' ? on : atual.on,
      pct: pct ?? atual.pct,
      gamma: gamma ?? atual.gamma,
      temp: temp ?? atual.temp,
    });
    saveSettings();
    gamerSync();
    return { success: true, vibrance: settings.vibrance };
  });
  H('gamer-vibrance-preview', async (arg = {}) => {
    const { pct, gamma, temp } = arg || {};
    const atual = settings.vibrance;
    const p = cleanVibrance({ pct: pct ?? atual.pct, gamma: gamma ?? atual.gamma, temp: temp ?? atual.temp });
    gamer.previewUntil = Date.now() + 6000;
    gamerSync();
    gamerSend('preview|' + p.pct + '|' + p.gamma + '|' + p.temp + '|3000');
    clearTimeout(gamer.previewTimer);
    gamer.previewTimer = setTimeout(gamerSync, 6500);
    return { success: true };
  });
  H('gamer-servers-set', async (arg = {}) => {
    const lista = Array.isArray(arg && arg.servers) ? arg.servers.slice(0, 8) : [];
    for (const s of lista) {
      if (!s || !cleanServerAddr(s.addr)) {
        return { success: false, error: 'Endereço inválido: "' + (cleanServerName(s && s.addr) || 'vazio') + '". Use o link cfx.re/join/... ou IP:porta.' };
      }
    }
    settings.fivemServers = cleanServers(lista);
    saveSettings();
    return { success: true, servers: settings.fivemServers };
  });
  H('gamer-play', async (arg = {}) => {
    let alvo;
    if (arg && arg.server != null && arg.server !== '') {
      const end = cleanServerAddr(arg.server);
      if (!end) return { success: false, error: 'Endereço de servidor inválido. Use o link cfx.re/join/... ou IP:porta.' };
      alvo = 'fivem://connect/' + end;
    }
    const exe = fivemExe();
    if (!exe && !(await fivemProtocol())) {
      return { success: false, error: 'O FiveM não está instalado neste PC. Baixe em fivem.net.' };
    }
    if (!alvo) alvo = exe || 'fivem://';
    if (arg && arg.auto === true && !deps.autoOn()) {
      try { deps.autoSet(true); } catch (e) { }
    }
    execFile('explorer.exe', [alvo], { windowsHide: true }, () => { });
    return { success: true, autoMode: !!(deps && deps.autoOn()) };
  });
  H('mouse-speed-get', async () => {
    const v = await mouseSpeedRun(0);
    if (!v) return { success: false, error: 'Não foi possível ler a velocidade do ponteiro.' };
    return { success: true, ...v, orig: settings.mouseSpeedOrig };
  });
  H('mouse-speed-set', async (arg = {}) => {
    const n = Number(arg && arg.value);
    if (!validSpeed(n)) return { success: false, error: 'Use um valor de 1 a 20.' };
    if (settings.mouseSpeedOrig == null) {
      const atual = await mouseSpeedRun(0);
      if (atual && atual.value !== n) { settings.mouseSpeedOrig = atual.value; saveSettings(); }
    }
    const r = await mouseSpeedRun(n);
    if (!r || r.value !== n) return { success: false, error: 'O Windows não aceitou a mudança.' };
    if (settings.mouseSpeedOrig === n) { settings.mouseSpeedOrig = null; saveSettings(); }
    return { success: true, ...r, orig: settings.mouseSpeedOrig };
  });

  app.on('will-quit', () => { gamerStop(); });
  // Atualiza a lista de processos quando os jogos forem escaneados depois de
  // o auxiliar já estar aberto.
  try {
    if (deps.onGames) deps.onGames(() => enviarPadroes());
  } catch (e) { }
}

let gamesAsked = false;
function setAllowed(v) {
  const n = !!v;
  if (n === allowed) return;
  allowed = n;
  if (n && !gamesAsked && deps && typeof deps.ensureGames === 'function') {
    gamesAsked = true;
    Promise.resolve(deps.ensureGames()).then(() => enviarPadroes()).catch(() => { });
  }
  gamerSync();
}

module.exports = { init, setAllowed, stop: gamerStop, status, refreshGames: enviarPadroes, _test: { cleanCrosshair, cleanVibrance, cleanServers, validHotkey, XH_DEFAULT } };
