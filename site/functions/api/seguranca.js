/**
 * seguranca.js — registro de tentativas de adulteração do app.
 *
 * POST /api/seguranca
 *   Corpo JSON do app: { tipo, severidade, versao, hwid, plataforma, arch, detalhes, quando }
 *   Guarda um JSON pequeno no bucket privado `seguranca` do Storage.
 *   Não exige login (o app pode detectar adulteração antes do login), mas só
 *   aceita tipos conhecidos, campos curtos e aplica limite por IP.
 *
 * GET /api/seguranca?limite=100
 *   Somente administrador. Lista os eventos mais recentes para a aba Segurança.
 *
 * Nenhum dado pessoal de arquivo/tela/teclado é recebido. O IP é guardado só
 * como hash curto para correlação de abuso.
 */
import { exigirAdmin, responder, metodoPermitido, lerCorpo, garantirBucket, storageGravar, storageListar, storageLer, storageApagar } from './_admin.js';

const BUCKET = 'seguranca';
const TIPOS = new Set([
  'debug_flag', 'devtools_aberto', 'node_options', 'run_as_node',
  'app_fora_do_asar', 'codigo_fora_do_asar', 'config_ausente',
  'licenca_assinatura_invalida', 'licenca_hwid', 'licenca_conta_diferente',
  'relogio_alterado', 'update_assinatura', 'update_arquivo',
]);
const SEVERIDADES = new Set(['baixa', 'media', 'alta']);
const limitePorIp = new Map();

