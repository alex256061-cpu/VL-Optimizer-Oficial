// ── Desenho das miras (aba Gamer) ──
// Usado pela mira na tela (crosshair.html) e pela aba Gamer (miniaturas e prévia), para as duas
// ficarem idênticas. Desenha em pixels FÍSICOS: espessura 1 é 1 pixel do monitor, sem borrão.
// Cada modelo é um formato (shape) com valores iniciais; tamanho, espessura, espaço e ponto no
// centro valem para todos. O main.js só confere que o nome do modelo é texto simples; nome
// desconhecido desenha a clássica.
(function (root) {
  const MODELS = [
    { id: 'classica', name: 'Clássica', shape: 'cross', def: { size: 8, thick: 2, gap: 4, dot: false } },
    { id: 'classica-ponto', name: 'Clássica com ponto', shape: 'cross', def: { size: 7, thick: 2, gap: 5, dot: true } },
    { id: 'cruz', name: 'Cruz colada', shape: 'cross', def: { size: 9, thick: 2, gap: 0, dot: false } },
    { id: 'cruz-longa', name: 'Cruz longa', shape: 'cross', def: { size: 18, thick: 1, gap: 7, dot: false } },
    { id: 't', name: 'T', shape: 't', def: { size: 8, thick: 2, gap: 4, dot: false } },
    { id: 'ponto', name: 'Ponto', shape: 'dot', def: { size: 5, thick: 2, gap: 0, dot: false } },
    { id: 'ponto-quadrado', name: 'Ponto quadrado', shape: 'square-dot', def: { size: 4, thick: 2, gap: 0, dot: false } },
    { id: 'circulo', name: 'Círculo', shape: 'ring', def: { size: 7, thick: 2, gap: 2, dot: false } },
    { id: 'circulo-ponto', name: 'Círculo com ponto', shape: 'ring', def: { size: 8, thick: 2, gap: 2, dot: true } },
    { id: 'circulo-cruz', name: 'Círculo com cruz', shape: 'ring-cross', def: { size: 6, thick: 2, gap: 3, dot: false } },
    { id: 'luneta', name: 'Luneta', shape: 'scope', def: { size: 12, thick: 1, gap: 3, dot: true } },
    { id: 'x', name: 'X', shape: 'x', def: { size: 8, thick: 2, gap: 4, dot: false } },
    { id: 'x-ponto', name: 'X com ponto', shape: 'x', def: { size: 7, thick: 2, gap: 5, dot: true } },
    { id: 'circulo-x', name: 'Círculo com X', shape: 'ring-x', def: { size: 6, thick: 2, gap: 3, dot: false } },
    { id: 'seta', name: 'Seta', shape: 'chevron', def: { size: 8, thick: 2, gap: 0, dot: false } },
    { id: 'seta-ponto', name: 'Seta com ponto', shape: 'chevron', def: { size: 7, thick: 2, gap: 4, dot: true } },
    { id: 'quadrado', name: 'Quadrado', shape: 'box', def: { size: 6, thick: 2, gap: 2, dot: false } },
    { id: 'quadrado-ponto', name: 'Quadrado com ponto', shape: 'box', def: { size: 7, thick: 2, gap: 3, dot: true } },
    { id: 'losango', name: 'Losango', shape: 'diamond', def: { size: 8, thick: 2, gap: 2, dot: false } },
    { id: 'triangulo', name: 'Triângulo', shape: 'triangle', def: { size: 9, thick: 2, gap: 2, dot: false } },
    { id: 'cantos', name: 'Cantos', shape: 'corners', def: { size: 8, thick: 2, gap: 4, dot: true } },
    { id: 'colchetes', name: 'Colchetes', shape: 'brackets', def: { size: 8, thick: 2, gap: 3, dot: true } },
    { id: 'anel', name: 'Anel largo', shape: 'wide-ring', def: { size: 10, thick: 1, gap: 6, dot: true } },
    { id: 'tres-pontos', name: 'Três pontos', shape: 'tri-dot', def: { size: 8, thick: 3, gap: 2, dot: false } },
  ];
  const BY_ID = Object.fromEntries(MODELS.map(m => [m.id, m]));
  const model = (id) => BY_ID[id] || BY_ID.classica;
  const SQ = Math.SQRT1_2;

  // Peças do desenho, com o centro em (0,0):
  // r = retângulo alinhado aos pixels, p = linha/polígono, c = anel, f = bolinha cheia.
  function parts(shape, size, thick, gap, dot, s) {
    const T = Math.max(1, Math.round(thick * s));
    const L = Math.max(1, Math.round(size * s));
    const G = Math.max(0, Math.round(gap * s));
    const a = Math.floor(T / 2), b = T - a;       // a linha central ocupa [-a, b)
    const o = (T % 2) / 2;                        // centro geométrico dessa linha
    const out = [];
    const rect = (x, y, w, h) => out.push({ t: 'r', x, y, w, h });
    const poly = (pts, close) => out.push({ t: 'p', pts: pts.map(([x, y]) => [x + o, y + o]), close: !!close });
    const ring = (r) => out.push({ t: 'c', x: o, y: o, r: Math.max(1, r) });
    const blob = (x, y, r) => out.push({ t: 'f', x: x + o, y: y + o, r: Math.max(0.75, r) });
    const arms = (len, g, top = true) => {
      if (top) rect(-a, -a - g - len, T, len);
      rect(-a, b + g, T, len);
      rect(-a - g - len, -a, len, T);
      rect(b + g, -a, len, T);
    };
    const diag = (g, len) => {
      for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        poly([[sx * g * SQ, sy * g * SQ], [sx * (g + len) * SQ, sy * (g + len) * SQ]]);
      }
    };
    switch (shape) {
      case 't': arms(L, G, false); break;
      case 'dot': blob(0, 0, L / 2); break;
      case 'square-dot': { const k = L, h = Math.floor(k / 2); rect(-h, -h, k, k); break; }
      case 'ring': ring(G + L); break;
      case 'ring-cross': arms(L, G); ring(G + L + T + Math.max(2, Math.round(2 * s))); break;
      case 'scope': { const R = G + L; ring(R); arms(Math.round(R * 1.4) - G, G); break; }
      case 'x': diag(G, L); break;
      case 'ring-x': diag(G, L); ring(G + L + T + Math.max(2, Math.round(2 * s))); break;
      case 'chevron': poly([[-L, G + L], [0, G], [L, G + L]]); break;
      case 'box': { const h = G + L; poly([[-h, -h], [h, -h], [h, h], [-h, h]], true); break; }
      case 'diamond': { const h = G + L; poly([[0, -h], [h, 0], [0, h], [-h, 0]], true); break; }
      case 'triangle': {
        const h = G + L;
        poly([-90, 30, 150].map(d => [h * Math.cos(d * Math.PI / 180), h * Math.sin(d * Math.PI / 180)]), true);
        break;
      }
      case 'corners': {
        const h = G + L, c = Math.max(2, Math.round(L * 0.6));
        for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) poly([[sx * h, sy * (h - c)], [sx * h, sy * h], [sx * (h - c), sy * h]]);
        break;
      }
      case 'brackets': {
        const x = G + L, hh = L, c = Math.max(2, Math.round(L * 0.45));
        poly([[-x + c, -hh], [-x, -hh], [-x, hh], [-x + c, hh]]);
        poly([[x - c, -hh], [x, -hh], [x, hh], [x - c, hh]]);
        break;
      }
      case 'wide-ring': ring(2 * (G + L)); break;
      case 'tri-dot': {
        const rr = G + L, pr = Math.max(1, T * 0.6);
        for (const d of [-90, 30, 150]) blob(rr * Math.cos(d * Math.PI / 180), rr * Math.sin(d * Math.PI / 180), pr);
        break;
      }
      default: arms(L, G); // 'cross'
    }
    if (dot && shape !== 'dot' && shape !== 'square-dot') rect(-a, -a, T, T);
    return { list: out, T };
  }

  function paint(ctx, list, T, color, extra) {
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineCap = 'square';
    ctx.lineJoin = 'miter';
    for (const p of list) {
      if (p.t === 'r') ctx.fillRect(p.x - extra, p.y - extra, p.w + 2 * extra, p.h + 2 * extra);
      else if (p.t === 'f') { ctx.beginPath(); ctx.arc(p.x, p.y, p.r + extra, 0, Math.PI * 2); ctx.fill(); }
      else {
        ctx.lineWidth = T + 2 * extra;
        ctx.beginPath();
        if (p.t === 'c') ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        else { p.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); if (p.close) ctx.closePath(); }
        ctx.stroke();
      }
    }
  }

  // Desenha a mira com o centro no ponto (cx, cy) do canvas. scale aumenta tudo (miniaturas e
  // zoom da prévia). A opacidade fica por conta de quem chama (CSS), para o contorno não vazar.
  function draw(ctx, cfg, cx, cy, scale) {
    const s = scale || 1;
    const m = model(cfg.model);
    const { list, T } = parts(m.shape, cfg.size, cfg.thick, cfg.gap, cfg.dot, s);
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    if (cfg.outline) paint(ctx, list, T, cfg.outlineColor || '#000000', Math.max(1, Math.round((cfg.outlineW || 1) * s)));
    paint(ctx, list, T, cfg.color || '#00ff6a', 0);
    ctx.restore();
  }

  // Distância máxima do centro até a ponta do desenho, para a miniatura caber no quadrado.
  function extent(cfg) {
    const m = model(cfg.model);
    const { list, T } = parts(m.shape, cfg.size, cfg.thick, cfg.gap, cfg.dot, 1);
    let e = 1;
    for (const p of list) {
      if (p.t === 'r') e = Math.max(e, Math.abs(p.x), Math.abs(p.y), Math.abs(p.x + p.w), Math.abs(p.y + p.h));
      else if (p.t === 'c' || p.t === 'f') e = Math.max(e, Math.hypot(p.x, p.y) + p.r);
      else for (const [x, y] of p.pts) e = Math.max(e, Math.abs(x), Math.abs(y));
    }
    return e + T / 2 + (cfg.outline ? (cfg.outlineW || 1) : 0);
  }

  const api = { MODELS, model, draw, extent };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.VLCrosshair = api;
})(typeof window !== 'undefined' ? window : this);
