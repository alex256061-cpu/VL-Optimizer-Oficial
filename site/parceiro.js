/* parceiro.js — painel premium do parceiro.
 * A identidade vem do Supabase (auth.uid no RPC revendedor_painel); a página
 * nunca escolhe o revendedor por código/e-mail. Só apresenta os dados.
 */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (n) => {
    try { return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(n) || 0); }
    catch (e) { return 'R$ ' + (Number(n) || 0).toFixed(2).replace('.', ','); }
  };
  const inteiro = (n) => {
    try { return new Intl.NumberFormat('pt-BR').format(Number(n) || 0); }
    catch (e) { return String(Number(n) || 0); }
  };
  const dataHora = (iso) => {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' · ' +
        d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    } catch (e) { return '—'; }
  };
  const plano = (p) => /vital/i.test(String(p || '')) ? 'Vitalício' : 'Mensal';
  const primeiroNome = (n) => String(n || '').trim().split(/\s+/)[0] || 'parceiro';
  const timing = () => (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 0 : 850;

  const DEMO_KEY = 'vl-parceiro-demo';
  const demoParam = new URLSearchParams(location.search).get('demo');
  if (demoParam === '1') { try { localStorage.setItem(DEMO_KEY, '1'); } catch (e) { } }
  let demoAtivo = (() => { try { return localStorage.getItem(DEMO_KEY) === '1'; } catch (e) { return false; } })();

  let dados = null;
  let sessaoAtual = null;
  let filtro = 'todas';
  let busca = '';
  let carregando = false;

  function toast(msg) {
    const t = $('pp-toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => t.classList.remove('on'), 2600);
  }

  function animarNumero(el, alvo, formatador) {
    if (!el) return;
    const destino = Number(alvo) || 0;
    const ms = timing();
    if (!ms) { el.textContent = formatador(destino); return; }
    const inicio = performance.now();
    function passo(agora) {
      const p = Math.min(1, (agora - inicio) / ms);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = formatador(destino * eased);
      if (p < 1) requestAnimationFrame(passo);
    }
    requestAnimationFrame(passo);
  }

  function mostrarGate(titulo, texto, opcoes) {
    const o = opcoes || {};
    $('pp-gate').hidden = false;
    $('pp-app').hidden = true;
    $('pp-gate-spin').hidden = true;
    $('pp-gate-title').textContent = titulo;
    $('pp-gate-text').textContent = texto;
    $('pp-gate-account').hidden = !o.email;
    $('pp-gate-account').textContent = o.email || '';
    $('pp-gate-actions').hidden = false;
    $('pp-gate-retry').hidden = !o.retry;
    $('pp-gate-trocar').hidden = !o.trocar;
  }

  function prepararGate() {
    $('pp-gate').hidden = false;
    $('pp-app').hidden = true;
    $('pp-gate-spin').hidden = false;
    $('pp-gate-title').textContent = 'Verificando acesso...';
    $('pp-gate-text').textContent = 'Validando sua conta de parceiro.';
    $('pp-gate-account').hidden = true;
    $('pp-gate-actions').hidden = true;
  }

  function abrirMenu(abrir) {
    const side = $('pp-side');
    const overlay = $('pp-overlay');
    const btn = $('pp-menu');
    if (!side || !overlay || !btn) return;
    side.classList.toggle('is-open', abrir);
    overlay.classList.toggle('is-on', abrir);
    btn.setAttribute('aria-expanded', abrir ? 'true' : 'false');
  }

  function fecharMenu() { abrirMenu(false); }

  async function sessao() {
    const s = await SUPABASE.sessaoValida();
    if (!s) { location.href = '/parceiro-entrar'; return null; }
    return s;
  }


  // Dados fictícios do modo demonstração. Nada aqui é gravado no banco nem
  // entra em comissão; serve só para o parceiro entender o painel.
  function dadosDemo(pct) {
    const base = [
      { h: 2, cliente: 'm***s@gmail.com', plano: 'mensal', valor: 40, pago: false },
      { h: 18, cliente: 'j***a@hotmail.com', plano: 'vitalicio', valor: 99, pago: false },
      { h: 30, cliente: 'l***r@gmail.com', plano: 'mensal', valor: 40, pago: false },
      { h: 52, cliente: 'g***o@outlook.com', plano: 'mensal', valor: 40, pago: true },
      { h: 76, cliente: 'a***l@gmail.com', plano: 'vitalicio', valor: 99, pago: true },
      { h: 100, cliente: 'r***z@yahoo.com', plano: 'mensal', valor: 40, pago: true },
      { h: 130, cliente: 'p***o@gmail.com', plano: 'mensal', valor: 40, pago: true }
    ];
    const vendas = base.map((v, i) => ({
      id: 9000 + i,
      criado_em: new Date(Date.now() - v.h * 3600000).toISOString(),
      cliente: v.cliente,
      plano: v.plano,
      valor: v.valor,
      comissao_valor: Number((v.valor * pct / 100).toFixed(2)),
      comissao_paga: v.pago,
      metodo: 'pix'
    }));
    const total = vendas.reduce((s, v) => s + v.valor, 0);
    const com = vendas.reduce((s, v) => s + v.comissao_valor, 0);
    const paga = vendas.filter((v) => v.comissao_paga).reduce((s, v) => s + v.comissao_valor, 0);
    return {
      vendas,
      resumo: {
        vendas: vendas.length,
        total_vendido: total,
        comissao_total: Number(com.toFixed(2)),
        comissao_paga: Number(paga.toFixed(2)),
        comissao_pendente: Number((com - paga).toFixed(2))
      }
    };
  }

  function mostrarDemoUI() {
    const bar = $('pp-demo');
    if (bar) bar.hidden = false;
    const live = $('pp-live-status');
    if (live) {
      live.classList.add('demo');
      live.innerHTML = '<i></i> Modo demonstração';
    }
  }

  async function carregarPainel() {
    if (carregando) return;
    carregando = true;
    prepararGate();
    $('pp-conteudo').hidden = true;

    try {
      const s = await sessao();
      if (!s) return;
      sessaoAtual = s;
      const r = await fetch(SUPABASE.URL + '/rest/v1/rpc/revendedor_painel', {
        method: 'POST',
        headers: {
          apikey: SUPABASE.KEY,
          Authorization: 'Bearer ' + s.access_token,
          'Content-Type': 'application/json',
        },
        body: '{}',
      });
      const txt = await r.text();
      let j = null;
      try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = { raw: txt }; }
      if (!r.ok) throw new Error((j && (j.message || j.erro)) || 'sem acesso');
      if (!j || !j.ok || !j.revendedor) throw new Error('sem acesso de revendedor');
      dados = j;

      const rev = j.revendedor;
      let resumo = j.resumo || {};
      const pct = Number(rev.comissao_percent) || 0;
      if (demoAtivo) {
        const ficticio = dadosDemo(pct);
        resumo = ficticio.resumo;
        j.resumo = resumo;
        j.vendas = ficticio.vendas;
        dados = j;
        mostrarDemoUI();
      }
      const nome = rev.nome || rev.codigo || 'Parceiro';
      const primeiro = primeiroNome(nome);

      $('pp-nome').textContent = nome;
      $('pp-saudacao').innerHTML = 'Bem-vindo, <span>' + esc(primeiro) + '</span> 👋';
      $('pp-sub').textContent = 'Seu link está trabalhando por você. Acompanhe suas vendas e comissões em tempo real.';
      $('pp-side-nome').textContent = nome;
      $('pp-side-email').textContent = rev.email || '';
      $('pp-avatar').textContent = String(nome).charAt(0).toUpperCase();
      $('pp-codigo').textContent = rev.codigo || '';
      $('pp-side-pct').textContent = String(pct).replace('.', ',') + '%';
      $('pp-side-bar').style.width = Math.max(0, Math.min(100, pct)) + '%';
      $('pp-commission-pill').textContent = String(pct).replace('.', ',') + '%';
      $('pp-ring-pct').textContent = String(pct).replace('.', ',') + '%';
      $('pp-commission-total').textContent = brl(resumo.comissao_total);
      $('pp-commission-pending').textContent = brl(resumo.comissao_pendente);
      $('pp-ring').style.background = 'conic-gradient(#ffb547 ' + (pct * 3.6) + 'deg, rgba(255,255,255,.07) 0deg)';

      const link = location.origin + '/r/' + encodeURIComponent(rev.codigo || '');
      $('pp-link').value = link;
      $('pp-link-2').value = link;

      animarNumero($('pp-vendas'), resumo.vendas || 0, (v) => inteiro(Math.round(v)));
      animarNumero($('pp-vendido'), resumo.total_vendido || 0, brl);
      animarNumero($('pp-pendente'), resumo.comissao_pendente || 0, brl);
      animarNumero($('pp-pago'), resumo.comissao_paga || 0, brl);

      $('pp-vendas-foot').textContent = (Number(resumo.vendas) || 0) === 1 ? 'venda confirmada' : 'vendas confirmadas';
      $('pp-vendas-count').textContent = inteiro(resumo.vendas || 0) + ' no total';

      const pend = Number(resumo.comissao_pendente) || 0;
      if (pend > 0) {
        $('pp-status-txt').textContent = 'Você tem ' + brl(pend) + ' a receber';
      } else if (Number(resumo.vendas) > 0) {
        $('pp-status-txt').textContent = 'Tudo em dia';
      } else {
        $('pp-status-txt').textContent = 'Pronto para começar';
      }

      renderizarVendas();
      $('pp-carregando').hidden = true;
      $('pp-gate').hidden = true;
      $('pp-app').hidden = false;
      $('pp-conteudo').hidden = false;
      document.title = 'Painel do parceiro · ' + nome + ' · ' + ROTA_CFG.titulo + (demoAtivo ? ' · Demonstração' : '');
    } catch (e) {
      const msg = String(e && e.message || '');
      const email = sessaoAtual && sessaoAtual.user && sessaoAtual.user.email;
      if (/sem acesso de revendedor/i.test(msg)) {
        mostrarGate(
          'Acesso restrito',
          'Esta conta não está vinculada como parceiro. O painel é exclusivo para revendedores cadastrados.',
          { email: email || '', trocar: !!email }
        );
      } else if (/sessão|sessao|login|401|jwt/i.test(msg)) {
        location.href = '/parceiro-entrar';
        return;
      } else {
        mostrarGate('Não consegui verificar agora', 'A conexão falhou. Tente de novo em instantes.', { retry: true, trocar: !!email, email: email || '' });
      }
    }
    carregando = false;
  }

  function vendasFiltradas() {
    const lista = Array.isArray(dados && dados.vendas) ? dados.vendas : [];
    const q = busca.trim().toLowerCase();
    return lista.filter((v) => {
      const pago = v.comissao_paga === true;
      if (filtro === 'pagas' && !pago) return false;
      if (filtro === 'pendentes' && pago) return false;
      if (!q) return true;
      const alvo = [v.cliente, v.plano, v.metodo, v.criado_em].join(' ').toLowerCase();
      return alvo.indexOf(q) >= 0;
    });
  }

  function linhaVenda(v) {
    const pago = v.comissao_paga === true;
    const cliente = v.cliente || '***';
    const inicial = String(cliente).charAt(0).toUpperCase();
    const vital = /vital/i.test(String(v.plano || ''));
    return '<tr>' +
      '<td data-label="Cliente"><div class="pp-client"><span class="pp-client-av">' + esc(inicial) + '</span><div><b>' + esc(cliente) + '</b><small>venda confirmada</small></div></div></td>' +
      '<td data-label="Data"><span class="pp-date">' + esc(dataHora(v.criado_em)) + '</span></td>' +
      '<td data-label="Plano"><span class="pp-plan' + (vital ? ' vital' : '') + '">' + esc(plano(v.plano)) + '</span></td>' +
      '<td data-label="Venda"><span class="pp-money">' + esc(brl(v.valor)) + '</span></td>' +
      '<td data-label="Comissão"><span class="pp-money comm">' + esc(brl(v.comissao_valor)) + '</span></td>' +
      '<td data-label="Status"><span class="pp-status ' + (pago ? 'pago' : 'pendente') + '">' + (pago ? 'Pago' : 'Pendente') + '</span></td>' +
      '</tr>';
  }

  function renderizarVendas() {
    const tb = $('pp-vendas-lista');
    const lista = vendasFiltradas();
    const total = Array.isArray(dados && dados.vendas) ? dados.vendas.length : 0;
    $('pp-vendas-count').textContent = inteiro(total) + (total === 1 ? ' venda' : ' vendas');

    if (!lista.length) {
      const vazio = total === 0
        ? '<div class="pp-empty"><div class="pp-empty-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3h2l2.4 10.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.6L21 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/></svg></div><b>Nenhuma venda ainda</b><small>Compartilhe seu link. Quando alguém comprar por ele, a venda aparece aqui.</small></div>'
        : '<div class="pp-empty"><div class="pp-empty-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.5-4.5"/></svg></div><b>Nada encontrado</b><small>Tente outro filtro ou outro termo de busca.</small></div>';
      tb.innerHTML = '<tr><td colspan="6">' + vazio + '</td></tr>';
      return;
    }
    tb.innerHTML = lista.map(linhaVenda).join('');
  }

  function copiarLink() {
    const valor = $('pp-link').value || $('pp-link-2').value || '';
    if (!valor) return;
    const ok = () => toast('Link copiado!');
    const fallback = () => {
      try {
        const ta = document.createElement('textarea');
        ta.value = valor; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok();
      } catch (e) { toast('Não consegui copiar. Selecione o link e copie manualmente.'); }
    };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(valor).then(ok).catch(fallback);
    } else fallback();
  }

  // Filtros
  document.querySelectorAll('.pp-filter').forEach((b) => {
    b.addEventListener('click', () => {
      filtro = b.dataset.filter || 'todas';
      document.querySelectorAll('.pp-filter').forEach((x) => {
        x.classList.toggle('is-on', x === b);
        x.setAttribute('aria-selected', x === b ? 'true' : 'false');
      });
      renderizarVendas();
    });
  });

  const buscaInput = $('pp-busca');
  if (buscaInput) buscaInput.addEventListener('input', () => { busca = buscaInput.value; renderizarVendas(); });

  ['pp-copiar', 'pp-copiar-2', 'pp-top-copy'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('click', copiarLink);
  });

  const sair = $('pp-sair');
  if (sair) sair.addEventListener('click', async () => {
    try { localStorage.removeItem(DEMO_KEY); } catch (e) { }
    try { await SUPABASE.sair(); } catch (e) { }
    location.href = '/';
  });

  const menu = $('pp-menu');
  if (menu) menu.addEventListener('click', () => abrirMenu(!$('pp-side').classList.contains('is-open')));
  const overlay = $('pp-overlay');
  if (overlay) overlay.addEventListener('click', fecharMenu);


  // Cada item do menu é uma página real. O Cloudflare serve o mesmo HTML
  // para /parceiro/* e aqui mostramos só a visão da rota.
  const ROTAS = {
    overview: { nav: 'inicio', breadcrumb: 'Visão geral', titulo: 'Visão geral', eyebrow: 'Painel', sub: 'Seu resumo de parceiro, comissão e movimentação.' },
    vendas: { nav: 'vendas', breadcrumb: 'Minhas vendas', titulo: 'Minhas vendas', eyebrow: 'Movimento', sub: 'Todas as vendas confirmadas pelo seu link, com filtro e busca.' },
    link: { nav: 'link', breadcrumb: 'Meu link', titulo: 'Meu link', eyebrow: 'Divulgação', sub: 'Seu link exclusivo de indicação, pronto para compartilhar.' },
    como: { nav: 'como', breadcrumb: 'Como funciona', titulo: 'Como funciona', eyebrow: 'Passo a passo', sub: 'Entenda como a indicação, a venda e a comissão funcionam.' }
  };
  function rotaAtual() {
    // Rotas por consulta: /parceiro?pagina=vendas|link|como
    const pg = new URLSearchParams(location.search).get('pagina');
    if (pg === 'vendas' || pg === 'link' || pg === 'como') return pg;
    // Compatibilidade se um dia Cloudflare servir caminhos bonitos.
    const p = location.pathname.replace(/\/+$/, '');
    if (p.endsWith('/vendas')) return 'vendas';
    if (p.endsWith('/link')) return 'link';
    if (p.endsWith('/como-funciona')) return 'como';
    return 'overview';
  }
  const ROTA_ATUAL = rotaAtual();
  const ROTA_CFG = ROTAS[ROTA_ATUAL] || ROTAS.overview;

  function aplicarRota() {
    document.body.classList.add('pp-view-' + ROTA_ATUAL);
    document.querySelectorAll('.pp-nav-item').forEach((a) => {
      a.classList.toggle('is-active', a.dataset.nav === ROTA_CFG.nav);
    });
    const bc = $('pp-breadcrumb-atual');
    if (bc) bc.textContent = ROTA_CFG.breadcrumb;
    const head = $('pp-view-head');
    if (head) {
      if (ROTA_ATUAL === 'overview') head.hidden = true;
      else {
        head.hidden = false;
        $('pp-view-eyebrow').textContent = ROTA_CFG.eyebrow;
        $('pp-view-title').textContent = ROTA_CFG.titulo;
        $('pp-view-sub').textContent = ROTA_CFG.sub;
      }
    }
  }
  aplicarRota();

  // Sombra do topo ao rolar
  const main = document.querySelector('.pp-main');
  if (main) {
    let ticking = false;
    main.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const scrolled = main.scrollTop > 6 || window.scrollY > 6;
        document.querySelector('.pp-topbar').style.borderBottomColor = scrolled ? 'rgba(255,255,255,.1)' : 'rgba(255,255,255,.055)';
      });
    }, { passive: true });
  }

  const retry = $('pp-gate-retry');
  if (retry) retry.addEventListener('click', carregarPainel);

  const trocar = $('pp-gate-trocar');
  if (trocar) trocar.addEventListener('click', async () => {
    try { localStorage.removeItem(DEMO_KEY); } catch (e) { }
    try { await SUPABASE.sair(); } catch (e) { }
    location.href = '/parceiro-entrar';
  });

  const sairDemo = $('pp-demo-sair');
  if (sairDemo) sairDemo.addEventListener('click', () => {
    try { localStorage.removeItem(DEMO_KEY); } catch (e) { }
    const pg = new URLSearchParams(location.search).get('pagina');
    location.href = '/parceiro' + (pg ? '?pagina=' + encodeURIComponent(pg) : '');
  });

  carregarPainel();
})();