function limparTexto(v, max) {
  return String(v == null ? '' : v).replace(/[\x00-\x1f\x7f]/g, '').slice(0, max);
}
function limparDetalhes(v, nivel = 0) {
  if (v == null) return null;
  if (typeof v === 'string') return limparTexto(v, 160);
  if (typeof v === 'number' || typeof v === 'boolean') return v;
  if (nivel > 2) return null;
  if (Array.isArray(v)) return v.slice(0, 6).map((x) => limparDetalhes(x, nivel + 1));
  if (typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).slice(0, 12)) {
      if (!/^[a-z0-9_.-]{1,40}$/i.test(k)) continue;
      o[k] = limparDetalhes(v[k], nivel + 1);
    }
    return o;
  }
  return null;
}
function ipHash(request) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
  const primeiro = String(ip).split(',')[0].trim();
  if (!primeiro) return null;
  try {
    // hash simples só para correlação; não guarda o IP.
    let h = 2166136261;
    for (let i = 0; i < primeiro.length; i++) {
      h ^= primeiro.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return ('00000000' + (h >>> 0).toString(16)).slice(-8);
  } catch (e) { return null; }
}
function permitidoPorIp(request) {
  const ip = request.headers.get('cf-connecting-ip') || request.headers.get('x-forwarded-for') || '';
  const chave = String(ip).split(',')[0].trim() || 'sem-ip';
  const agora = Date.now();
  const janela = 60 * 1000;
  const atual = limitePorIp.get(chave);
  if (!atual || agora - atual.inicio > janela) {
    limitePorIp.set(chave, { inicio: agora, n: 1 });
    return true;
  }
  atual.n++;
  return atual.n <= 30;
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const bloqueio = metodoPermitido(request, ['GET']);
  if (bloqueio) return bloqueio;
  const admin = await exigirAdmin(request, env);
  if (!admin.ok) return responder({ ok: false, erro: admin.erro }, admin.status);

  const url = new URL(request.url);
  let limite = Number(url.searchParams.get('limite') || 100);
  if (!Number.isFinite(limite)) limite = 100;
  limite = Math.min(200, Math.max(1, Math.round(limite)));

  const { base, svc } = admin;
  const objetos = await storageListar(base, svc, BUCKET, '', limite);
  const lidos = await Promise.all(objetos.slice(0, limite).map(async (o) => {
    const d = await storageLer(base, svc, BUCKET, o.name);
    if (!d) return null;
    return {
      nome: o.name,
      quando: d.quando || o.created_at || null,
      tipo: limparTexto(d.tipo, 48),
      severidade: SEVERIDADES.has(d.severidade) ? d.severidade : 'media',
      versao: limparTexto(d.versao, 24),
      plataforma: limparTexto(d.plataforma, 16),
      arch: limparTexto(d.arch, 16),
      hwid: limparTexto(d.hwid, 80) || null,
      detalhes: limparDetalhes(d.detalhes),
      user_id: limparTexto(d.user_id, 48) || null,
      ip_hash: limparTexto(d.ip_hash, 16) || null,
    };
  }));
  const itens = lidos.filter(Boolean).sort((a, b) => String(b.quando).localeCompare(String(a.quando)));
  return responder({ ok: true, itens, limite });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const bloqueio = metodoPermitido(request, ['POST']);
  if (bloqueio) return bloqueio;

  const base = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = String(env.SUPABASE_SERVICE || '');
  if (!base || !svc) return responder({ ok: false, erro: 'Banco não configurado.' }, 500);
  if (!permitidoPorIp(request)) return responder({ ok: false, erro: 'Muitos eventos.' }, 429);

  // Não deixa subir payload grande.
  const tamanho = Number(request.headers.get('content-length') || 0);
  if (tamanho > 8192) return responder({ ok: false, erro: 'Payload grande.' }, 413);

  const corpo = await lerCorpo(request);
  if (!corpo || typeof corpo !== 'object') return responder({ ok: false, erro: 'Corpo inválido.' }, 400);

  const tipo = limparTexto(corpo.tipo, 48);
  if (!TIPOS.has(tipo)) return responder({ ok: false, erro: 'Tipo inválido.' }, 400);
  const severidade = SEVERIDADES.has(corpo.severidade) ? corpo.severidade : 'media';
  const versao = limparTexto(corpo.versao, 24);
  const plataforma = limparTexto(corpo.plataforma, 16);
  const arch = limparTexto(corpo.arch, 16);
  const hwid = limparTexto(corpo.hwid, 80);
  const detalhes = limparDetalhes(corpo.detalhes);

  // Se veio um token válido, associa o evento ao usuário (sem guardar e-mail).
  let userId = null;
  const auth = request.headers.get('Authorization') || '';
  const m = /^Bearer\s+(\S+)$/i.exec(auth.trim());
  if (m) {
    try {
      const r = await fetch(base + '/auth/v1/user', {
        headers: { apikey: svc, Authorization: 'Bearer ' + m[1] },
        signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(5000) : undefined,
      });
      if (r.ok) {
        const u = await r.json();
        if (u && u.id) userId = String(u.id).slice(0, 48);
      }
    } catch (e) { }
  }

  try {
    await garantirBucket(base, svc, BUCKET);
    const quando = new Date().toISOString();
    const nome = quando.replace(/[:.]/g, '-') + '-' + Math.random().toString(36).slice(2, 8) + '.json';
    const ok = await storageGravar(base, svc, BUCKET, nome, {
      quando,
      tipo,
      severidade,
      versao,
      plataforma,
      arch,
      hwid: hwid || null,
      detalhes,
      user_id: userId,
      ip_hash: ipHash(request),
    });
    if (!ok) return responder({ ok: false, erro: 'Não foi possível gravar.' }, 503);
    return responder({ ok: true }, 202);
  } catch (e) {
    return responder({ ok: false, erro: 'Falha ao gravar.' }, 503);
  }
}

export async function onRequestDelete(context) {
  const { request, env } = context;
  const admin = await exigirAdmin(request, env);
  if (!admin.ok) return responder({ ok: false, erro: admin.erro }, admin.status);
  const corpo = await lerCorpo(request);
  const nomes = Array.isArray(corpo && corpo.nomes) ? corpo.nomes.slice(0, 50).filter((n) => /^[A-Za-z0-9._-]{10,120}$/.test(String(n))) : [];
  if (!nomes.length) return responder({ ok: false, erro: 'Informe os nomes.' }, 400);
  const ok = await storageApagar(admin.base, admin.svc, BUCKET, nomes.map((n) => String(n)));
  return responder({ ok });
}

export async function onRequest(context) {
  if (context.request.method === 'GET') return onRequestGet(context);
  if (context.request.method === 'POST') return onRequestPost(context);
  if (context.request.method === 'DELETE') return onRequestDelete(context);
  return responder({ ok: false, erro: 'Use GET, POST ou DELETE.' }, 405);
}

// Exportado só para teste local do módulo (Cloudflare não usa).
export const _test = { limparDetalhes, ipHash, TIPOS, BUCKET };
