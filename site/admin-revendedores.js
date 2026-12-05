/* admin-revendedores.js — aba Revendedores do painel.
 *
 * Fala só com as RPCs admin_revendedores/admin_revendedor_salvar/
 * admin_comissao_pagar. Todas checam sou_admin() no banco; o cliente só mostra.
 */
(function () {
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const brl = (n) => 'R$ ' + Number(n || 0).toFixed(2).replace('.', ',');
  const data = (iso) => {
    if (!iso) return '—';
    try { return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }); } catch (e) { return '—'; }
  };

  let editando = null;
  let carregado = false;

  async function rpc(nome, corpo) {
    const s = await SUPABASE.sessaoValida();
    if (!s) throw new Error('sessão expirada');
    const r = await fetch(SUPABASE.URL + '/rest/v1/rpc/' + nome, {
      method: 'POST',
      headers: {
        apikey: SUPABASE.KEY,
        Authorization: 'Bearer ' + s.access_token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(corpo || {}),
    });
    const txt = await r.text();
    let j = null;
    try { j = txt ? JSON.parse(txt) : null; } catch (e) { j = { raw: txt }; }
    if (!r.ok) throw new Error((j && (j.message || j.erro)) || 'falha');
    if (j && j.ok === false) throw new Error(j.erro || 'falha');
    return j;
  }

  function linkDe(codigo) {
    return location.origin + '/r/' + encodeURIComponent(codigo);
  }

  function aviso(msg, tipo) {
    const el = $('rev-aviso');
    if (!el) return;
    el.textContent = msg || '';
    el.className = 'adm-aviso' + (tipo ? ' ' + tipo : '');
  }

  function linha(r) {
    const link = linkDe(r.codigo);
    const ativo = r.ativo === true;
    return '<tr data-id="' + r.id + '">' +
      '<td><b>' + esc(r.nome || r.codigo) + '</b><br><small style="color:var(--adm-dim)">' + esc(r.email || 'sem e-mail de acesso ao painel') + '</small>' +
        (r.ultima_venda ? '<br><small style="color:var(--adm-dim)">última venda: ' + data(r.ultima_venda) + '</small>' : '') + '</td>' +
      '<td><div class="rev-link"><span>/r/' + esc(r.codigo) + '</span><button type="button" data-copiar="' + esc(link) + '">copiar</button></div>' +
        '<small style="color:var(--adm-dim)">' + esc(link) + '</small></td>' +
      '<td><span class="num">' + String(Number(r.comissao_percent || 0)).replace('.', ',') + '%</span></td>' +
      '<td><span class="num">' + (r.vendas || 0) + '</span><br><small style="color:var(--adm-dim)">' + brl(r.vendido) + '</small></td>' +
      '<td><b style="color:' + (Number(r.comissao_pendente) > 0 ? '#ffb547' : 'var(--adm-dim)') + '">' + brl(r.comissao_pendente) + '</b></td>' +
      '<td><div style="display:flex;gap:6px;flex-wrap:wrap">' +
        '<button class="adm-acao" type="button" data-editar="' + r.id + '">Editar</button>' +
        '<button class="adm-acao" type="button" data-status="' + r.id + '">' + (ativo ? 'Desativar' : 'Ativar') + '</button>' +
        (Number(r.comissao_pendente) > 0 ? '<button class="adm-acao ok" type="button" data-pagar="' + r.id + '">Pagar comissão</button>' : '') +
      '</div></td></tr>';
  }

  function pintar(lista) {
    const tb = $('rev-lista');
    if (!tb) return;
    const arr = (Array.isArray(lista) ? lista : []).slice().sort((a, b) => String(a.codigo || '').localeCompare(String(b.codigo || '')));
    if (!arr.length) {
      tb.innerHTML = '<tr><td colspan="6"><div class="adm-vazio"><b>Nenhum revendedor ainda</b>Clique em “+ Novo revendedor” para criar o primeiro link.</div></td></tr>';
      return;
    }
    tb.innerHTML = arr.map(linha).join('');
    tb.querySelectorAll('[data-copiar]').forEach((b) => {
      b.onclick = async () => {
        try { await navigator.clipboard.writeText(b.dataset.copiar); b.textContent = 'copiado'; }
        catch (e) { b.textContent = 'falhou'; }
        setTimeout(() => { b.textContent = 'copiar'; }, 1800);
      };
    });
    tb.querySelectorAll('[data-editar]').forEach((b) => {
      b.onclick = () => {
        const r = arr.find((x) => String(x.id) === String(b.dataset.editar));
        if (r) abrirForm(r);
      };
    });
    tb.querySelectorAll('[data-status]').forEach((b) => {
      b.onclick = async () => {
        const r = arr.find((x) => String(x.id) === String(b.dataset.status));
        if (!r) return;
        try {
          await rpc('admin_revendedor_salvar', {
            p_codigo: r.codigo, p_nome: r.nome, p_email: r.email,
            p_comissao: r.comissao_percent, p_ativo: !r.ativo,
          });
          await carregar();
        } catch (e) { aviso('Não foi possível: ' + e.message, 'erro'); }
      };
    });
    tb.querySelectorAll('[data-pagar]').forEach((b) => {
      b.onclick = async () => {
        const r = arr.find((x) => String(x.id) === String(b.dataset.pagar));
        if (!r) return;
        if (!confirm('Marcar a comissão pendente de ' + brl(r.comissao_pendente) + ' como PAGA para ' + (r.nome || r.codigo) + '?')) return;
        try {
          const ret = await rpc('admin_comissao_pagar', { p_revendedor_id: Number(r.id), p_pago: true });
          aviso('Comissão de ' + brl(ret && ret.pendente) + ' pendente restante.', 'ok');
          await carregar();
        } catch (e) { aviso('Não foi possível: ' + e.message, 'erro'); }
      };
    });
  }

  async function carregar() {
    try {
      const d = await rpc('admin_revendedores', {});
      carregado = true;
      const resumo = (d && d.resumo) || {};
      $('rev-total').textContent = resumo.total ?? '—';
      $('rev-total-d').textContent = (resumo.ativos ?? 0) + ' ativos';
      $('rev-vendas').textContent = resumo.vendas ?? '—';
      $('rev-vendas-d').textContent = 'comissão total ' + brl(resumo.comissao_total);
      $('rev-pendente').textContent = brl(resumo.comissao_pendente);
      $('rev-pendente-d').textContent = 'a pagar aos revendedores';
      pintar(d && d.lista);
      if (!avisoAtual()) aviso('');
    } catch (e) {
      const msg = String(e && e.message || '');
      if (/admin_revendedores|does not exist|schema cache|sem permissao/i.test(msg)) {
        aviso('Aba pronta. Falta rodar o SQL supabase-revendedores.sql no Supabase para ativar os dados.', 'erro');
      } else {
        aviso('Não foi possível carregar: ' + msg, 'erro');
      }
      $('rev-lista').innerHTML = '<tr><td colspan="6"><div class="adm-vazio"><b>Dados indisponíveis</b>Confira se o SQL de revendedores foi aplicado no Supabase.</div></td></tr>';
    }
  }

  function avisoAtual() {
    const el = $('rev-aviso');
    return el ? el.textContent.trim() : '';
  }

  function abrirForm(r) {
    editando = r || null;
    $('rev-form').hidden = false;
    $('rev-form-titulo').textContent = r ? 'Editar ' + (r.nome || r.codigo) : 'Novo revendedor';
    $('rev-codigo').value = r ? r.codigo : '';
    $('rev-codigo').readOnly = !!r;
    $('rev-nome').value = r ? (r.nome || '') : '';
    $('rev-email').value = r ? (r.email || '') : '';
    $('rev-comissao').value = r ? Number(r.comissao_percent || 0) : 20;
    $('rev-ativo').checked = r ? r.ativo !== false : true;
    $('rev-form').scrollIntoView({ behavior: 'smooth', block: 'center' });
    $('rev-nome').focus();
  }

  function fecharForm() {
    editando = null;
    $('rev-form').hidden = true;
    aviso('');
  }

  $('rev-novo')?.addEventListener('click', () => abrirForm(null));
  $('rev-cancelar')?.addEventListener('click', fecharForm);

  $('rev-salvar')?.addEventListener('click', async () => {
    const codigo = $('rev-codigo').value.trim().toLowerCase();
    const nome = $('rev-nome').value.trim();
    const email = $('rev-email').value.trim();
    const comissao = Number($('rev-comissao').value || 0);
    const ativo = $('rev-ativo').checked;
    if (!/^[a-z0-9_-]{3,30}$/.test(codigo)) { aviso('Código inválido: use 3 a 30 letras minúsculas, números, - ou _.', 'erro'); return; }
    if (!nome) { aviso('Digite o nome do revendedor.', 'erro'); return; }
    if (!(comissao >= 0 && comissao <= 100)) { aviso('A comissão precisa ficar entre 0 e 100%.', 'erro'); return; }
    const b = $('rev-salvar');
    b.disabled = true; b.textContent = 'Salvando...';
    try {
      await rpc('admin_revendedor_salvar', {
        p_codigo: codigo, p_nome: nome, p_email: email || null,
        p_comissao: comissao, p_ativo: ativo,
      });
      fecharForm();
      await carregar();
      aviso('Revendedor salvo. Link: ' + linkDe(codigo), 'ok');
    } catch (e) {
      aviso('Não foi possível salvar: ' + e.message, 'erro');
    }
    b.disabled = false; b.textContent = 'Salvar revendedor';
  });

  // A própria aba carrega ao clicar (admin.js já troca a seção; aqui só busca).
  const nav = document.querySelector('.adm-item[data-tab="revendedores"]');
  if (nav) nav.addEventListener('click', () => { setTimeout(() => { if (!carregado) carregar(); }, 30); });
  if ((location.hash || '').replace('#', '') === 'revendedores') setTimeout(() => { if (!carregado) carregar(); }, 500);
})();
