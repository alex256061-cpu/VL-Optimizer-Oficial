/**
 * /r/<codigo> — link curto de revendedor.
 *
 * Ex.: /r/victor -> redireciona para /?ref=victor
 *
 * Só redireciona se o código existir e estiver ativo em public.revendedores.
 * A validação no checkout/PIX é feita de novo no servidor; este redirect é só
 * para o link ficar bonito e evitar mandar quem clicou para um código inválido.
 */

import { limite, ipDe } from '../api/_limite.js';

const CODIGO_RE = /^[a-z0-9_-]{3,30}$/;

function pagina404() {
  return new Response(
    '<!doctype html><meta charset="utf-8"><title>Link inválido</title>' +
    '<body style="font-family:system-ui;background:#070608;color:#f5f1f6;display:grid;place-items:center;height:100vh;margin:0">' +
    '<div style="text-align:center"><h1 style="margin:0 0 8px">Link inválido</h1>' +
    '<p style="color:#a99fb4">Este link de indicação não existe ou foi desativado.</p>' +
    '<a href="/" style="color:#ff5b66">Voltar para o site</a></div></body>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }
  );
}

export async function onRequest({ request, env, params }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
  }

  // Evita varredura de códigos/link spam; o limite é por instância (KV seria global).
  const bloqueio = limite('ref:' + ipDe(request), 60, 60 * 1000);
  if (bloqueio) {
    return new Response('Muitas tentativas. Tente de novo em alguns minutos.', {
      status: 429,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  }

  const codigo = String((params && params.codigo) || '').trim().toLowerCase();
  if (!CODIGO_RE.test(codigo)) return pagina404();

  const base = String(env.SUPABASE_URL || '').replace(/\/+$/, '');
  const svc = String(env.SUPABASE_SERVICE || '');
  if (!base || !svc) return pagina404();

  let ativo = false;
  try {
    const url = base + '/rest/v1/revendedores?codigo=eq.' + encodeURIComponent(codigo) +
      '&select=codigo,ativo&limit=1';
    const r = await fetch(url, { headers: { apikey: svc, Authorization: 'Bearer ' + svc } });
    if (r.ok) {
      const lista = await r.json();
      ativo = !!(Array.isArray(lista) && lista[0] && lista[0].ativo === true);
    }
  } catch (e) {
    ativo = false;
  }
  if (!ativo) return pagina404();

  const site = String(env.SITE_URL || 'https://vl-optimizer.pages.dev').replace(/\/+$/, '');
  return new Response(null, {
    status: 302,
    headers: {
      Location: site + '/?ref=' + encodeURIComponent(codigo),
      'Cache-Control': 'no-store',
    },
  });
}
