/* admin-seguranca.js — aba Segurança: tentativas de adulteração detectadas pelo app.
 *
 * Lê GET /api/seguranca (exige admin) e mostra o registro do bucket privado.
 * Não é prova definitiva: é um log de tentativas. Nada é banido daqui.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NOMES = {
    debug_flag: 'Debug / inspect',
    devtools_aberto: 'DevTools aberto',
    node_options: 'NODE_OPTIONS',
    run_as_node: 'ELECTRON_RUN_AS_NODE',
    app_fora_do_asar: 'App fora do asar',
    codigo_fora_do_asar: 'Código fora do asar',
    config_ausente: 'Configuração ausente',
    licenca_assinatura_invalida: 'Licença com assinatura inválida',
    licenca_hwid: 'Licença de outro PC/HWID',
    licenca_conta_diferente: 'Licença de outra conta',
    relogio_alterado: 'Relógio alterado',
    update_assinatura: 'Atualização com assinatura inválida',
    update_arquivo: 'Arquivo de atualização inválido',
  };
  const CORES = { alta: 'alta', media: 'media', baixa: 'baixa' };
  let itens = [];
  let carregando = false;

  function quando(iso) {
    if (!iso) return '—';
    try {
      const ms = Date.now() - new Date(iso).getTime();
      const min = Math.floor(ms / 60000);
      if (min < 1) return 'agora';
      if (min < 60) return min + ' min atrás';
      const h = Math.floor(min / 60);
      if (h < 24) return h + ' h atrás';
      return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  }

  function detalheTxt(d) {
    if (!d) return '';
    try {
      const t = typeof d === 'string' ? d : JSON.stringify(d);
      return t.length > 220 ? t.slice(0, 220) + '…' : t;
    } catch (e) { return ''; }
  }

  function render() {
    const lista = $('seg-lista');
    if (!lista) return;
    const q = String(($('seg-busca') || {}).value || '').trim().toLowerCase();
    const sev = String(($('seg-filtro') || {}).value || '');
    const filtrados = itens.filter((x) => {
      if (sev && x.severidade !== sev) return false;
      if (!q) return true;
      return [x.tipo, x.hwid, x.versao, x.user_id].join(' ').toLowerCase().includes(q);
    });
    if (!filtrados.length) {
      lista.innerHTML = '<div class="adm-vazio"><b>Nenhuma tentativa registrada</b>Nada suspeito até agora.</div>';
      return;
    }
    lista.innerHTML = '<div class="seg-lista">' + filtrados.map((x) => {
      const nome = NOMES[x.tipo] || x.tipo;
      return '<article class="seg-item">' +
        '<div class="seg-top"><span class="seg-tag ' + (CORES[x.severidade] || 'media') + '">' + esc(x.severidade || 'media') + '</span>' +
        '<b>' + esc(nome) + '</b><span class="seg-quando">' + esc(quando(x.quando)) + '</span></div>' +
        '<div class="seg-meta">' +
        (x.versao ? 'versão ' + esc(x.versao) : '') +
        (x.hwid ? ' · hwid ' + esc(String(x.hwid).slice(0, 18)) : '') +
        (x.user_id ? ' · conta ' + esc(String(x.user_id).slice(0, 8)) + '…' : '') +
        (x.plataforma ? ' · ' + esc(x.plataforma) : '') +
        '</div>' +
        (detalheTxt(x.detalhes) ? '<div class="seg-det">' + esc(detalheTxt(x.detalhes)) + '</div>' : '') +
        '</article>';
    }).join('') + '</div>' +
      '<div class="seg-rodape">' + filtrados.length + ' evento(s) encontrado(s) · o IP é guardado só como hash curto.</div>';
  }

  async function carregar() {
    if (carregando) return;
    carregando = true;
    const lista = $('seg-lista');
    if (lista) lista.innerHTML = '<div class="adm-vazio">Lendo eventos de segurança...</div>';
    try {
      const s = await SUPABASE.sessaoValida();
      if (!s) throw new Error('Sessão expirada.');
      const r = await fetch('/api/seguranca?limite=100', { headers: { Authorization: 'Bearer ' + s.access_token }, cache: 'no-store' });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.erro || 'Falha ao ler o registro.');
      itens = Array.isArray(j.itens) ? j.itens : [];
      render();
    } catch (e) {
      if (lista) lista.innerHTML = '<div class="adm-vazio"><b>Não foi possível ler agora</b>' + esc(e.message || 'Tente novamente.') + '</div>';
    } finally {
      carregando = false;
    }
  }

  function montar() {
    const atualizar = $('seg-atualizar');
    if (atualizar) atualizar.onclick = () => carregar();
    const busca = $('seg-busca');
    if (busca) busca.oninput = render;
    const filtro = $('seg-filtro');
    if (filtro) filtro.onchange = render;
    window.segurancaCarregar = carregar;
    if ((location.hash || '').replace('#', '') === 'seguranca') setTimeout(carregar, 300);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
