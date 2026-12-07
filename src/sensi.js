// ── Velocidade do ponteiro do Windows (página Mouse e teclado) ──
// Lê e grava pelo main.js ('mouse-speed-get' / 'mouse-speed-set'), que guarda o valor de antes da
// primeira mudança para o "Voltar". Usa ipcRenderer e toast() do dashboard.
(function () {
  const $ = (id) => document.getElementById(id);
  const r = $('sensi-r');
  if (!r) return;
  const st = { value: null, orig: null, busy: false, t: null };
  const desc = (v) => (v === 10 ? '1:1' : v < 10 ? 'lento' : 'rápido');

  function paint(d) {
    if (d) { st.value = d.value; st.orig = d.orig; st.accel = d.accel; }
    if (st.value == null) return;
    if (document.activeElement !== r) r.value = st.value;
    $('sensi-val').innerHTML = `<b>${Number(r.value)}</b><span>${desc(Number(r.value))}</span>`;
    r.disabled = false;
    $('sensi-10').disabled = st.value === 10 || st.busy;
    const back = $('sensi-back');
    back.hidden = st.orig == null;
    if (st.orig != null) back.textContent = `Voltar para ${st.orig}`;
    const msg = $('sensi-msg');
    msg.className = 'sensi-msg' + (st.accel ? ' warn' : '');
    msg.textContent = st.accel ? 'A aceleração do Windows está ligada: com ela a velocidade muda conforme a rapidez da mão. Desligue em "Mira sem aceleração do mouse", acima.' : '';
  }

  async function load() {
    try {
      const d = await ipcRenderer.invoke('mouse-speed-get');
      if (d && d.success) paint(d);
      else if (d && d.locked) r.disabled = true;
    } catch (e) {}
  }

  async function set(v) {
    if (st.busy || v === st.value) return;
    st.busy = true;
    try {
      const d = await ipcRenderer.invoke('mouse-speed-set', { value: v });
      if (d && d.success) { paint(d); toast(`Velocidade do ponteiro: ${d.value}${d.value === 10 ? ' (1:1)' : ''}.`); }
      else { toast((d && d.error) || 'Não foi possível mudar a velocidade.'); load(); }
    } finally { st.busy = false; paint(); }
  }

  r.addEventListener('input', () => { $('sensi-val').innerHTML = `<b>${Number(r.value)}</b><span>${desc(Number(r.value))}</span>`; });
  // Grava ao soltar a régua (e com as setas do teclado, um pouco depois da última tecla).
  r.addEventListener('change', () => { clearTimeout(st.t); st.t = setTimeout(() => set(Number(r.value)), 150); });
  $('sensi-10').addEventListener('click', () => set(10));
  $('sensi-back').addEventListener('click', () => { if (st.orig != null) set(st.orig); });

  const baseGo = window.go;
  window.go = function (pg, el) {
    baseGo(pg, el);
    if (pg === 'inputlag') load();
  };
})();
