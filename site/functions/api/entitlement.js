/**
 * functions/api/entitlement.js — assinatura Ed25519 da LICENÇA do VL.
 *
 * GET/POST /api/entitlement
 *   Authorization: Bearer <access_token do Supabase>
 *   body: { hwid, board?, device? }
 *
 * Devolve { payload, assinatura, claims } assinado com
 * VL_ENTITLEMENT_PRIVATE_KEY. O app verifica com a chave pública Ed25519
 * embutida na marca (chaveEntitlementPublica).
 *
 * A decisão de plano continua no servidor: esta Function autentica o token e
 * chama a RPC verificar_pc com o token do usuário. Ela NÃO usa service_role para
 * decidir plano; só a RPC do banco, que já checa o PC e o plano.
 *
 * Se a chave privada não estiver configurada, responde 503; o app cai para o
 * cache assinado (offline) ou para o plano grátis — nunca para pro inventado.
 */

const SUPABASE_FALLBACK = 'https://wsmropvlmnyegpvmyndn.supabase.co';
const ANON_FALLBACK = 'sb_publishable_7yffHvepz_e7LCm3BvL55w_euYmiX6o';
const DIAS_OFFLINE = 7;
const DIA_MS = 24 * 60 * 60 * 1000;
const FREE_FEATURES = ['painel', 'jogos', 'fps', 'gargalo', 'hardware', 'inicializacao', 'sobre', 'quick-opt'];
// Limite simples por isolate. O cliente chama 1x a cada 5 min (e o cache
// segura), então 60/min por IP não atrapalha ninguém; reduz abuso de subrequests.
const JANELA = new Map();
function limitado(ip) {
  const agora = Date.now();
  const arr = (JANELA.get(ip) || []).filter((t) => agora - t < 60000);
  arr.push(agora);
  JANELA.set(ip, arr);
  return arr.length > 60;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
};

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: CORS });
}

function b64url(bytes) {
  let s = '';
  const b = new Uint8Array(bytes);
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function bytesDoB64url(s) {
  const t = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  const pad = t.length % 4 ? '='.repeat(4 - (t.length % 4)) : '';
  return Uint8Array.from(atob(t + pad), (c) => c.charCodeAt(0));
}

async function assinar(payload, env) {
  const b64 = String(env.VL_ENTITLEMENT_PRIVATE_KEY || '').trim();
  if (!b64) return null;
  const der = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'Ed25519' }, false, ['sign']);
  const corpo = new TextEncoder().encode(payload);
  const sig = await crypto.subtle.sign('Ed25519', key, corpo);
  return b64url(sig);
}

function expirada(iso) {
  if (!iso) return false;
  const t = Date.parse(iso);
  return Number.isFinite(t) && t <= Date.now();
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (request.method !== 'GET' && request.method !== 'POST') return json({ ok: false, erro: 'Use POST.' }, 405);
  const ip = String(request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '?').split(',')[0].trim();
  if (limitado(ip)) return json({ ok: false, erro: 'Muitas tentativas. Espere um pouco.' }, 429);

  const auth = String(request.headers.get('Authorization') || '');
  if (!/^Bearer\s+\S+$/i.test(auth)) return json({ ok: false, erro: 'Faça login.' }, 401);

  let body = {};
  if (request.method === 'POST') {
    try { body = await request.json(); } catch (e) { body = {}; }
  }
  const hwid = String((body && body.hwid) || '').trim();
  const board = String((body && body.board) || '').trim().slice(0, 120);
  const device = String((body && body.device) || '').trim().slice(0, 80);
  if (!hwid || hwid.length > 120) return json({ ok: false, erro: 'HWID inválido.' }, 400);

  const base = String(env.SUPABASE_URL || SUPABASE_FALLBACK).replace(/\/+$/, '');
  const anon = String(env.SUPABASE_ANON || env.SUPABASE_ANON_KEY || ANON_FALLBACK);
  const h = { apikey: anon, Authorization: auth, 'Content-Type': 'application/json' };

  let user;
  try {
    const r = await fetch(base + '/auth/v1/user', { headers: h });
    if (!r.ok) return json({ ok: false, erro: 'Sessão inválida.' }, 401);
    user = await r.json();
  } catch (e) {
    return json({ ok: false, erro: 'Servidor indisponível.' }, 502);
  }
  if (!user || typeof user.id !== 'string' || !user.id) return json({ ok: false, erro: 'Sessão inválida.' }, 401);

  let d = null;
  try {
    const r = await fetch(base + '/rest/v1/rpc/verificar_pc', {
      method: 'POST',
      headers: h,
      body: JSON.stringify({ p_hwid: hwid, p_board: board || null, p_device: device || null }),
    });
    if (r.ok) d = await r.json();
    else if (r.status === 401) return json({ ok: false, erro: 'Sessão inválida.' }, 401);
    // 500/502/503/429/404 da RPC NÃO podem virar licença free assinada: um
    // cliente pago perderia o pro silenciosamente. Devolve 502 para o cliente
    // manter o cache assinado válido; sem cache ele fica no grátis.
    else return json({ ok: false, erro: 'Servidor indisponível.' }, 502);
  } catch (e) {
    return json({ ok: false, erro: 'Servidor indisponível.' }, 502);
  }

  const plano = d && typeof d === 'object' ? d : {};
  const pro = plano.success === true && plano.plan === 'pro' && !plano.expirada && !expirada(plano.licenseExpiresAt);
  const features = pro
    ? (Array.isArray(plano.features) && plano.features.length ? plano.features.slice(0, 40) : ['*'])
    : FREE_FEATURES.slice();
  const validade = pro && plano.licenseExpiresAt ? Date.parse(plano.licenseExpiresAt) : NaN;
  const offlineUntil = pro
    ? Math.min(Date.now() + DIAS_OFFLINE * DIA_MS, Number.isFinite(validade) ? validade : Infinity)
    : 0;

  const claims = {
    v: 1,
    uid: user.id,
    email: typeof user.email === 'string' ? user.email : null,
    hwid,
    plan: pro ? 'pro' : 'free',
    features,
    lifetime: !!(pro && plano.lifetime),
    licenseExpiresAt: pro ? (plano.licenseExpiresAt || null) : null,
    offlineUntil,
    pcBound: !!(plano && plano.pcBound),
    reason: pro ? null : (plano.reason || null),
    issuedAt: Date.now(),
  };

  const payload = JSON.stringify(claims);
  let signature = null;
  try { signature = await assinar(payload, env); } catch (e) { signature = null; }
  if (!signature) return json({ ok: false, erro: 'Assinatura de licença indisponível.' }, 503);

  return json({
    ok: true,
    payload: b64url(new TextEncoder().encode(payload)),
    assinatura: signature,
    claims,
  });
}

export async function onRequestGet(context) {
  return onRequest(context);
}
