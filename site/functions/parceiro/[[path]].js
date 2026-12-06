/**
 * /parceiro/vendas, /parceiro/link e /parceiro/como-funciona
 * — servem o mesmo HTML do painel; o parceiro.js escolhe a visão pela URL.
 */
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const asset = new URL('/parceiro.html', url.origin);
  const req = new Request(asset.toString(), { headers: context.request.headers });
  return context.env.ASSETS.fetch(req);
}

export async function onRequest(context) {
  if (context.request.method === 'GET' || context.request.method === 'HEAD') {
    return onRequestGet(context);
  }
  return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, HEAD' } });
}