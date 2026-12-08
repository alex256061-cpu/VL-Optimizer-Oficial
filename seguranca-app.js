'use strict';
// ─────────────────────────────────────────────────────────────────────────────
// Registro de tentativas de adulteração (anti-crack honesto).
//
// Não é um DRM invencível: o objetivo é deixar rastro quando o app é aberto
// adulterado (fora do asar, com inspect/debug, NODE_OPTIONS, DevTools), quando a
// licença assinada não confere ou quando a assinatura da atualização é reprovada.
//
// Privacidade: não lê arquivos pessoais, teclado, tela nem nomes de pastas. Envia
// só o tipo do evento, versão, HWID (identificador do PC), plataforma e detalhes
// técnicos curtos. Nada de ban automático.
// ─────────────────────────────────────────────────────────────────────────────
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { app } = require('electron');
const MARCA = require('./marca');

const MAX_FILA = 40;
const MAX_DETALHE = 160;
const LOG_ARQUIVO = path.join(process.env.LOPT_DATA_DIR || MARCA.dirDados, 'seguranca.log');
const ENDPOINT = String(process.env.VL_SEGURANCA_URL || (MARCA.site + '/api/seguranca')).replace(/\/+$/, '');

let iniciado = false;
let ativo = false;
let opts = {};
let fila = [];
let vistos = new Set();
let timer = null;
let enviando = false;

function limparValor(v, nivel = 0) {
  if (v == null) return null;
  if (typeof v === 'string') return v.slice(0, MAX_DETALHE);
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  if (nivel > 2) return null;
  if (Array.isArray(v)) return v.slice(0, 6).map((x) => limparValor(x, nivel + 1));
  if (typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).slice(0, 12)) {
      if (!/^[a-z0-9_.-]{1,40}$/i.test(k)) continue;
      o[k] = limparValor(v[k], nivel + 1);
    }
    return o;
  }
  return null;
}

function hwidAtual() {
  try {
    const h = require('./hwid').ler();
    return h && h.id ? String(h.id).slice(0, 80) : null;
  } catch (e) { return null; }
}

function logLocal(ev) {
  try {
    fs.mkdirSync(path.dirname(LOG_ARQUIVO), { recursive: true });
    try {
      const st = fs.statSync(LOG_ARQUIVO);
      if (st.size > 256 * 1024) {
        try { fs.renameSync(LOG_ARQUIVO, LOG_ARQUIVO + '.1'); } catch (e) { fs.unlinkSync(LOG_ARQUIVO); }
      }
    } catch (e) { }
    fs.appendFileSync(LOG_ARQUIVO, JSON.stringify(ev) + '\n', 'utf8');
  } catch (e) { }
}

function registrar(tipo, detalhes = {}, severidade = 'media') {
  if (!iniciado || !ativo) return;
  tipo = String(tipo || '').slice(0, 48);
  if (!/^[a-z0-9_]{3,48}$/.test(tipo)) return;
  const det = limparValor(detalhes) || {};
  const chave = tipo + '|' + JSON.stringify(det);
  if (vistos.has(chave)) return;
  vistos.add(chave);
  if (vistos.size > 300) vistos = new Set([...vistos].slice(-150));

  const ev = {
    quando: new Date().toISOString(),
    tipo,
    severidade: ['baixa', 'media', 'alta'].includes(severidade) ? severidade : 'media',
    versao: (() => { try { return app.getVersion(); } catch (e) { return null; } })(),
    plataforma: process.platform,
    arch: process.arch,
    hwid: hwidAtual(),
    detalhes: det,
  };
  logLocal(ev);
  if (fila.length < MAX_FILA) fila.push({ ev, tentativas: 0 });
  if (!enviando) flush();
}

async function enviar(item) {
  const token = (() => {
    try { return typeof opts.token === 'function' ? opts.token() : null; } catch (e) { return null; }
  })();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch(ENDPOINT, {
    method: 'POST',
    headers,
    body: JSON.stringify(item.ev),
    signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(8000) : undefined,
  });
  return !!(r && r.ok);
}

async function flush() {
  if (!ativo || enviando || !fila.length) return;
  enviando = true;
  try {
    // Até 4 por rodada: não segura o app e não inunda o servidor.
    for (let i = 0; i < 4 && fila.length; i++) {
      const item = fila[0];
      let ok = false;
      try { ok = await enviar(item); } catch (e) { ok = false; }
      if (ok) { fila.shift(); continue; }
      item.tentativas++;
      if (item.tentativas >= 4) fila.shift();
      break;
    }
  } finally {
    enviando = false;
  }
}

function detectarAmbiente() {
  if (!app.isPackaged) return;
  const flags = [];
  if (process.env.NODE_OPTIONS) flags.push('NODE_OPTIONS');
  if (process.env.VSCODE_INSPECTOR_OPTIONS) flags.push('VSCODE_INSPECTOR_OPTIONS');
  if (process.defaultApp) flags.push('defaultApp');
  const argv = Array.isArray(process.argv) ? process.argv : [];
  const execArgv = Array.isArray(process.execArgv) ? process.execArgv : [];
  for (const a of argv.concat(execArgv)) {
    const s = String(a);
    if (/^--inspect(?:-brk)?(?:=|$)/.test(s) || /^--remote-debugging-port(?:=|$)/.test(s) || /^--js-flags(?:=|$)/.test(s)) {
      if (flags.length < 12) flags.push(s.split('=')[0].slice(0, 40));
    }
  }
  if (flags.length) registrar('debug_flag', { flags }, 'alta');
  try {
    const appPath = app.getAppPath();
    if (!/[\\/]app\.asar$/i.test(String(appPath))) {
      registrar('app_fora_do_asar', { caminho: path.basename(String(appPath)).slice(0, 80) }, 'alta');
    }
  } catch (e) { }
  try {
    if (!/[\\/]app\.asar(?:[\\/]|$)/i.test(__dirname)) {
      registrar('codigo_fora_do_asar', { pasta: path.basename(__dirname).slice(0, 80) }, 'alta');
    }
  } catch (e) { }
}

function vigiarJanela(win) {
  try {
    if (!win || !win.webContents) return;
    win.webContents.on('devtools-opened', () => {
      registrar('devtools_aberto', { pagina: 'principal' }, 'media');
    });
  } catch (e) { }
}

function iniciar(o) {
  if (iniciado) return;
  iniciado = true;
  opts = o || {};
  ativo = !!app.isPackaged || process.env.VL_SEGURANCA_TESTE === '1';
  if (!ativo) return;
  detectarAmbiente();
  timer = setInterval(() => flush(), 30000);
  if (timer.unref) timer.unref();
}

function parar() {
  if (timer) clearInterval(timer);
  timer = null;
}

module.exports = { iniciar, registrar, vigiarJanela, flush, parar };
