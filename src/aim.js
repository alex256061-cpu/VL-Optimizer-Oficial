// ── Treino de mira (aba Gamer) ──
// Três testes curtos, desenhados num canvas: Flick (acertar alvos que aparecem um de cada vez),
// Tracking (manter o cursor em cima de um alvo que anda) e Reação (clicar quando a tela fica verde).
// O tempo inclui o atraso do mouse, do PC e do monitor: serve para comparar antes e depois de mexer
// em algo. Os resultados ficam neste PC (localStorage). Não usa o main.js.
window.VLAim = (function () {
  const KEY = 'vl-aim';
  const FLICK_TARGETS = 30, TRACK_SECS = 20, REACT_ROUNDS = 5;
  const MODES = {
    flick: { name: 'Flick', desc: `${FLICK_TARGETS} alvos, um de cada vez. Acerte o mais rápido que conseguir: conta o tempo médio por alvo e a precisão dos cliques.` },
    tracking: { name: 'Tracking', desc: `Um alvo anda pela tela por ${TRACK_SECS} segundos. Mantenha o cursor em cima dele: conta quanto do tempo você ficou no alvo.` },
    reacao: { name: 'Reação', desc: `Espere a tela ficar verde e clique. ${REACT_ROUNDS} rodadas: conta o tempo médio. Clicar antes do verde anula a rodada.` },
  };
  const st = { mode: 'flick', run: null, raf: 0, canvas: null, ctx: null, w: 0, h: 0, dpr: 1, mouse: null, root: null };
  const $ = (id) => document.getElementById(id);
  const css = (name, fb) => (getComputedStyle(document.documentElement).getPropertyValue(name) || '').trim() || fb;

  function load() {
    try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); return d && typeof d === 'object' ? d : {}; } catch (e) { return {}; }
  }
  function save(mode, res) {
    const d = load();
    const list = Array.isArray(d[mode]) ? d[mode] : [];
    list.unshift({ at: Date.now(), ...res });
    d[mode] = list.slice(0, 20);
    try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {}
  }

  // Valor principal de cada teste e se maior é melhor.
  const MAIN = {
    flick: { k: 'avg', unit: 'ms', better: 'low', label: 'Tempo por alvo' },
    tracking: { k: 'pct', unit: '%', better: 'high', label: 'No alvo' },
    reacao: { k: 'avg', unit: 'ms', better: 'low', label: 'Reação média' },
  };

  function mount(root) {
    st.root = root;
    root.innerHTML = `
      <div class="aim-modes" id="aim-modes" role="tablist">${Object.entries(MODES).map(([k, m]) =>
        `<button role="tab" data-mode="${k}" aria-selected="${k === st.mode}">${m.name}</button>`).join('')}</div>
      <div class="aim-desc" id="aim-desc"></div>
      <div class="aim-stage" id="aim-stage">
        <canvas id="aim-canvas"></canvas>
        <div class="aim-over" id="aim-over"><div class="aim-over-t" id="aim-over-t"></div><div class="aim-over-s" id="aim-over-s"></div></div>
        <div class="aim-hud" id="aim-hud" hidden></div>
      </div>
      <div class="aim-hist" id="aim-hist"></div>`;
    st.canvas = $('aim-canvas');
    st.ctx = st.canvas.getContext('2d');
    $('aim-modes').addEventListener('click', (e) => {
      const b = e.target.closest('button[data-mode]');
      if (!b || st.run) return;
      st.mode = b.dataset.mode;
      idle();
    });
    const stage = $('aim-stage');
    stage.addEventListener('pointerdown', onDown);
    stage.addEventListener('pointermove', (e) => { st.mouse = toLocal(e); });
    stage.addEventListener('pointerleave', () => { st.mouse = null; });
    stage.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && st.run) stop(true); });
    window.addEventListener('resize', () => { if (!st.run) idle(); });
    idle();
  }

  function size() {
    const r = st.canvas.parentElement.getBoundingClientRect();
    st.dpr = window.devicePixelRatio || 1;
    st.w = r.width; st.h = r.height;
    st.canvas.width = Math.round(r.width * st.dpr);
    st.canvas.height = Math.round(r.height * st.dpr);
    st.canvas.style.width = r.width + 'px';
    st.canvas.style.height = r.height + 'px';
    st.ctx.setTransform(st.dpr, 0, 0, st.dpr, 0, 0);
  }
  function toLocal(e) {
    const r = st.canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (st.w / r.width), y: (e.clientY - r.top) * (st.h / r.height) };
  }

  function overlay(title, sub) {
    const o = $('aim-over');
    o.hidden = !title;
    $('aim-over-t').textContent = title || '';
    $('aim-over-s').innerHTML = sub || '';
  }
  function hud(html) { const h = $('aim-hud'); h.hidden = !html; if (html) h.innerHTML = html; }

  function bg(color) {
    const c = st.ctx;
    c.fillStyle = color || '#0b0a10';
    c.fillRect(0, 0, st.w, st.h);
    if (!color) {
      c.strokeStyle = 'rgba(255,255,255,0.035)';
      c.lineWidth = 1;
      c.beginPath();
      for (let x = 40; x < st.w; x += 40) { c.moveTo(x + 0.5, 0); c.lineTo(x + 0.5, st.h); }
      for (let y = 40; y < st.h; y += 40) { c.moveTo(0, y + 0.5); c.lineTo(st.w, y + 0.5); }
      c.stroke();
    }
  }
  function target(x, y, r, hot) {
    const c = st.ctx, accent = css('--volt', '#c6ff3d');
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2);
    c.fillStyle = hot ? accent : css('--purple', '#8b5cf6'); c.fill();
    c.beginPath(); c.arc(x, y, r * 0.55, 0, Math.PI * 2);
    c.fillStyle = '#0b0a10'; c.fill();
    c.beginPath(); c.arc(x, y, r * 0.22, 0, Math.PI * 2);
    c.fillStyle = hot ? accent : '#ffffff'; c.fill();
  }

  function idle() {
    cancelAnimationFrame(st.raf);
    st.run = null;
    document.querySelectorAll('#aim-modes button').forEach(b => {
      b.setAttribute('aria-selected', String(b.dataset.mode === st.mode));
      b.disabled = false;
    });
    $('aim-desc').textContent = MODES[st.mode].desc;
    size();
    bg();
    hud('');
    overlay('Clique para começar', 'Esc cancela. Use o mouse e a sensibilidade de sempre.');
    history();
  }

  function start(e) {
    size();
    document.querySelectorAll('#aim-modes button').forEach(b => { b.disabled = true; });
    overlay('');
    const now = e.timeStamp;
    if (st.mode === 'flick') {
      st.run = { mode: 'flick', hits: 0, clicks: 0, times: [], t0: now, target: null };
      flickNext(now);
    } else if (st.mode === 'tracking') {
      st.mouse = toLocal(e);
      const r = Math.max(16, Math.min(26, st.h / 16));
      st.run = { mode: 'tracking', t0: now, last: now, on: 0, total: 0, r, x: st.w / 2, y: st.h / 2, vx: 0, vy: 0, turn: 0 };
    } else {
      st.run = { mode: 'reacao', round: 0, times: [], early: 0 };
      reactWait();
    }
    loop();
  }

  function stop(cancel) {
    const run = st.run;
    cancelAnimationFrame(st.raf);
    st.run = null;
    if (cancel || !run) { idle(); return; }
    let res;
    if (run.mode === 'flick') {
      const avg = run.times.reduce((a, b) => a + b, 0) / Math.max(1, run.times.length);
      res = { avg: Math.round(avg), acc: Math.round(run.hits / Math.max(1, run.clicks) * 100) };
    } else if (run.mode === 'tracking') {
      res = { pct: Math.round(run.on / Math.max(1, run.total) * 1000) / 10 };
    } else {
      const avg = run.times.reduce((a, b) => a + b, 0) / Math.max(1, run.times.length);
      res = { avg: Math.round(avg), best: Math.round(Math.min(...run.times)), early: run.early };
    }
    const prev = bestOf(run.mode);
    save(run.mode, res);
    idle();
    const m = MAIN[run.mode];
    const v = res[m.k];
    const record = prev == null || (m.better === 'low' ? v < prev : v > prev);
    const extra = run.mode === 'flick' ? ` · precisão ${res.acc}%` : run.mode === 'reacao' ? ` · melhor ${res.best} ms` : '';
    overlay(`${m.label}: ${v}${m.unit === '%' ? '%' : ' ' + m.unit}`, `${record && prev != null ? '<b>Novo recorde!</b> ' : ''}${extra.replace(/^ · /, '')}${extra ? '<br>' : ''}Clique para jogar de novo.`);
  }

  // ── Flick ──
  function flickNext(now) {
    const run = st.run;
    const r = Math.max(14, Math.min(24, st.h / 18));
    const m = r + 12;
    let x, y;
    do { x = m + Math.random() * (st.w - 2 * m); y = m + Math.random() * (st.h - 2 * m); }
    while (run.target && Math.hypot(x - run.target.x, y - run.target.y) < st.h / 4);
    run.target = { x, y, r, t: now };
  }

  // ── Reação ──
  function reactWait() {
    const run = st.run;
    run.state = 'wait';
    run.goAt = performance.now() + 1500 + Math.random() * 2500;
    run.greenAt = 0;
  }

  function onDown(e) {
    if (e.button !== 0) return;
    if (!st.run) { start(e); return; }
    const run = st.run, p = toLocal(e);
    if (run.mode === 'flick') {
      run.clicks++;
      const t = run.target;
      if (t && Math.hypot(p.x - t.x, p.y - t.y) <= t.r) {
        run.hits++;
        run.times.push(e.timeStamp - t.t);
        if (run.hits >= FLICK_TARGETS) { stop(false); return; }
        flickNext(e.timeStamp);
      }
    } else if (run.mode === 'reacao') {
      if (run.state === 'wait') { run.early++; run.state = 'early'; run.until = performance.now() + 900; }
      else if (run.state === 'go' && run.greenAt) {
        run.times.push(Math.max(0, e.timeStamp - run.greenAt));
        run.round++;
        if (run.round >= REACT_ROUNDS) { stop(false); return; }
        run.state = 'shown'; run.until = performance.now() + 800;
      }
    }
  }

  function loop() {
    st.raf = requestAnimationFrame((ts) => {
      const run = st.run;
      if (!run) return;
      // Saiu da aba no meio: cancela, senão o tempo conta com o jogo parado.
      if (!document.getElementById('pg-gamer').classList.contains('active') || document.hidden) { stop(true); return; }
      if (run.mode === 'flick') {
        bg();
        target(run.target.x, run.target.y, run.target.r, false);
        const avg = run.times.length ? Math.round(run.times.reduce((a, b) => a + b, 0) / run.times.length) : '--';
        hud(`<b>${run.hits}</b>/${FLICK_TARGETS} · ${avg} ms por alvo · precisão ${run.clicks ? Math.round(run.hits / run.clicks * 100) : 100}%`);
      } else if (run.mode === 'tracking') {
        const dt = Math.min(50, ts - run.last) / 1000;
        run.last = ts;
        // Muda de direção de tempos em tempos, com velocidade variando.
        run.turn -= dt;
        if (run.turn <= 0) {
          const ang = Math.random() * Math.PI * 2, sp = (0.18 + Math.random() * 0.22) * st.w;
          run.tvx = Math.cos(ang) * sp; run.tvy = Math.sin(ang) * sp;
          run.turn = 0.4 + Math.random() * 0.9;
        }
        run.vx += ((run.tvx || 0) - run.vx) * Math.min(1, dt * 4);
        run.vy += ((run.tvy || 0) - run.vy) * Math.min(1, dt * 4);
        run.x += run.vx * dt; run.y += run.vy * dt;
        const m = run.r + 6;
        if (run.x < m || run.x > st.w - m) { run.vx = -run.vx; run.tvx = -(run.tvx || 0); run.x = Math.max(m, Math.min(st.w - m, run.x)); }
        if (run.y < m || run.y > st.h - m) { run.vy = -run.vy; run.tvy = -(run.tvy || 0); run.y = Math.max(m, Math.min(st.h - m, run.y)); }
        const on = !!st.mouse && Math.hypot(st.mouse.x - run.x, st.mouse.y - run.y) <= run.r;
        if (ts - run.t0 > 0) { run.total += dt; if (on) run.on += dt; }
        bg();
        target(run.x, run.y, run.r, on);
        const left = Math.max(0, TRACK_SECS - (ts - run.t0) / 1000);
        hud(`${left.toFixed(1)} s · no alvo <b>${run.total ? Math.round(run.on / run.total * 100) : 0}%</b>`);
        if (left <= 0) { stop(false); return; }
      } else {
        const now = performance.now();
        if (run.state === 'wait') {
          bg('#3a1220');
          hud(`Rodada ${run.round + 1} de ${REACT_ROUNDS} · espere o verde…`);
          if (now >= run.goAt) {
            run.state = 'go';
            bg('#1f9d55');
            hud(`Rodada ${run.round + 1} de ${REACT_ROUNDS} · <b>CLIQUE!</b>`);
            // O verde aparece no próximo quadro; conta a partir daqui.
            requestAnimationFrame((t2) => { if (st.run === run && run.state === 'go') run.greenAt = t2; });
          }
        } else if (run.state === 'go') {
          bg('#1f9d55');
        } else if (run.state === 'early') {
          bg('#5b4a12');
          hud('Cedo demais! Espere o verde.');
          if (now >= run.until) reactWait();
        } else if (run.state === 'shown') {
          bg('#141220');
          hud(`<b>${Math.round(run.times[run.times.length - 1])} ms</b>`);
          if (now >= run.until) reactWait();
        }
      }
      loop();
    });
  }

  function bestOf(mode) {
    const list = load()[mode];
    if (!Array.isArray(list) || !list.length) return null;
    const m = MAIN[mode];
    const vals = list.map(r => r[m.k]).filter(v => typeof v === 'number');
    if (!vals.length) return null;
    return m.better === 'low' ? Math.min(...vals) : Math.max(...vals);
  }

  function history() {
    const box = $('aim-hist');
    const list = (load()[st.mode] || []).slice(0, 5);
    const m = MAIN[st.mode];
    if (!list.length) { box.innerHTML = '<div class="aim-hist-empty">Nenhum resultado ainda. O tempo inclui o atraso do mouse, do PC e do monitor: jogue antes e depois de uma otimização e compare aqui.</div>'; return; }
    const best = bestOf(st.mode);
    const fmt = (r) => `${r[m.k]}${m.unit === '%' ? '%' : ' ms'}`;
    const extra = (r) => st.mode === 'flick' ? `precisão ${r.acc}%` : st.mode === 'reacao' ? `melhor ${r.best} ms` : '';
    const when = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    box.innerHTML = `<div class="aim-hist-top"><span>${m.label}</span><span>Recorde <b>${best}${m.unit === '%' ? '%' : ' ms'}</b></span></div>` +
      list.map(r => `<div class="aim-hist-row"><b>${fmt(r)}</b><span>${extra(r)}</span><span class="aim-hist-when">${when(r.at)}</span></div>`).join('');
  }

  return { mount, stop: () => { if (st.run) stop(true); } };
})();
