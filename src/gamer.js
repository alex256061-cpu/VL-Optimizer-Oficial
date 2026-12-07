// ── Aba Gamer ──
// Mira na tela (desenho em crosshair-draw.js, janela no main.js), cores do jogo (auxiliar no
// main.js), Jogar FiveM com servidores favoritos e o treino de mira (aim.js). Nada aqui entra no
// processo do jogo. Usa ipcRenderer, toast() e escapeHtml() do script do dashboard.
(function () {
  const XH = window.VLCrosshair;
  const SWATCHES = ['#00ff6a', '#00ffff', '#ffff00', '#ff00ff', '#ff3b3b', '#ff8c00', '#ffffff'];
  const PROFILES_KEY = 'vl-xh-profiles';
  const SHAPE_KEYS = ['model', 'color', 'size', 'thick', 'gap', 'dot', 'outline', 'outlineColor', 'outlineW', 'opacity'];
  const st = { drawn: false, timer: null, data: null, cfg: null, sendT: null, pending: {}, capture: false, mounted: false };
  const $ = (id) => document.getElementById(id);
  const esc = (s) => (typeof escapeHtml === 'function' ? escapeHtml(s) : String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])));

  // Presets da tela do jogo (cores, clarear o escuro, temperatura). O main.js valida os números.
  const LOOKS = [
    { id: 'vibrante', name: 'Vibrante', desc: 'Cores mais vivas para destacar quem aparece na tela.', pct: 55, gamma: 0, temp: 0 },
    { id: 'noite', name: 'FiveM Night', desc: 'Clareia o escuro e esfria a imagem para jogar à noite na cidade.', pct: 25, gamma: 45, temp: 20 },
    { id: 'competitivo', name: 'Competitivo', desc: 'Cor viva e sombras mais claras: fica mais fácil ver quem está no escuro.', pct: 45, gamma: 25, temp: 0 },
  ];
  const VIB_SLIDERS = [
    ['pct', 'Cores', 0, 100],
    ['gamma', 'Clarear o escuro', 0, 100],
    ['temp', 'Temperatura', -50, 50],
  ];
  const SLIDERS = [
    ['size', 'Tamanho', 1, 40],
    ['thick', 'Espessura', 1, 10],
    ['gap', 'Espaço no meio', 0, 30],
    ['opacity', 'Opacidade', 20, 100, '%'],
  ];

  function skeleton() {
    $('gm-root').innerHTML = `
      <div class="fpm-card gm-xh">
        <div class="fpm-card-hdr"><div><div class="fpm-title">Mira na tela</div>
          <div class="fpm-sub">Uma mira desenhada por cima do jogo, no centro do monitor. Não recebe clique, não tira o foco e não entra no jogo.</div></div>
          <div class="toggle" id="gm-xh-on" role="switch" tabindex="0" aria-label="Mostrar a mira na tela"></div></div>
        <div class="gm-xh-body">
          <div class="gm-prev">
            <div class="gm-prev-row">
              <div class="gm-prev-box"><canvas id="gm-prev-real"></canvas><span>Tamanho real</span></div>
              <div class="gm-prev-box"><canvas id="gm-prev-zoom"></canvas><span>Ampliada 4×</span></div>
            </div>
            <div class="gm-state" id="gm-xh-state"></div>
          </div>
          <div class="gm-ctrl">
            <div class="gm-field"><div class="gm-lbl">Cor</div>
              <div class="gm-swatches" id="gm-swatches">${SWATCHES.map(c => `<button data-c="${c}" style="--c:${c}" aria-label="Cor ${c}"></button>`).join('')}
                <label class="gm-color" title="Outra cor"><input type="color" id="gm-color" aria-label="Escolher outra cor"></label></div></div>
            ${SLIDERS.map(([k, label, min, max, unit]) => `
              <div class="gm-field"><div class="gm-lbl">${label}<b id="gm-v-${k}"></b></div>
                <input type="range" class="gm-range" id="gm-r-${k}" min="${min}" max="${max}" step="1" data-k="${k}" data-unit="${unit || 'px'}"></div>`).join('')}
            <div class="gm-chips">
              <button class="gm-chip" id="gm-dot" aria-pressed="false">Ponto no centro</button>
              <button class="gm-chip" id="gm-outline" aria-pressed="false">Contorno</button>
              <label class="gm-color sm" id="gm-oc-wrap" title="Cor do contorno"><input type="color" id="gm-oc" aria-label="Cor do contorno"></label>
              <div class="gm-seg" id="gm-ow" aria-label="Espessura do contorno">${[1, 2, 3].map(n => `<button data-w="${n}">${n}px</button>`).join('')}</div>
            </div>
            <div class="gm-field"><div class="gm-lbl">Ajuste fino da posição<b id="gm-v-off"></b></div>
              <div class="gm-nudge">
                <button data-d="x-1" title="Esquerda">◀</button><button data-d="x1" title="Direita">▶</button>
                <button data-d="y-1" title="Cima">▲</button><button data-d="y1" title="Baixo">▼</button>
                <button data-d="0" class="gm-nudge-reset">Centro</button>
              </div></div>
          </div>
        </div>

        <div class="fpm-show-t">Modelos</div>
        <div class="gm-models" id="gm-models">${XH.MODELS.map(m => `<button class="gm-model" data-id="${m.id}" title="${esc(m.name)}"><canvas></canvas><span>${esc(m.name)}</span></button>`).join('')}</div>

        <div class="gm-opts">
          <div class="gm-opt"><div><div class="gm-opt-t">Só com o jogo na frente</div><div class="gm-opt-d">Some quando você sai do jogo (Alt+Tab). Desligado, fica sempre no centro da tela.</div></div>
            <div class="toggle" id="gm-only" role="switch" tabindex="0" aria-label="Mostrar a mira só com o jogo na frente"></div></div>
          <div class="gm-opt"><div><div class="gm-opt-t">Atalho para ligar e desligar</div><div class="gm-opt-d" id="gm-hk-d">Funciona dentro do jogo.</div></div>
            <div class="gm-hk"><button class="fpm-btn ghost" id="gm-hk">--</button><button class="fpm-btn ghost" id="gm-hk-clear" title="Sem atalho">Sem atalho</button></div></div>
          <div class="gm-opt" id="gm-mon-row" hidden><div><div class="gm-opt-t">Monitor</div><div class="gm-opt-d">Em qual monitor a mira aparece.</div></div>
            <select class="fpm-select" id="gm-mon" aria-label="Monitor da mira"></select></div>
        </div>

        <div class="gm-prof">
          <div class="fpm-show-t">Meus perfis</div>
          <div class="gm-prof-list" id="gm-prof-list"></div>
          <div class="gm-prof-add">
            <input class="gm-input" id="gm-prof-name" maxlength="24" placeholder="Nome do perfil (ex.: FiveM pistola)">
            <button class="fpm-btn ghost" id="gm-prof-save">Salvar a mira atual</button>
          </div>
          <div class="gm-prof-add">
            <input class="gm-input" id="gm-code" maxlength="400" placeholder="Código de mira de um amigo (VL1-...)" aria-label="Código de mira">
            <button class="fpm-btn ghost" id="gm-code-apply">Usar código</button>
            <button class="fpm-btn ghost" id="gm-code-copy">Copiar o meu</button>
          </div>
        </div>

        <div class="fpm-note">Aparece com o jogo em <b>janela</b> ou <b>tela cheia sem bordas</b>. Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima. A mira é uma janela do Windows e não entra no jogo, mas <b>muitas cidades de GTA RP proíbem mira externa nas regras</b>: confira as regras do servidor antes de usar.</div>
      </div>

      <div class="fpm-grid gm-grid">
        <div class="fpm-card">
          <div class="fpm-card-hdr"><div><div class="fpm-title">Tela do jogo</div>
            <div class="fpm-sub">Cores mais vivas, escuro mais claro e temperatura da imagem só enquanto o jogo está na frente. Saiu do jogo, a tela volta ao normal.</div></div>
            <div class="toggle" id="gm-vib-on" role="switch" tabindex="0" aria-label="Ligar a tela do jogo"></div></div>
          <div class="gm-looks" id="gm-looks">${LOOKS.map(l => `<button data-look="${l.id}" title="${esc(l.desc)}"><b>${esc(l.name)}</b><span>${esc(l.desc)}</span></button>`).join('')}
            <button data-look="custom" disabled><b>Personalizado</b><span>Os seus valores nas réguas abaixo.</span></button></div>
          ${VIB_SLIDERS.map(([k, label, min, max]) => `
            <div class="gm-field"><div class="gm-lbl">${label}<b id="gm-vib-v-${k}"></b></div>
              <input type="range" class="gm-range gm-vib-r" id="gm-vib-r-${k}" data-k="${k}" min="${min}" max="${max}" step="5"></div>`).join('')}
          <div class="gm-vib-act"><button class="fpm-btn ghost" id="gm-vib-test">Testar por 3 segundos</button><span class="gm-state" id="gm-vib-state"></span></div>
          <div class="fpm-note" id="gm-vib-note"></div>
        </div>

        <div class="fpm-card">
          <div class="fpm-card-hdr"><div><div class="fpm-title">Jogar FiveM</div>
            <div class="fpm-sub">Abre o FiveM já com o modo automático do VL e, se quiser, direto na sua cidade.</div></div></div>
          <button class="fpm-btn gm-play" id="gm-play">Abrir FiveM</button>
          <div class="gm-opt gm-opt-flat"><div><div class="gm-opt-t">Ligar o modo automático junto</div><div class="gm-opt-d" id="gm-auto-d">Com o jogo aberto: plano de energia de desempenho, navegador e Discord com prioridade baixa e apps de nuvem fechados. Tudo volta quando o jogo fecha.</div></div>
            <div class="toggle" id="gm-auto" role="switch" tabindex="0" aria-label="Ligar o modo automático ao abrir o FiveM"></div></div>
          <div class="fpm-show-t">Servidores favoritos</div>
          <div class="gm-srv-list" id="gm-srv-list"></div>
          <div class="gm-srv-add">
            <input class="gm-input" id="gm-srv-name" maxlength="32" placeholder="Nome (ex.: Minha cidade)">
            <input class="gm-input" id="gm-srv-addr" maxlength="120" placeholder="cfx.re/join/abc123 ou IP:porta">
            <button class="fpm-btn ghost" id="gm-srv-add">Adicionar</button>
          </div>
          <div class="fpm-note">O link <b>cfx.re/join/...</b> fica no Discord ou no site da cidade. Se você só tem o comando do F8 (<b>connect ...</b>), cole ele inteiro.</div>
        </div>
      </div>

      <div class="fpm-card gm-aim">
        <div class="fpm-card-hdr"><div><div class="fpm-title">Treino de mira</div>
          <div class="fpm-sub">Aquecimento rápido antes de jogar e um jeito de medir: compare o resultado antes e depois de mexer no mouse, na sensibilidade ou nas otimizações.</div></div></div>
        <div id="aim-root"></div>
      </div>`;

    // Mira
    const on = $('gm-xh-on');
    on.addEventListener('click', () => set({ on: !st.cfg.on }, true));
    keyToggle(on);
    $('gm-swatches').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (b) set({ color: b.dataset.c }); });
    $('gm-color').addEventListener('input', (e) => set({ color: e.target.value }));
    document.querySelectorAll('#gm-root .gm-ctrl .gm-range').forEach(r => r.addEventListener('input', () => set({ [r.dataset.k]: Number(r.value) })));
    $('gm-dot').addEventListener('click', () => set({ dot: !st.cfg.dot }, true));
    $('gm-outline').addEventListener('click', () => set({ outline: !st.cfg.outline }, true));
    $('gm-oc').addEventListener('input', (e) => set({ outlineColor: e.target.value }));
    $('gm-ow').addEventListener('click', (e) => { const b = e.target.closest('button[data-w]'); if (b) set({ outlineW: Number(b.dataset.w) }, true); });
    document.querySelector('#gm-root .gm-nudge').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-d]');
      if (!b) return;
      const d = b.dataset.d;
      if (d === '0') set({ offX: 0, offY: 0 }, true);
      else if (d[0] === 'x') set({ offX: clamp(st.cfg.offX + Number(d.slice(1)), -50, 50) }, true);
      else set({ offY: clamp(st.cfg.offY + Number(d.slice(1)), -50, 50) }, true);
    });
    $('gm-models').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-id]');
      if (!b) return;
      const m = XH.model(b.dataset.id);
      set({ model: m.id, ...m.def }, true);
    });
    const only = $('gm-only');
    only.addEventListener('click', () => set({ onlyGame: !st.cfg.onlyGame }, true));
    keyToggle(only);
    $('gm-mon').addEventListener('change', (e) => set({ displayId: e.target.value ? Number(e.target.value) : null }, true));
    $('gm-hk').addEventListener('click', startCapture);
    $('gm-hk-clear').addEventListener('click', () => set({ hotkey: '' }, true));
    document.addEventListener('keydown', onCaptureKey, true);
    $('gm-prof-save').addEventListener('click', saveProfile);
    $('gm-prof-list').addEventListener('click', onProfileClick);
    $('gm-code-apply').addEventListener('click', applyCode);
    $('gm-code-copy').addEventListener('click', copyCode);

    // Tela do jogo
    const vib = $('gm-vib-on');
    vib.addEventListener('click', async () => {
      const r = await ipcRenderer.invoke('gamer-vibrance-set', { on: !st.data.vibrance.on });
      if (r && r.success) { st.data.vibrance = r.vibrance; render(); toast(r.vibrance.on ? 'Tela do jogo ligada: vale quando o jogo estiver na frente.' : 'Tela do jogo desligada.'); }
      else if (r && r.error) toast(r.error);
    });
    keyToggle(vib);
    let vibT;
    const sendLook = () => { clearTimeout(vibT); const v = st.data.vibrance; vibT = setTimeout(() => ipcRenderer.invoke('gamer-vibrance-set', { pct: v.pct, gamma: v.gamma, temp: v.temp }), 250); };
    document.querySelectorAll('#gm-root .gm-vib-r').forEach(r => r.addEventListener('input', () => {
      st.data.vibrance[r.dataset.k] = Number(r.value);
      st.vibEdit = Date.now();
      renderVib();
      sendLook();
    }));
    $('gm-looks').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-look]');
      const l = b && LOOKS.find(x => x.id === b.dataset.look);
      if (!l) return;
      Object.assign(st.data.vibrance, { pct: l.pct, gamma: l.gamma, temp: l.temp });
      st.vibEdit = Date.now();
      renderVib();
      clearTimeout(vibT);
      await ipcRenderer.invoke('gamer-vibrance-set', { pct: l.pct, gamma: l.gamma, temp: l.temp });
      const r = await ipcRenderer.invoke('gamer-vibrance-preview', { pct: l.pct, gamma: l.gamma, temp: l.temp });
      if (r && r.success) toast(`${l.name}: olhe a tela, ele fica por 3 segundos e volta sozinho.${st.data.vibrance.on ? '' : ' Ligue a chave para valer no jogo.'}`);
    });
    $('gm-vib-test').addEventListener('click', async () => {
      const v = st.data.vibrance;
      const r = await ipcRenderer.invoke('gamer-vibrance-preview', { pct: v.pct, gamma: v.gamma, temp: v.temp });
      if (r && r.success) toast('Olhe a tela: ela muda por 3 segundos e volta sozinha.');
      else if (r && r.error) toast(r.error);
    });

    // FiveM
    $('gm-play').addEventListener('click', () => play(null));
    const auto = $('gm-auto');
    auto.addEventListener('click', () => { auto.classList.toggle('on'); auto.setAttribute('aria-checked', String(auto.classList.contains('on'))); try { localStorage.setItem('vl-play-auto', auto.classList.contains('on') ? '1' : '0'); } catch (e) {} });
    keyToggle(auto);
    const autoOn = (localStorage.getItem('vl-play-auto') || '1') === '1';
    auto.classList.toggle('on', autoOn);
    auto.setAttribute('aria-checked', String(autoOn));
    $('gm-srv-add').addEventListener('click', addServer);
    $('gm-srv-addr').addEventListener('keydown', (e) => { if (e.key === 'Enter') addServer(); });
    $('gm-srv-list').addEventListener('click', onServerClick);

    if (window.VLAim) window.VLAim.mount($('aim-root'));
    drawThumbs();
    st.drawn = true;
  }

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  function keyToggle(el) { el.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); el.click(); } }); }
  const vibLabel = (p) => (p === 0 ? 'Normal' : `${p}% · ${p <= 30 ? 'suave' : p <= 60 ? 'média' : p <= 85 ? 'forte' : 'máxima'}`);
  const VIB_LABEL = {
    pct: vibLabel,
    gamma: (g) => (g === 0 ? 'Normal' : `+${g}% · ${g <= 25 ? 'leve' : g <= 55 ? 'médio' : 'forte'}`),
    temp: (t) => (t === 0 ? 'Neutra' : t > 0 ? `Mais fria (${t})` : `Mais quente (${-t})`),
  };
  const hotkeyText = (h) => (h ? h.replace('CommandOrControl', 'Ctrl').replace(/^num(\d)$|\+num(\d)$/, (m, a, b) => (b ? '+Num ' + b : 'Num ' + a)).replace(/\+/g, ' + ') : 'Nenhum');

  // ── Mira: mudança local na hora, envio ao main agrupado ──
  function set(patch, now) {
    Object.assign(st.cfg, patch);
    Object.assign(st.pending, patch);
    renderXh();
    clearTimeout(st.sendT);
    st.sendT = setTimeout(flush, now ? 0 : 80);
  }
  async function flush() {
    const patch = st.pending;
    st.pending = {};
    if (!Object.keys(patch).length) return;
    const r = await ipcRenderer.invoke('gamer-crosshair-set', patch);
    if (!r || !r.success) { toast((r && r.error) || 'Não foi possível salvar a mira.'); poll(); return; }
    if (!Object.keys(st.pending).length) st.cfg = r.crosshair;
    st.data.crosshair = r.crosshair;
    st.data.hotkeyOk = r.hotkeyOk;
    if (r.warning) toast(r.warning);
    else if ('on' in patch) toast(r.crosshair.on ? (r.crosshair.onlyGame ? 'Mira ligada: aparece quando o jogo estiver na frente.' : 'Mira ligada no centro da tela.') : 'Mira desligada.');
    renderXh();
  }

  function drawCanvas(canvas, cssW, cssH, cfg, scale, bgFill) {
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(cssW * dpr), H = Math.round(cssH * dpr);
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; canvas.style.width = cssW + 'px'; canvas.style.height = cssH + 'px'; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    if (bgFill) bgFill(ctx, W, H);
    XH.draw(ctx, cfg, W / 2, H / 2, scale);
    canvas.style.opacity = String((cfg.opacity || 100) / 100);
  }
  // Fundo metade céu claro, metade cena escura: dá para ver a mira nos dois.
  const sceneBg = (ctx, W, H) => {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#9bb7cf'); g.addColorStop(1, '#6d8aa3');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W / 2, H);
    ctx.fillStyle = '#1d1f24'; ctx.fillRect(W / 2, 0, W - W / 2, H);
  };

  function drawThumbs() {
    st.thumbColor = st.cfg ? st.cfg.color : null;
    document.querySelectorAll('#gm-models .gm-model').forEach(b => {
      const m = XH.model(b.dataset.id);
      // Na miniatura o traço sai com pelo menos 2 px depois de reduzido: com 1 px o contorno escuro
      // apaga o desenho (o "Anel largo" é reduzido para caber).
      const cfg = { model: m.id, ...m.def, color: st.cfg ? st.cfg.color : '#00ff6a', outline: true, outlineColor: '#000000', outlineW: 1, opacity: 100 };
      const dpr = window.devicePixelRatio || 1;
      const scale = Math.min(2.5, (26 * dpr) / XH.extent(cfg));
      cfg.thick = Math.max(m.def.thick, Math.ceil(2 / scale));
      drawCanvas(b.querySelector('canvas'), 64, 52, cfg, scale, null);
      b.querySelector('canvas').style.opacity = '1';
    });
  }

  function renderXh() {
    const c = st.cfg, d = st.data;
    if (!c || !d) return;
    const on = $('gm-xh-on');
    on.classList.toggle('on', c.on); on.setAttribute('aria-checked', String(c.on));
    // As prévias: tamanho real e ampliada. O "pixel real" é o do monitor do VL (o zoom da janela
    // entra no devicePixelRatio). A opacidade vai no desenho, para o fundo da cena não sumir junto.
    const op = c.opacity / 100;
    for (const [cv, sc] of [[$('gm-prev-real'), 1], [$('gm-prev-zoom'), 4]]) {
      drawCanvas(cv, 150, 150, c, sc, sceneBg);
      cv.style.opacity = '1';
      if (op < 1) drawCanvasAlpha(cv, c, sc, op);
    }
    if (st.thumbColor !== c.color) drawThumbs();

    document.querySelectorAll('#gm-swatches button[data-c]').forEach(b => b.classList.toggle('on', b.dataset.c.toLowerCase() === c.color));
    $('gm-color').value = c.color;
    for (const [k, , , , unit] of SLIDERS) {
      const r = $('gm-r-' + k);
      if (document.activeElement !== r) r.value = c[k];
      $('gm-v-' + k).textContent = `${c[k]}${unit || ' px'}`;
    }
    $('gm-dot').setAttribute('aria-pressed', String(c.dot)); $('gm-dot').classList.toggle('on', c.dot);
    $('gm-outline').setAttribute('aria-pressed', String(c.outline)); $('gm-outline').classList.toggle('on', c.outline);
    $('gm-oc').value = c.outlineColor;
    $('gm-oc-wrap').classList.toggle('off', !c.outline);
    document.querySelectorAll('#gm-ow button').forEach(b => { b.classList.toggle('on', Number(b.dataset.w) === c.outlineW); b.disabled = !c.outline; });
    $('gm-v-off').textContent = c.offX || c.offY ? `${c.offX > 0 ? '+' : ''}${c.offX}, ${c.offY > 0 ? '+' : ''}${c.offY} px` : 'no centro';
    document.querySelectorAll('#gm-models .gm-model').forEach(b => b.classList.toggle('on', b.dataset.id === c.model));
    const only = $('gm-only');
    only.classList.toggle('on', c.onlyGame); only.setAttribute('aria-checked', String(c.onlyGame));

    if (!st.capture) $('gm-hk').textContent = hotkeyText(c.hotkey);
    $('gm-hk-clear').disabled = !c.hotkey;
    $('gm-hk-d').textContent = !c.hotkey ? 'Sem atalho. Clique no botão e aperte a combinação (ex.: Ctrl + Alt + X).'
      : d.hotkeyOk === false ? 'Esse atalho está em uso por outro programa. Escolha outro.'
      : 'Aperte dentro do jogo para mostrar ou esconder a mira.';
    $('gm-hk-d').classList.toggle('err', !!c.hotkey && d.hotkeyOk === false);

    const mons = d.displays || [];
    $('gm-mon-row').hidden = mons.length < 2;
    const sel = $('gm-mon');
    const sig = mons.map(m => m.id + m.label).join('|');
    if (sel.dataset.sig !== sig) {
      sel.innerHTML = mons.map(m => `<option value="${m.primary ? '' : m.id}">${esc(m.label)}</option>`).join('');
      sel.dataset.sig = sig;
    }
    if (document.activeElement !== sel) sel.value = c.displayId == null || (mons.find(m => m.id === c.displayId) || {}).primary ? '' : String(c.displayId);

    const s = $('gm-xh-state');
    const fg = d.fg || {};
    if (!c.on) s.innerHTML = 'Desligada.' + (c.hotkey && d.hotkeyOk ? ` Liga também com <b>${esc(hotkeyText(c.hotkey))}</b>.` : '');
    else if (!c.onlyGame) s.innerHTML = '<span class="dot ok"></span>Na tela agora, no centro do monitor.';
    else if (fg.game) s.innerHTML = `<span class="dot ok"></span>Na tela agora, sobre <b>${esc(fg.exe)}</b>.`;
    else if (d.helper && d.helper.err && !d.helper.running) s.innerHTML = `<span class="dot err"></span>${esc(d.helper.err)}`;
    else s.innerHTML = '<span class="dot"></span>Ligada: aparece quando um jogo estiver na frente.';
    renderProfiles();
  }

  // Prévia com a opacidade escolhida: desenha o fundo e a mira por cima com transparência.
  function drawCanvasAlpha(canvas, cfg, scale, alpha) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    sceneBg(ctx, W, H);
    const tmp = document.createElement('canvas');
    tmp.width = W; tmp.height = H;
    XH.draw(tmp.getContext('2d'), cfg, W / 2, H / 2, scale);
    ctx.globalAlpha = alpha;
    ctx.drawImage(tmp, 0, 0);
    ctx.globalAlpha = 1;
  }

  // ── Atalho: captura a próxima combinação de teclas ──
  function startCapture() {
    st.capture = true;
    const b = $('gm-hk');
    b.textContent = 'Aperte as teclas…';
    b.classList.add('capturing');
    b.blur();
  }
  function onCaptureKey(e) {
    if (!st.capture) return;
    e.preventDefault(); e.stopPropagation();
    if (e.key === 'Escape') { endCapture(); return; }
    if (['Control', 'Alt', 'Shift', 'Meta', 'AltGraph'].includes(e.key)) return;
    let key = null;
    const code = e.code || '';
    if (/^Key[A-Z]$/.test(code)) key = code.slice(3);
    else if (/^Digit[0-9]$/.test(code)) key = code.slice(5);
    else if (/^F([1-9]|1[0-9]|2[0-4])$/.test(code)) key = code;
    else if (/^Numpad[0-9]$/.test(code)) key = 'num' + code.slice(6);
    else if (['Insert', 'Home', 'End', 'PageUp', 'PageDown', 'Delete'].includes(code)) key = code;
    if (!key) { toast('Essa tecla não serve de atalho. Use letras, números, F1–F12 ou Insert/Home/End.'); endCapture(); return; }
    const mods = [];
    if (e.ctrlKey) mods.push('CommandOrControl');
    if (e.altKey) mods.push('Alt');
    if (e.shiftKey) mods.push('Shift');
    endCapture();
    set({ hotkey: [...mods, key].join('+') }, true);
  }
  function endCapture() {
    st.capture = false;
    $('gm-hk').classList.remove('capturing');
    if (st.cfg) $('gm-hk').textContent = hotkeyText(st.cfg.hotkey);
  }

  // ── Perfis e código da mira ──
  function profiles() {
    try { const l = JSON.parse(localStorage.getItem(PROFILES_KEY) || '[]'); return Array.isArray(l) ? l.slice(0, 12) : []; } catch (e) { return []; }
  }
  function shapeOf(cfg) { const o = {}; for (const k of SHAPE_KEYS) o[k] = cfg[k]; return o; }
  function renderProfiles() {
    const list = profiles();
    $('gm-prof-list').innerHTML = list.length
      ? list.map((p, i) => `<span class="gm-prof-chip"><button data-i="${i}" data-act="use" title="Usar este perfil">${esc(p.name)}</button><button data-i="${i}" data-act="del" class="x" title="Apagar" aria-label="Apagar ${esc(p.name)}">×</button></span>`).join('')
      : '<span class="gm-empty">Nenhum perfil salvo. Ajuste a mira e salve com um nome para trocar rápido entre jogos.</span>';
  }
  function saveProfile() {
    const name = $('gm-prof-name').value.trim().slice(0, 24);
    if (!name) { toast('Dê um nome ao perfil.'); $('gm-prof-name').focus(); return; }
    const list = profiles().filter(p => p.name.toLowerCase() !== name.toLowerCase());
    if (list.length >= 12) { toast('Limite de 12 perfis. Apague um para salvar outro.'); return; }
    list.unshift({ name, cfg: shapeOf(st.cfg) });
    try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch (e) {}
    $('gm-prof-name').value = '';
    renderProfiles();
    toast(`Perfil "${name}" salvo.`);
  }
  function onProfileClick(e) {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const list = profiles(), p = list[Number(b.dataset.i)];
    if (!p) return;
    if (b.dataset.act === 'del') {
      list.splice(Number(b.dataset.i), 1);
      try { localStorage.setItem(PROFILES_KEY, JSON.stringify(list)); } catch (e2) {}
      renderProfiles();
      return;
    }
    set(shapeOf({ ...st.cfg, ...(p.cfg || {}) }), true);
    toast(`Perfil "${p.name}" aplicado.`);
  }
  // Código para compartilhar: VL1- + JSON em base64 (só o desenho). O main.js valida cada campo.
  function codeOf(cfg) {
    const json = JSON.stringify(shapeOf(cfg));
    return 'VL1-' + btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function applyCode() {
    const raw = $('gm-code').value.trim();
    const m = /^VL1-([A-Za-z0-9_-]{8,400})$/.exec(raw);
    let cfg = null;
    if (m) {
      try {
        let b = m[1].replace(/-/g, '+').replace(/_/g, '/');
        while (b.length % 4) b += '=';
        const o = JSON.parse(decodeURIComponent(escape(atob(b))));
        if (o && typeof o === 'object') { cfg = {}; for (const k of SHAPE_KEYS) if (k in o) cfg[k] = o[k]; }
      } catch (e) { cfg = null; }
    }
    if (!cfg || !Object.keys(cfg).length) { toast('Código de mira inválido. Ele começa com VL1-.'); return; }
    set(cfg, true);
    $('gm-code').value = '';
    toast('Mira do código aplicada.');
  }
  async function copyCode() {
    const code = codeOf(st.cfg);
    try { await navigator.clipboard.writeText(code); toast('Código copiado. Mande para um amigo colar em "Usar código".'); }
    catch (e) { $('gm-code').value = code; $('gm-code').select(); toast('Selecione e copie o código no campo.'); }
  }

  // ── Tela do jogo ──
  function renderVib() {
    const d = st.data, v = d.vibrance;
    const on = $('gm-vib-on');
    on.classList.toggle('on', v.on); on.setAttribute('aria-checked', String(v.on));
    for (const [k] of VIB_SLIDERS) {
      const r = $('gm-vib-r-' + k);
      if (document.activeElement !== r) r.value = v[k];
      $('gm-vib-v-' + k).textContent = VIB_LABEL[k](Number(r.value));
    }
    const look = LOOKS.find(l => l.pct === v.pct && l.gamma === v.gamma && l.temp === v.temp);
    document.querySelectorAll('#gm-looks button').forEach(b => b.classList.toggle('on', look ? b.dataset.look === look.id : b.dataset.look === 'custom'));
    const how = d.gpu === 'nv' ? 'As cores vão <b>pelo driver da NVIDIA</b> (o mesmo Digital Vibrance do Painel de Controle), só no monitor do jogo.'
      : d.gpu === 'amd' ? 'As cores vão <b>pelo driver da AMD</b> (a saturação do Adrenalin), só no monitor do jogo.'
      : 'As cores vão <b>pelo filtro de cor do Windows</b>, na tela toda enquanto o jogo estiver na frente.';
    $('gm-vib-note').innerHTML = `${how} O clarear e a temperatura mudam a curva de cor do monitor do jogo (qualquer placa) e funcionam melhor com o jogo em <b>janela ou tela cheia sem bordas</b>; com HDR ligado no Windows eles não mudam nada. Não mexe no jogo: seguro com anti-cheat. O VL parte do que você já usa no painel da placa e devolve ao sair.`;
    const s = $('gm-vib-state'), a = d.applied, fg = d.fg || {};
    if (a) s.innerHTML = `<span class="dot ok"></span>Aplicado agora${fg.game ? ` em <b>${esc(fg.exe)}</b>` : ' (teste)'}`;
    else if (v.on && d.helper && d.helper.err && !d.helper.running) s.innerHTML = `<span class="dot err"></span>${esc(d.helper.err)}`;
    else if (v.on) s.innerHTML = '<span class="dot"></span>Esperando um jogo na frente';
    else s.textContent = '';
  }

  // ── Jogar FiveM ──
  async function play(server) {
    const auto = $('gm-auto').classList.contains('on');
    const r = await ipcRenderer.invoke('gamer-play', { server, auto });
    if (!r || !r.success) { toast((r && r.error) || 'Não foi possível abrir o FiveM.'); return; }
    toast(`Abrindo o FiveM${server ? ' e entrando no servidor' : ''}${r.autoMode ? ' com o modo automático ligado' : ''}.`);
    st.data.autoMode = r.autoMode;
    renderPlay();
  }
  function renderPlay() {
    const d = st.data;
    $('gm-play').disabled = !d.fivem;
    $('gm-play').textContent = d.fivem ? 'Abrir FiveM' : 'FiveM não instalado';
    $('gm-auto-d').textContent = d.autoMode
      ? 'O modo automático já está ligado: ele age sozinho sempre que um jogo abre.'
      : 'Com o jogo aberto: plano de energia de desempenho, navegador e Discord com prioridade baixa e apps de nuvem fechados. Tudo volta quando o jogo fecha.';
    const list = d.servers || [];
    $('gm-srv-list').innerHTML = list.length
      ? list.map((s, i) => `<div class="gm-srv"><div class="gm-srv-l"><b>${esc(s.name)}</b><span>${esc(s.addr)}</span></div>
          <button class="fpm-btn" data-i="${i}" data-act="go"${d.fivem ? '' : ' disabled'}>Entrar</button>
          <button class="fpm-btn ghost" data-i="${i}" data-act="del" title="Remover" aria-label="Remover ${esc(s.name)}">×</button></div>`).join('')
      : '<div class="gm-empty">Nenhum servidor salvo.</div>';
  }
  async function saveServers(list) {
    const r = await ipcRenderer.invoke('gamer-servers-set', { servers: list });
    if (!r || !r.success) { toast((r && r.error) || 'Não foi possível salvar.'); return false; }
    st.data.servers = r.servers;
    renderPlay();
    return true;
  }
  async function addServer() {
    const name = $('gm-srv-name').value.trim(), addr = $('gm-srv-addr').value.trim();
    if (!addr) { toast('Cole o link cfx.re/join/... ou o IP:porta do servidor.'); $('gm-srv-addr').focus(); return; }
    const list = (st.data.servers || []).slice();
    if (list.length >= 8) { toast('Limite de 8 servidores.'); return; }
    list.push({ name, addr });
    if (await saveServers(list)) { $('gm-srv-name').value = ''; $('gm-srv-addr').value = ''; toast('Servidor salvo.'); }
  }
  async function onServerClick(e) {
    const b = e.target.closest('button[data-i]');
    if (!b) return;
    const list = (st.data.servers || []).slice(), s = list[Number(b.dataset.i)];
    if (!s) return;
    if (b.dataset.act === 'go') play(s.addr);
    else { list.splice(Number(b.dataset.i), 1); saveServers(list); }
  }

  function render() {
    if (!st.data) return;
    renderXh();
    renderVib();
    renderPlay();
  }

  async function poll() {
    if (!$('pg-gamer').classList.contains('active')) { stop(); return; }
    let d;
    try { d = await ipcRenderer.invoke('gamer-status'); } catch (e) { return; }
    if (!d || !d.success) { if (d && d.locked) stop(); return; }
    const first = !st.data;
    // Acabou de mexer numa régua da tela do jogo: o envio ainda pode estar a caminho.
    if (!first && st.vibEdit && Date.now() - st.vibEdit < 1500) d.vibrance = st.data.vibrance;
    st.data = d;
    // Não atropela o que o usuário está mexendo (envio ainda pendente).
    if (first || !Object.keys(st.pending).length) st.cfg = { ...d.crosshair };
    render();
  }
  function start() {
    if (!st.drawn) skeleton();
    poll();
    clearInterval(st.timer);
    st.timer = setInterval(poll, 1500);
  }
  function stop() {
    clearInterval(st.timer); st.timer = null;
    if (st.capture) endCapture();
    if (window.VLAim) window.VLAim.stop();
  }

  const baseGo = window.go;
  window.go = function (pg, el) {
    baseGo(pg, el);
    if (pg === 'gamer') start(); else stop();
  };
})();
