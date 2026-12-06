/* parceiro-login.js — entrada exclusiva do revendedor.
 * A autenticação é a mesma do site (Supabase via /api/login), mas a página,
 * as mensagens e o destino são exclusivos da área de parceiros.
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const emailInput = $('pl-email');
  const senhaInput = $('pl-senha');
  const botao = $('pl-entrar');
  const msg = $('pl-msg');
  let enviando = false;

  function aviso(texto, ok) {
    msg.textContent = texto || '';
    msg.className = 'pl-msg' + (ok ? ' ok' : '');
  }

  function mostrarForm() {
    $('pl-checking').hidden = true;
    $('pl-denied').hidden = true;
    $('pl-form-wrap').hidden = false;
  }

  function mostrarDenied(email) {
    $('pl-checking').hidden = true;
    $('pl-form-wrap').hidden = true;
    $('pl-denied').hidden = false;
    $('pl-account').textContent = email ? 'Você está logado como ' + email + '.' : '';
    $('pl-account').hidden = !email;
  }

  async function verificarParceiro(s) {
    const r = await fetch(SUPABASE.URL + '/rest/v1/rpc/revendedor_painel', {
      method: 'POST',
      headers: {
        apikey: SUPABASE.KEY,
        Authorization: 'Bearer ' + s.access_token,
        'Content-Type': 'application/json',
      },
      body: '{}',
    });
    let j = null;
    try { j = await r.json(); } catch (e) { j = null; }
    if (!r.ok) return { ok: false, status: r.status, erro: (j && (j.message || j.erro)) || 'sem acesso' };
    return { ok: !!(j && j.ok && j.revendedor), dados: j };
  }

  async function sairParaLogin() {
    try { await SUPABASE.sair(); } catch (e) { }
    location.href = '/parceiro-entrar';
  }

  async function iniciar() {
    try {
      const s = await SUPABASE.sessaoValida();
      if (!s) { mostrarForm(); return; }

      // Já existe sessão: só entra se ela for de um parceiro ativo.
      $('pl-checking').hidden = false;
      $('pl-form-wrap').hidden = true;
      const v = await verificarParceiro(s);
      if (v.ok) { location.href = '/parceiro'; return; }
      mostrarDenied(s.user && s.user.email);
    } catch (e) {
      mostrarForm();
      aviso('Não consegui verificar sua sessão agora. Entre com sua conta para continuar.');
    }
  }

  async function entrar(ev) {
    ev.preventDefault();
    if (enviando) return;
    const email = String(emailInput.value || '').trim().toLowerCase();
    const senha = String(senhaInput.value || '');
    if (!email || !senha) { aviso('Preencha o e-mail e a senha.'); return; }

    enviando = true;
    botao.disabled = true;
    botao.textContent = 'Verificando acesso...';
    aviso('');

    try {
      const r = await SUPABASE.entrar(email, senha, true);
      if (!r || !r.success) {
        aviso((r && r.message) || 'E-mail ou senha incorretos.');
        return;
      }

      const s = await SUPABASE.sessaoValida();
      if (!s) { aviso('A sessão não foi criada. Tente de novo.'); return; }

      const v = await verificarParceiro(s);
      if (v.ok) { location.href = '/parceiro'; return; }

      // A conta existe, mas não é de revendedor: não deixa sessão "presa"
      // numa área restrita; volta para o formulário.
      try { await SUPABASE.sair(); } catch (e) { }
      aviso('Esta conta não tem acesso de revendedor. Peça liberação ao administrador.');
    } catch (e) {
      aviso('Não consegui entrar agora. Verifique sua internet e tente de novo.');
    } finally {
      enviando = false;
      botao.disabled = false;
      botao.textContent = 'Entrar no painel do parceiro';
    }
  }

  $('pl-form').addEventListener('submit', entrar);

  const OLHO_ABERTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg>';
  const OLHO_FECHADO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3l18 18"/><path d="M10.6 6.2A10.8 10.8 0 0 1 12 6c6.5 0 10 6 10 6a17.5 17.5 0 0 1-3.1 3.7M6.6 6.7C3.5 8.6 2 12 2 12s3.5 6 10 6a10 10 0 0 0 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  const olho = $('pl-eye');
  olho.addEventListener('click', () => {
    const mostrar = senhaInput.type === 'password';
    senhaInput.type = mostrar ? 'text' : 'password';
    olho.innerHTML = mostrar ? OLHO_FECHADO : OLHO_ABERTO;
    olho.setAttribute('aria-label', mostrar ? 'Ocultar senha' : 'Mostrar senha');
    olho.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
    olho.title = mostrar ? 'Ocultar senha' : 'Mostrar senha';
    senhaInput.focus();
  });

  $('pl-trocar').addEventListener('click', sairParaLogin);

  iniciar();
})();
