// i18n.js — troca de idioma do software (pt / en / es).
//
// O dicionário vem pronto em i18n-dados.js (nenhuma chamada de rede em runtime).
// A tradução é feita no DOM: texto visível, placeholders, títulos, aria-label e
// conteúdo dinâmico (MutationObserver). O português é o idioma original do app.
//
// A escolha fica salva no data dir pelo main (idioma-get/idioma-set) e também em
// localStorage como reserva. Ao trocar, a página recarrega para não misturar
// estado/JS antigo com o novo idioma.
(function () {
  'use strict';

  var LANGS = [
    { id: 'pt', nome: 'Português' },
    { id: 'en', nome: 'English' },
    { id: 'es', nome: 'Español' },
  ];
  var TITULO_IDIOMA = { pt: 'Idioma', en: 'Language', es: 'Idioma' };
  var TITULO_ATTR = { pt: 'Idioma da interface', en: 'Interface language', es: 'Idioma de la interfaz' };
  var HTML_LANG = { pt: 'pt-BR', en: 'en-US', es: 'es-ES' };
  var CHAVE_LOCAL = 'vl-idioma';
  var PADRAO = 'pt';

  // Reserva mínima: mesmo se o arquivo de dados falhar/carregar fora de ordem,
  // os rótulos principais e o seletor continuam funcionando.
  var FALLBACK = {
    en: {
      'Idioma': 'Language',
      'Painel': 'Dashboard',
      'Desempenho': 'Performance',
      'Mouse e teclado': 'Mouse & keyboard',
      'Memória': 'Memory',
      'Limpeza': 'Cleanup',
      'Programas': 'Programs',
      'Internet e live': 'Internet & live',
      'Windows': 'Windows',
      'Inicialização': 'Startup',
      'Jogos': 'Games',
      'Meus jogos': 'My games',
      'Sobre': 'About',
      'Sair': 'Sign out',
      'Entrar': 'Sign in',
      'E-mail': 'Email',
      'Senha': 'Password',
      'Criar conta': 'Create account',
      'Criar agora': 'Create now',
      'Medidor de FPS': 'FPS meter',
      'Gargalo do PC': 'PC bottleneck',
      'Informações do PC': 'PC information',
      'Verificar hardware': 'Check hardware',
      'Recomendados': 'Recommended',
      'Recomendado': 'Recommended',
      'Aplicado': 'Applied',
      'Pendente': 'Pending',
      'Voltar': 'Back',
      'Aplicar': 'Apply',
      'Desfazer': 'Undo',
      'Fechar': 'Close',
      'Abrir': 'Open',
      'Salvar': 'Save',
      'Cancelar': 'Cancel',
      'Sim': 'Yes',
      'Não': 'No',
    },
    es: {
      'Idioma': 'Idioma',
      'Painel': 'Panel',
      'Desempenho': 'Rendimiento',
      'Mouse e teclado': 'Ratón y teclado',
      'Memória': 'Memoria',
      'Limpeza': 'Limpieza',
      'Programas': 'Programas',
      'Internet e live': 'Internet y live',
      'Windows': 'Windows',
      'Inicialização': 'Inicio',
      'Jogos': 'Juegos',
      'Meus jogos': 'Mis juegos',
      'Sobre': 'Acerca de',
      'Sair': 'Salir',
      'Entrar': 'Entrar',
      'E-mail': 'Correo electrónico',
      'Senha': 'Contraseña',
      'Criar conta': 'Crear cuenta',
      'Criar agora': 'Crear ahora',
      'Medidor de FPS': 'Medidor de FPS',
      'Gargalo do PC': 'Cuello de botella del PC',
      'Informações do PC': 'Información del PC',
      'Verificar hardware': 'Verificar hardware',
      'Recomendados': 'Recomendados',
      'Recomendado': 'Recomendado',
      'Aplicado': 'Aplicado',
      'Pendente': 'Pendiente',
      'Voltar': 'Volver',
      'Aplicar': 'Aplicar',
      'Desfazer': 'Deshacer',
      'Fechar': 'Cerrar',
      'Abrir': 'Abrir',
      'Salvar': 'Guardar',
      'Cancelar': 'Cancelar',
      'Sim': 'Sí',
      'Não': 'No',
    },
  };

  // Rótulos de navegação/telas que precisam ficar idênticos em qualquer tradução
  // automática. Estes sobrescrevem o dicionário gerado.
  var EXTRAS = {
    en: {
      'Boa tarde,': 'Good afternoon,',
      'Bom dia,': 'Good morning,',
      'Boa noite,': 'Good evening,',
      'Olá,': 'Hello,',
      'Bem-vindo de volta': 'Welcome back',
      'Use o mesmo e-mail e senha da sua conta no site.': 'Use the same email and password as your website account.',
      'Ainda não tem conta?': 'Don’t have an account yet?',
      'Criar agora': 'Create now',
      'Esqueci a senha': 'Forgot password',
      'Comunidade ativa no Discord': 'Active community on Discord',
      'Sua sessão expirou. Entre de novo.': 'Your session expired. Sign in again.',
      'O que já está no ponto e o que ainda dá para ajustar no seu PC.': 'What is already set and what can still be improved on your PC.',
      'Dá para melhorar': 'There is room to improve',
      'Sem Widgets (notícias e clima)': 'No Widgets (news and weather)',
      'Boa tarde': 'Good afternoon',
      'Bom dia': 'Good morning',
      'Boa noite': 'Good evening',
      'A memória RAM encheu': 'RAM is full',
      'MEMBROS NO DISCORD': 'DISCORD MEMBERS',
      'comunidade ativa': 'active community',
      'AJUSTES REVERSÍVEIS': 'REVERSIBLE TWEAKS',
      'WINDOWS 10 E 11': 'WINDOWS 10 AND 11',
      'Já pagou? Entre com o e-mail e a senha que cadastramos.': 'Already paid? Sign in with the email and password you registered.',
      'Membros no Discord': 'Discord members',
      'membros no Discord': 'Discord members',
      'Comunidade ativa': 'Active community',
      'comunidade ativa': 'active community',
      'Ajustes reversíveis': 'Reversible tweaks',
      'ajustes reversíveis': 'reversible tweaks',
      'AJUSTES REVERSÍVEIS': 'REVERSIBLE TWEAKS',
      'aplicados': 'applied',
      'APLICADOS': 'APPLIED',
      'Detectando...': 'Detecting...',
      'Detectando…': 'Detecting…',
      'Windows 10 e 11': 'Windows 10 and 11',
      'Optimizer': 'Optimizer',
      'VL OPTIMIZER': 'VL OPTIMIZER',
      'VL Optimizer': 'VL Optimizer',
      'VL Scaling': 'VL Scaling',
      'Game Boost': 'Game Boost',
      'Discord': 'Discord',
      'NVIDIA': 'NVIDIA',
      'AMD': 'AMD',
      'Windows': 'Windows',
      'Ver pendente': 'See pending',
      'Otimizações': 'Optimizations',
      'Recomendações': 'Recommendations',
      'Seu hardware': 'Your hardware',
      'Medir gargalo': 'Measure bottleneck',
      'Buscar ajuste, página ou problema…': 'Search tweak, page or issue…',
      'Buscar ajuste, página ou problema...': 'Search tweak, page or issue...',
      'Modo automático': 'Automatic mode',
      'Modo de Jogo': 'Game Mode',
      'Plano de energia': 'Power plan',
      'Desempenho Máximo': 'Maximum performance',
      'Alto Desempenho': 'High performance',
      'Equilibrado': 'Balanced',
      'Aplicar perfil': 'Apply profile',
      'Reverter Tudo': 'Revert all',
      'Configurar': 'Configure',
      'Configurações': 'Settings',
      'Otimização Rápida': 'Quick Optimization',
      'Recomendados': 'Recommended',
      'Pendente': 'Pending',
      'Aplicado': 'Applied',
      'Ligado': 'On',
      'Desligado': 'Off',
      'Ativo': 'Active',
      'Inativo': 'Inactive',
      'Idioma': 'Language',
      'Português': 'Portuguese',
      'English': 'English',
      'Español': 'Spanish',
      'Entrar': 'Sign in',
      'Criar conta': 'Create account',
      'E-mail': 'Email',
      'Senha': 'Password',
      'Sair': 'Sign out',
      'Sobre': 'About',
      'Painel': 'Dashboard',
      'Desempenho': 'Performance',
      'Mouse e teclado': 'Mouse & keyboard',
      'Memória': 'Memory',
      'Limpeza': 'Cleanup',
      'Programas': 'Programs',
      'Internet e live': 'Internet & live',
      'Inicialização': 'Startup',
      'Jogos': 'Games',
      'Meus jogos': 'My games',
      'Medidor de FPS': 'FPS meter',
      'Gargalo do PC': 'PC bottleneck',
      'Informações do PC': 'PC information',
      'Verificar hardware': 'Check hardware',
      'Configurar Game Boost': 'Configure Game Boost',
      'Prioridade': 'Priority',
      'Timer de alta resolução': 'High-resolution timer',
      'Salvar perfil': 'Save profile',
      'Sair da conta': 'Sign out',
      'Plano pago': 'Paid plan',
      'Plano grátis': 'Free plan',
      'Plano gratuito': 'Free plan',
      'Conta': 'Account',
      'Tutorial': 'Tutorial',
      'FPS': 'FPS', 'fps': 'FPS', 'GPU': 'GPU', 'CPU': 'CPU', 'RAM': 'RAM',
      'DLSS': 'DLSS', 'FSR': 'FSR', 'HDR': 'HDR', 'VRS': 'VRS', 'DXGI': 'DXGI',
      'BASE': 'BASE', 'ANTES': 'BEFORE', 'DEPOIS': 'AFTER',
      'Aguardando jogo…': 'Waiting for game…', 'Aguardando jogo...': 'Waiting for game...',
      'Padrão': 'Default', 'Perfil': 'Profile', 'Perfil:': 'Profile:',
      'Inativo': 'Inactive', 'Inativa': 'Inactive',
      '"Padrão"': '"Default"',
      'Mostrar senha': 'Show password',
      'repita seu@email.com': 'repeat your@email.com',
      'seu@email.com': 'your@email.com',
      'Buscar nas otimizações': 'Search optimizations',
      'Não foi possível analisar o sistema agora.': 'Could not analyze the system now.',
      ': apagar faz o jogo baixar ou montar tudo de novo.': ': deleting makes the game download or rebuild everything again.',
      '(o risco na barra) a peça está no limite e não tem mais o que entregar.': '(the bar risk) the part is at its limit and has nothing more to give.',
    },
    es: {
      'Boa tarde,': 'Buenas tardes,',
      'Bom dia,': 'Buenos días,',
      'Boa noite,': 'Buenas noches,',
      'Olá,': 'Hola,',
      'Bem-vindo de volta': 'Bienvenido de nuevo',
      'Use o mesmo e-mail e senha da sua conta no site.': 'Use el mismo correo y contraseña de su cuenta del sitio.',
      'Ainda não tem conta?': '¿Aún no tienes cuenta?',
      'Criar agora': 'Crear ahora',
      'Esqueci a senha': 'Olvidé la contraseña',
      'Comunidade ativa no Discord': 'Comunidad activa en Discord',
      'Sua sessão expirou. Entre de novo.': 'Tu sesión expiró. Inicia sesión de nuevo.',
      'O que já está no ponto e o que ainda dá para ajustar no seu PC.': 'Lo que ya está listo y lo que todavía puedes ajustar en tu PC.',
      'Dá para melhorar': 'Se puede mejorar',
      'Sem Widgets (notícias e clima)': 'Sin widgets (noticias y clima)',
      'Boa tarde': 'Buenas tardes',
      'Bom dia': 'Buenos días',
      'Boa noite': 'Buenas noches',
      'A memória RAM encheu': 'La memoria RAM está llena',
      'MEMBROS NO DISCORD': 'MIEMBROS EN DISCORD',
      'comunidade ativa': 'comunidad activa',
      'AJUSTES REVERSÍVEIS': 'AJUSTES REVERSIBLES',
      'WINDOWS 10 E 11': 'WINDOWS 10 Y 11',
      'Já pagou? Entre com o e-mail e a senha que cadastramos.': '¿Ya pagó? Inicie sesión con el correo y la contraseña que registró.',
      'Membros no Discord': 'Miembros en Discord',
      'membros no Discord': 'miembros en Discord',
      'Comunidade ativa': 'Comunidad activa',
      'comunidade ativa': 'comunidad activa',
      'Ajustes reversíveis': 'Ajustes reversibles',
      'ajustes reversíveis': 'ajustes reversibles',
      'AJUSTES REVERSÍVEIS': 'AJUSTES REVERSIBLES',
      'aplicados': 'aplicados',
      'APLICADOS': 'APLICADOS',
      'Detectando...': 'Detectando...',
      'Detectando…': 'Detectando…',
      'Windows 10 e 11': 'Windows 10 y 11',
      'Optimizer': 'Optimizer',
      'VL OPTIMIZER': 'VL OPTIMIZER',
      'VL Optimizer': 'VL Optimizer',
      'VL Scaling': 'VL Scaling',
      'Game Boost': 'Game Boost',
      'Discord': 'Discord',
      'NVIDIA': 'NVIDIA',
      'AMD': 'AMD',
      'Windows': 'Windows',
      'Ver pendente': 'Ver pendiente',
      'Otimizações': 'Optimizaciones',
      'Recomendações': 'Recomendaciones',
      'Seu hardware': 'Tu hardware',
      'Medir gargalo': 'Medir cuello de botella',
      'Buscar ajuste, página ou problema…': 'Buscar ajuste, página o problema…',
      'Buscar ajuste, página ou problema...': 'Buscar ajuste, página o problema...',
      'Modo automático': 'Modo automático',
      'Modo de Jogo': 'Modo de juego',
      'Plano de energia': 'Plan de energía',
      'Desempenho Máximo': 'Máximo rendimiento',
      'Alto Desempenho': 'Alto rendimiento',
      'Equilibrado': 'Equilibrado',
      'Aplicar perfil': 'Aplicar perfil',
      'Reverter Tudo': 'Revertir todo',
      'Configurar': 'Configurar',
      'Configurações': 'Configuración',
      'Otimização Rápida': 'Optimización rápida',
      'Recomendados': 'Recomendados',
      'Pendente': 'Pendiente',
      'Aplicado': 'Aplicado',
      'Ligado': 'Activado',
      'Desligado': 'Desactivado',
      'Ativo': 'Activo',
      'Inativo': 'Inactivo',
      'Idioma': 'Idioma',
      'Português': 'Portugués',
      'English': 'Inglés',
      'Español': 'Español',
      'Entrar': 'Entrar',
      'Criar conta': 'Crear cuenta',
      'E-mail': 'Correo electrónico',
      'Senha': 'Contraseña',
      'Sair': 'Salir',
      'Sobre': 'Acerca de',
      'Painel': 'Panel',
      'Desempenho': 'Rendimiento',
      'Mouse e teclado': 'Ratón y teclado',
      'Memória': 'Memoria',
      'Limpeza': 'Limpieza',
      'Programas': 'Programas',
      'Internet e live': 'Internet y live',
      'Inicialização': 'Inicio',
      'Jogos': 'Juegos',
      'Meus jogos': 'Mis juegos',
      'Medidor de FPS': 'Medidor de FPS',
      'Gargalo do PC': 'Cuello de botella del PC',
      'Informações do PC': 'Información del PC',
      'Verificar hardware': 'Verificar hardware',
      'Configurar Game Boost': 'Configurar Game Boost',
      'Prioridade': 'Prioridad',
      'Timer de alta resolução': 'Temporizador de alta resolución',
      'Salvar perfil': 'Guardar perfil',
      'Sair da conta': 'Cerrar sesión',
      'Plano pago': 'Plan de pago',
      'Plano grátis': 'Plan gratuito',
      'Plano gratuito': 'Plan gratuito',
      'Conta': 'Cuenta',
      'Tutorial': 'Tutorial',
      'FPS': 'FPS', 'fps': 'FPS', 'GPU': 'GPU', 'CPU': 'CPU', 'RAM': 'RAM',
      'DLSS': 'DLSS', 'FSR': 'FSR', 'HDR': 'HDR', 'VRS': 'VRS', 'DXGI': 'DXGI',
      'BASE': 'BASE', 'ANTES': 'ANTES', 'DEPOIS': 'DESPUÉS',
      'Aguardando jogo…': 'Esperando al juego…', 'Aguardando jogo...': 'Esperando al juego...',
      'Padrão': 'Predeterminado', 'Perfil': 'Perfil', 'Perfil:': 'Perfil:',
      'Inativo': 'Inactivo', 'Inativa': 'Inactiva',
      '"Padrão"': '"Predeterminado"',
      'Mostrar senha': 'Mostrar contraseña',
      'repita seu@email.com': 'repita su@email.com',
      'seu@email.com': 'su@email.com',
      'Buscar nas otimizações': 'Buscar en optimizaciones',
      'Não foi possível analisar o sistema agora.': 'No se pudo analizar el sistema ahora.',
      ': apagar faz o jogo baixar ou montar tudo de novo.': ': borrarlo hace que el juego descargue o reconstruya todo de nuevo.',
      '(o risco na barra) a peça está no limite e não tem mais o que entregar.': '(el riesgo en la barra) la pieza está al límite y no tiene más que dar.',
    },
  };
  Object.assign(FALLBACK.en, EXTRAS.en);
  Object.assign(FALLBACK.es, EXTRAS.es);

  var DADOS = Object.assign({ en: {}, es: {} }, window.VL_I18N || {});
  if (DADOS.en) Object.assign(DADOS.en, FALLBACK.en);
  if (DADOS.es) Object.assign(DADOS.es, FALLBACK.es);

  var lang = PADRAO;
  var observador = null;
  var processando = false;
  var NODOS = typeof WeakMap === 'function' ? new WeakMap() : null;

  function idiomaValido(v) {
    return v === 'pt' || v === 'en' || v === 'es';
  }

  function normalizar(s) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
  }

  function traduzirExato(s) {
    if (!s || !lang || lang === 'pt') return null;
    var mapa = DADOS[lang];
    if (!mapa) return null;
    var k = normalizar(s);
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(mapa, k)) {
      var v = mapa[k];
      return typeof v === 'string' ? v : null;
    }
    return null;
  }

  function preservarEspacos(original, traduzido) {
    var ini = (String(original).match(/^\s*/) || [''])[0];
    var fim = (String(original).match(/\s*$/) || [''])[0];
    return ini + traduzido + fim;
  }

  function paiIgnorado(node) {
    var p = node && node.parentElement;
    if (!p) return true;
    if (p.closest && p.closest('script,style,noscript,code,pre,textarea,[contenteditable="true"],[data-vl-noi18n],.vl-lang-switch,.user-name,#uname,.user-email')) return true;
    return false;
  }

  function textoIgnorado(txt) {
    var s = String(txt || '').trim();
    if (!s) return true;
    if (!/[A-Za-zÀ-ÿ]/.test(s)) return true;
    if (/^(?:https?:|file:|mailto:|[A-Za-z]:\\|\.{0,2}\/|\\)/i.test(s)) return true;
    if (/^[\d\s.,:;%+\-–—/\\|()]+$/.test(s)) return true;
    return false;
  }

  // Mensagens dinâmicas com nome/número no meio não têm entrada exata no dicionário.
  // Aqui ficam os padrões realmente usados pela tela (saudação, contador, etc.).
  function traduzirPadrao(s) {
    if (!lang || lang === 'pt') return null;
    var txt = normalizar(s);
    var m;
    m = /^(Bom dia|Boa tarde|Boa noite)(,\s*)(.*)$/i.exec(txt);
    if (m) {
      var saud = m[1].toLowerCase() === 'bom dia' ? (lang === 'en' ? 'Good morning' : 'Buenos días')
        : m[1].toLowerCase() === 'boa tarde' ? (lang === 'en' ? 'Good afternoon' : 'Buenas tardes')
          : (lang === 'en' ? 'Good evening' : 'Buenas noches');
      return saud + m[2] + m[3];
    }
    m = /^(\d+)\s+de\s+(\d+)$/i.exec(txt);
    if (m) return lang === 'en' ? m[1] + ' of ' + m[2] : m[1] + ' de ' + m[2];
    m = /^(\d+)\s+de\s+(\d+)\s+(aplicados?|recomendados?)$/i.exec(txt);
    if (m) {
      var suf = m[3].toLowerCase().startsWith('aplic') ? (lang === 'en' ? 'applied' : 'aplicados') : (lang === 'en' ? 'recommended' : 'recomendados');
      return m[1] + ' ' + (lang === 'en' ? 'of' : 'de') + ' ' + m[2] + ' ' + suf;
    }
    if (/^de\s+/i.test(txt)) return (lang === 'en' ? 'of ' : 'de ') + txt.slice(3);
    return null;
  }

  function traduzirTextoNode(node) {
    if (!node || node.nodeType !== 3 || paiIgnorado(node)) return;
    var original = node.nodeValue;
    if (textoIgnorado(original)) return;
    var anterior = NODOS ? NODOS.get(node) : null;
    if (anterior && anterior.lang === lang && anterior.texto === original) return;
    var traduzido = traduzirExato(original) || traduzirPadrao(original);
    if (!traduzido) return;
    if (traduzido === normalizar(original)) return;
    node.nodeValue = preservarEspacos(original, traduzido);
    if (NODOS) NODOS.set(node, { lang: lang, texto: node.nodeValue });
  }

  function traduzirAtributo(el, attr) {
    if (!el || !el.getAttribute) return;
    if (!el.closest || el.closest('[data-vl-noi18n],.vl-lang-switch')) return;
    var original = el.getAttribute(attr);
    if (!original || textoIgnorado(original)) return;
    var traduzido = traduzirExato(original);
    if (!traduzido || traduzido === original) return;
    el.setAttribute(attr, traduzido);
  }

  function traduzirArvore(root) {
    if (!root || !lang || lang === 'pt') return;
    if (root.nodeType === 3) {
      traduzirTextoNode(root);
      return;
    }
    if (root.nodeType !== 1 && root.nodeType !== 9) return;
    var host = root.nodeType === 9 ? root.body : root;
    if (!host) return;
    var walker = document.createTreeWalker(host, NodeFilter.SHOW_TEXT, null);
    var n;
    while ((n = walker.nextNode())) traduzirTextoNode(n);
    if (host.querySelectorAll) {
      var els = host.querySelectorAll('[placeholder],[title],[aria-label],[alt],[data-tooltip]');
      for (var i = 0; i < els.length; i++) {
        traduzirAtributo(els[i], 'placeholder');
        traduzirAtributo(els[i], 'title');
        traduzirAtributo(els[i], 'aria-label');
        traduzirAtributo(els[i], 'alt');
        traduzirAtributo(els[i], 'data-tooltip');
      }
    }
  }

  function aplicarAtributosGlobais() {
    try { document.documentElement.setAttribute('lang', HTML_LANG[lang] || 'pt-BR'); } catch (e) { }
    try { document.documentElement.setAttribute('data-vl-lang', lang); } catch (e) { }
    try {
      var t = document.title;
      if (t) {
        var tr = traduzirExato(t);
        if (tr) document.title = tr;
      }
    } catch (e) { }
  }

  function iniciarObservador() {
    if (observador || !window.MutationObserver || !document.body) return;
    observador = new MutationObserver(function (mudancas) {
      if (processando) return;
      processando = true;
      try {
        for (var i = 0; i < mudancas.length; i++) {
          var m = mudancas[i];
          if (m.type === 'childList') {
            for (var j = 0; j < m.addedNodes.length; j++) traduzirArvore(m.addedNodes[j]);
          } else if (m.type === 'characterData') {
            traduzirTextoNode(m.target);
          } else if (m.type === 'attributes' && m.attributeName) {
            traduzirAtributo(m.target, m.attributeName);
          }
        }
      } finally {
        processando = false;
      }
    });
    observador.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ['placeholder', 'title', 'aria-label', 'alt', 'data-tooltip'],
    });
  }

  function svgBandeira(id) {
    if (id === 'br') {
      return '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#009c3b"/><path d="M15 3.2 27 10 15 16.8 3 10Z" fill="#ffdf00"/><circle cx="15" cy="10" r="4.1" fill="#002776"/><path d="M10.8 9.2c2.8 1.1 5.6 1.1 8.4 0" fill="none" stroke="#fff" stroke-width=".9"/></svg>';
    }
    if (id === 'us') {
      var estrelas = '';
      for (var y = 0; y < 3; y++) {
        for (var x = 0; x < 4; x++) {
          estrelas += '<circle cx="' + (3 + x * 3.5) + '" cy="' + (3.1 + y * 3.2) + '" r=".65" fill="#fff"/>';
        }
      }
      return '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><path d="M0 0h30v1.54H0Zm0 3.08h30v1.54H0Zm0 3.08h30v1.54H0Zm0 3.08h30v1.54H0Zm0 3.08h30v1.54H0Zm0 3.08h30v1.54H0Zm0 3.08h30v1.54H0Z" fill="#b22234"/><rect width="14" height="10.77" fill="#3c3b6e"/>' + estrelas + '</svg>';
    }
    return '<svg viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#aa151b"/><rect y="5" width="30" height="10" fill="#f1bf00"/></svg>';
  }

  function montarSeletor() {
    if (document.getElementById('vl-lang-switch')) return;
    var box = document.createElement('div');
    box.id = 'vl-lang-switch';
    box.setAttribute('data-vl-noi18n', '1');
    box.className = 'vl-lang-switch';
    var botoes = '';
    for (var i = 0; i < LANGS.length; i++) {
      var l = LANGS[i];
      var flag = l.id === 'pt' ? 'br' : l.id === 'en' ? 'us' : 'es';
      botoes += '<button type="button" class="vl-lang-btn' + (l.id === lang ? ' on' : '') + '" data-lang="' + l.id + '" title="' + l.nome + '" aria-label="' + l.nome + '" aria-pressed="' + (l.id === lang ? 'true' : 'false') + '">' + svgBandeira(flag) + '<span>' + l.id.toUpperCase() + '</span></button>';
    }
    box.innerHTML = '<div class="vl-lang-title">' + (TITULO_IDIOMA[lang] || 'Idioma') + '</div><div class="vl-lang-btns" role="group" aria-label="' + (TITULO_ATTR[lang] || 'Idioma') + '">' + botoes + '</div>';
    var sidebar = document.querySelector('.sidebar');
    if (sidebar) {
      box.classList.add('vl-lang-side');
      var footer = sidebar.querySelector('.sb-footer');
      try { sidebar.insertBefore(box, footer || null); } catch (e) { sidebar.appendChild(box); }
    } else {
      box.classList.add('vl-lang-floating');
      document.body.appendChild(box);
    }
    var btns = box.querySelectorAll('.vl-lang-btn');
    for (var k = 0; k < btns.length; k++) {
      btns[k].addEventListener('click', function (ev) {
        ev.preventDefault();
        ev.stopPropagation();
        mudarIdioma(this.getAttribute('data-lang'));
      });
    }
  }

  function mudarIdioma(novo) {
    if (!idiomaValido(novo) || novo === lang) return;
    try { localStorage.setItem(CHAVE_LOCAL, novo); } catch (e) { }
    try {
      if (window.electron && window.electron.invoke) {
        Promise.resolve(window.electron.invoke('idioma-set', { lang: novo })).catch(function () { }).then(function () { location.reload(); });
        return;
      }
    } catch (e) { }
    location.reload();
  }

  function css() {
    if (document.getElementById('vl-lang-style')) return;
    var s = document.createElement('style');
    s.id = 'vl-lang-style';
    s.textContent = [
      '.vl-lang-switch{font-family:inherit;color:inherit;z-index:2147483000}',
      '.vl-lang-floating{position:fixed;bottom:18px;right:18px;padding:7px 9px 8px;border:1px solid rgba(255,255,255,.14);border-radius:12px;background:rgba(17,10,15,.82);backdrop-filter:blur(12px);box-shadow:0 8px 26px rgba(0,0,0,.28)}',
      '.vl-lang-side{margin:8px 10px 4px;padding:9px 10px;border-top:1px solid rgba(255,255,255,.08);border-radius:10px;background:rgba(255,255,255,.025)}',
      '.vl-lang-title{font-size:9px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#9b93a6;margin:0 0 6px 1px}',
      '.vl-lang-btns{display:flex;align-items:center;gap:6px}',
      '.vl-lang-btn{width:38px;height:27px;display:flex;align-items:center;justify-content:center;gap:3px;padding:0;border:1px solid rgba(255,255,255,.14);border-radius:7px;background:rgba(255,255,255,.05);color:#cfc7d8;cursor:pointer;line-height:1;transition:border-color .18s,background .18s,transform .18s}',
      '.vl-lang-btn svg{width:20px;height:14px;border-radius:2px;display:block;box-shadow:0 0 0 1px rgba(0,0,0,.25) inset}',
      '.vl-lang-btn span{font-size:7px;font-weight:800;opacity:.6}',
      '.vl-lang-btn:hover{border-color:rgba(255,90,105,.7);background:rgba(255,90,105,.15)}',
      '.vl-lang-btn.on{border-color:#ff3348;background:rgba(255,51,72,.22);box-shadow:0 0 14px rgba(255,51,72,.32)}',
      '.vl-lang-btn.on span{opacity:1;color:#ffb7bf}',
      '@media (max-width:600px){.vl-lang-side{margin:6px 6px 2px}.vl-lang-btn{width:34px;height:24px}}',
    ].join('\n');
    document.head.appendChild(s);
  }

  function obterIdiomaSalvo() {
    return new Promise(function (resolve) {
      var pronto = false;
      function fim(v) { if (!pronto) { pronto = true; resolve(idiomaValido(v) ? v : PADRAO); } }
      var local = null;
      try { local = localStorage.getItem(CHAVE_LOCAL); } catch (e) { }
      try {
        if (window.electron && window.electron.invoke) {
          Promise.resolve(window.electron.invoke('idioma-get')).then(function (r) {
            var l = r && r.lang;
            if (idiomaValido(l)) fim(l);
            else fim(local);
          }).catch(function () { fim(local); });
          setTimeout(function () { fim(local); }, 1800);
          return;
        }
      } catch (e) { }
      fim(local);
    });
  }

  async function iniciar() {
    lang = await obterIdiomaSalvo();
    try { localStorage.setItem(CHAVE_LOCAL, lang); } catch (e) { }
    css();
    aplicarAtributosGlobais();
    if (lang !== 'pt') {
      traduzirArvore(document.body);
      iniciarObservador();
    }
    // O overlay do FPS fica por cima do jogo: sem bandeiras lá (a escolha é na
    // janela principal). O texto do overlay continua sendo traduzido.
    if (!/(?:^|\/)fps-overlay\.html$/i.test(location.pathname || '')) montarSeletor();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        aplicarAtributosGlobais();
        if (lang !== 'pt') traduzirArvore(document.body);
        if (!document.getElementById('vl-lang-switch')) montarSeletor();
      }, { once: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
