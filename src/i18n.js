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
  var NOMES_IDIOMA = {
    pt: { pt: 'Português', en: 'English', es: 'Español' },
    en: { pt: 'Portuguese', en: 'English', es: 'Spanish' },
    es: { pt: 'Portugués', en: 'Inglés', es: 'Español' },
  };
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
      'Preencha e-mail e senha.': 'Fill in email and password.',
      'Preencha nome, e-mail e senha.': 'Fill in name, email and password.',
      'Os dois e-mails não são iguais. Confira antes de continuar.': 'The two emails do not match. Check before continuing.',
      'A senha precisa de pelo menos 8 caracteres.': 'Password must be at least 8 characters.',
      'Aceite os termos de uso para criar a conta.': 'Accept the terms of use to create the account.',
      'E-mail ou senha incorretos.': 'Wrong email or password.',
      'Não foi possível entrar. Confira o e-mail e a senha e tente de novo.': 'Could not sign in. Check the email and password and try again.',
      'Crie sua conta': 'Create your account',
      'Leva 30 segundos. Medir o seu PC não custa nada.': 'Takes 30 seconds. Measuring your PC is free.',
      'Sem base': 'No baseline',
      'O medidor não iniciou.': 'The meter did not start.',
      'O medidor precisa de administrador: o Windows bloqueia a leitura de quadros sem ele. Use "Reabrir como admin" no topo.': 'The meter needs administrator rights: Windows blocks frame reading without it. Use "Reopen as admin" at the top.',
      'Abra um jogo: ele aparece aqui sozinho em poucos segundos.': 'Open a game: it appears here by itself in a few seconds.',
      'Jogue sem DLSS e marque a base. Depois ligue o DLSS no jogo: o ganho aparece aqui e no FPS na tela.': 'Play without DLSS and mark the baseline. Then enable DLSS in the game: the gain appears here and in the on-screen FPS.',
      'Núcleo mais rápido': 'Fastest core',
      'Não detectado': 'Not detected',
      'Nada aplicado ainda': 'Nothing applied yet',
      'Tudo no ponto': 'Everything in place',
      'Ver as otimizações': 'View optimizations',
      'Não foi possível verificar.': 'Could not check.',
      'Não foi possível marcar a base.': 'Could not mark the baseline.',
      'A gravação falhou.': 'Recording failed.',
      'Abra o jogo antes de gravar.': 'Open the game before recording.',
      'Relatório copiado. É só colar no Discord ou no suporte.': 'Report copied. Just paste it on Discord or support.',
      'Não foi possível copiar o relatório.': 'Could not copy the report.',
      'Lendo as peças deste PC…': 'Reading this PC’s parts…',
      'Nenhuma gravação ainda.': 'No recording yet.',
      'Otimizações aplicadas': 'Optimizations applied',
      'Aplicar recomendados': 'Apply recommended',
      'Desative o que você não usa logo ao ligar o PC.': 'Disable what you don’t use right at PC startup.',
      'Buscar ajuste (ex.: Edge, notificação, tela azul)…': 'Search tweak (e.g. Edge, notification, blue screen)…',
      'Buscar ajuste (ex.: Edge, notificação, tela azul)...': 'Search tweak (e.g. Edge, notification, blue screen)...',
      'Arquivos com mais de 1 dia que a limpeza pode remover.': 'Files older than 1 day that cleanup can remove.',
      'Apagar esta gravação': 'Delete this recording',
      'Apagar': 'Delete',
      'Aparece com o jogo em': 'Appears with the game in',
      '(borderless). Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima: troque o modo de tela no jogo.': '(borderless). In exclusive fullscreen Windows does not let any program draw on top: change the screen mode in the game.',
      'Aparece com o jogo em janela ou tela cheia sem bordas (borderless). Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima: troque o modo de tela no jogo.': 'Appears with the game in windowed or borderless fullscreen mode. In exclusive fullscreen Windows does not let any program draw on top: change the screen mode in the game.',
      'Ligado. Este ajuste não tem como voltar: a partir daqui o Windows gerencia o arquivo de paginação.': 'On. This tweak cannot be reverted: from now on Windows manages the paging file.',
      'Nenhum ajuste encontrado para essa busca.': 'No tweak found for this search.',
      'Precisa de administrador. Clique em "Reabrir como admin" na faixa vermelha no topo da tela.': 'Needs administrator. Click "Reopen as admin" on the red bar at the top.',
      'Seu PC está com um DNS personalizado que não é nenhum destes.': 'Your PC has a custom DNS that is not one of these.',
      'Nenhum app configurado para abrir com o Windows.': 'No app is set to open with Windows.',
      'Ative o DLSS/FSR no menu do jogo': 'Enable DLSS/FSR in the game menu',
      'Duração da gravação': 'Recording duration',
      'FPS na tela': 'FPS on screen',
      'Grave o "Antes" no jogo': 'Record the "Before" in the game',
      'Mostrar FPS na tela': 'Show FPS on screen',
      'Nome da gravação': 'Recording name',
      'Um contador pequeno por cima do jogo. Não recebe clique nem tira o foco do jogo.': 'A small counter over the game. It does not receive clicks or take focus from the game.',
      'Medido pelo Windows (PresentMon), sem mexer no jogo: seguro com anti-cheat.': 'Measured by Windows (PresentMon), without touching the game: safe with anti-cheat.',
      'Jogue sem DLSS, marque a base e depois ligue o DLSS no jogo: o ganho aparece aqui e no FPS na tela.': 'Play without DLSS, mark the baseline and then enable DLSS in the game: the gain appears here and in the on-screen FPS.',
      'O Windows já vem assim.': 'Windows already comes like this.',
      'Grave o mesmo trecho do jogo duas vezes e veja o ganho real de ativar DLSS, FSR ou qualquer otimização.': 'Record the same part of the game twice and see the real gain from enabling DLSS, FSR or any optimization.',
      'tela cheia sem bordas': 'borderless fullscreen',
      'Segoe UI': 'Segoe UI',
      'Segoe UI Variable': 'Segoe UI Variable',
      'Precisa de administrador.': 'Needs administrator.',
      'Clique em "Reabrir como admin" na faixa vermelha no topo da tela.': 'Click "Reopen as admin" on the red bar at the top.',
      'Ligado.': 'On.',
      'Desligado.': 'Off.',
      'Vale depois de reiniciar o PC.': 'Takes effect after restarting the PC.',
      'Vale depois de reiniciar o PC': 'Takes effect after restarting the PC',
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
      'Preencha e-mail e senha.': 'Completa correo y contraseña.',
      'Preencha nome, e-mail e senha.': 'Completa nombre, correo y contraseña.',
      'Os dois e-mails não são iguais. Confira antes de continuar.': 'Los dos correos no son iguales. Compruébalo antes de continuar.',
      'A senha precisa de pelo menos 8 caracteres.': 'La contraseña necesita al menos 8 caracteres.',
      'Aceite os termos de uso para criar a conta.': 'Acepta los términos de uso para crear la cuenta.',
      'E-mail ou senha incorretos.': 'Correo o contraseña incorrectos.',
      'Não foi possível entrar. Confira o e-mail e a senha e tente de novo.': 'No se pudo entrar. Comprueba el correo y la contraseña e inténtalo de nuevo.',
      'Crie sua conta': 'Crea tu cuenta',
      'Leva 30 segundos. Medir o seu PC não custa nada.': 'Tarda 30 segundos. Medir tu PC es gratis.',
      'Sem base': 'Sin base',
      'O medidor não iniciou.': 'El medidor no se inició.',
      'O medidor precisa de administrador: o Windows bloqueia a leitura de quadros sem ele. Use "Reabrir como admin" no topo.': 'El medidor necesita administrador: Windows bloquea la lectura de fotogramas sin él. Usa "Reabrir como admin" arriba.',
      'Abra um jogo: ele aparece aqui sozinho em poucos segundos.': 'Abre un juego: aparece aquí solo en unos segundos.',
      'Jogue sem DLSS e marque a base. Depois ligue o DLSS no jogo: o ganho aparece aqui e no FPS na tela.': 'Juega sin DLSS y marca la base. Después activa DLSS en el juego: la ganancia aparece aquí y en los FPS en pantalla.',
      'Núcleo mais rápido': 'Núcleo más rápido',
      'Não detectado': 'No detectado',
      'Nada aplicado ainda': 'Nada aplicado todavía',
      'Tudo no ponto': 'Todo en su punto',
      'Ver as otimizações': 'Ver las optimizaciones',
      'Não foi possível verificar.': 'No se pudo comprobar.',
      'Não foi possível marcar a base.': 'No se pudo marcar la base.',
      'A gravação falhou.': 'La grabación falló.',
      'Abra o jogo antes de gravar.': 'Abre el juego antes de grabar.',
      'Relatório copiado. É só colar no Discord ou no suporte.': 'Informe copiado. Sólo pégalo en Discord o en soporte.',
      'Não foi possível copiar o relatório.': 'No se pudo copiar el informe.',
      'Lendo as peças deste PC…': 'Leyendo las piezas de este PC…',
      'Nenhuma gravação ainda.': 'Ninguna grabación todavía.',
      'Otimizações aplicadas': 'Optimizaciones aplicadas',
      'Aplicar recomendados': 'Aplicar recomendados',
      'Desative o que você não usa logo ao ligar o PC.': 'Desactiva lo que no uses al encender el PC.',
      'Buscar ajuste (ex.: Edge, notificação, tela azul)…': 'Buscar ajuste (ej.: Edge, notificación, pantalla azul)…',
      'Buscar ajuste (ex.: Edge, notificação, tela azul)...': 'Buscar ajuste (ej.: Edge, notificación, pantalla azul)...',
      'Arquivos com mais de 1 dia que a limpeza pode remover.': 'Archivos de más de 1 día que la limpieza puede eliminar.',
      'Apagar esta gravação': 'Borrar esta grabación',
      'Apagar': 'Borrar',
      'Aparece com o jogo em': 'Aparece con el juego en',
      '(borderless). Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima: troque o modo de tela no jogo.': '(borderless). En pantalla completa exclusiva Windows no deja que ningún programa dibuje encima: cambia el modo de pantalla en el juego.',
      'Aparece com o jogo em janela ou tela cheia sem bordas (borderless). Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima: troque o modo de tela no jogo.': 'Aparece con el juego en ventana o pantalla completa sin bordes. En pantalla completa exclusiva Windows no deja que ningún programa dibuje encima: cambia el modo de pantalla en el juego.',
      'Ligado. Este ajuste não tem como voltar: a partir daqui o Windows gerencia o arquivo de paginação.': 'Activado. Este ajuste no se puede revertir: a partir de ahora Windows gestiona el archivo de paginación.',
      'Nenhum ajuste encontrado para essa busca.': 'Ningún ajuste encontrado para esta búsqueda.',
      'Precisa de administrador. Clique em "Reabrir como admin" na faixa vermelha no topo da tela.': 'Necesita administrador. Haz clic en "Reabrir como admin" en la barra roja de arriba.',
      'Seu PC está com um DNS personalizado que não é nenhum destes.': 'Tu PC tiene un DNS personalizado que no es ninguno de estos.',
      'Nenhum app configurado para abrir com o Windows.': 'Ninguna app configurada para abrirse con Windows.',
      'Ative o DLSS/FSR no menu do jogo': 'Activa DLSS/FSR en el menú del juego',
      'Duração da gravação': 'Duración de la grabación',
      'FPS na tela': 'FPS en pantalla',
      'Grave o "Antes" no jogo': 'Graba el "Antes" en el juego',
      'Mostrar FPS na tela': 'Mostrar FPS en pantalla',
      'Nome da gravação': 'Nombre de la grabación',
      'Um contador pequeno por cima do jogo. Não recebe clique nem tira o foco do jogo.': 'Un contador pequeño sobre el juego. No recibe clics ni quita el foco del juego.',
      'Medido pelo Windows (PresentMon), sem mexer no jogo: seguro com anti-cheat.': 'Medido por Windows (PresentMon), sin tocar el juego: seguro con anti-cheat.',
      'Jogue sem DLSS, marque a base e depois ligue o DLSS no jogo: o ganho aparece aqui e no FPS na tela.': 'Juega sin DLSS, marca la base y después activa DLSS en el juego: la ganancia aparece aquí y en los FPS en pantalla.',
      'O Windows já vem assim.': 'Windows ya viene así.',
      'Grave o mesmo trecho do jogo duas vezes e veja o ganho real de ativar DLSS, FSR ou qualquer otimização.': 'Graba el mismo tramo del juego dos veces y mira la ganancia real de activar DLSS, FSR o cualquier optimización.',
      'tela cheia sem bordas': 'pantalla completa sin bordes',
      'Segoe UI': 'Segoe UI',
      'Segoe UI Variable': 'Segoe UI Variable',
      'Precisa de administrador.': 'Necesita administrador.',
      'Clique em "Reabrir como admin" na faixa vermelha no topo da tela.': 'Haz clic en "Reabrir como admin" en la barra roja de arriba.',
      'Ligado.': 'Activado.',
      'Desligado.': 'Desactivado.',
      'Vale depois de reiniciar o PC.': 'Surte efecto tras reiniciar el PC.',
      'Vale depois de reiniciar o PC': 'Surte efecto tras reiniciar el PC',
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

  // Alguns termos nunca podem ser traduzidos: marca, jogo, API e sigla técnica.
  // A tradução automática às vezes troca Steam por "vapor", FiveM por "CincoM",
  // FSR por "IEF", Windows por "Ventanas". Corrigimos usando o texto original.
  function corrigirTermos(original, traduzido) {
    var src = String(original || '');
    var out = String(traduzido == null ? '' : traduzido);
    if (!out) return out;
    if (/steam/i.test(src) && !/steam/i.test(out)) out = out.replace(/vapor(?:\s+de\s+(?:água|agua))?/gi, 'Steam');
    if (/fivem/i.test(src) && !/fivem/i.test(out)) out = out.replace(/cinco\s*m/gi, 'FiveM');
    if (/\bfsr\b/i.test(src) && !/\bfsr\b/i.test(out)) out = out.replace(/\bief\b/gi, 'FSR');
    if (/re-?size\s*bar/i.test(src) && !/re-?size\s*bar/i.test(out)) {
      out = out.replace(/cambiar el tamaño de la barra/gi, 'Re-Size BAR').replace(/redimensionar la barra/gi, 'Re-Size BAR');
    }
    if (/vl\s*optimizer/i.test(src) && !/vl\s*optimizer/i.test(out)) {
      out = out.replace(/optimizador de vl|vl optimizador/gi, 'VL Optimizer');
    }
    if (/\bwindows\b/i.test(src) && !/\bwindows\b/i.test(out)) out = out.replace(/\bventanas\b/gi, 'Windows');
    if (/\bsegoe\s+ui\b/i.test(src) && !/segoe\s+ui/i.test(out)) out = out.replace(/\bsegoe\s+ui\b/gi, 'Segoe UI');
    if (/\bnvidia\b/i.test(src) && !/nvidia/i.test(out)) out = out.replace(/\bnvidia\b/gi, 'NVIDIA');
    if (/\bamd\b/i.test(src) && !/\bamd\b/i.test(out)) out = out.replace(/\bamd\b/gi, 'AMD');
    return out;
  }

  function traduzirExato(s) {
    if (!s || !lang || lang === 'pt') return null;
    var mapa = DADOS[lang];
    if (!mapa) return null;
    var k = normalizar(s);
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(mapa, k)) {
      var v = mapa[k];
      return typeof v === 'string' ? corrigirTermos(s, v) : null;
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
    var m, en = lang === 'en';
    var N = (a, b) => en ? a : b;
    var titulo = (x) => traduzirExato(x) || x;

    // Saudação com o nome do usuário.
    m = /^(Bom dia|Boa tarde|Boa noite)(,\s*)(.*)$/i.exec(txt);
    if (m) {
      var saud = m[1].toLowerCase() === 'bom dia' ? N('Good morning', 'Buenos días')
        : m[1].toLowerCase() === 'boa tarde' ? N('Good afternoon', 'Buenas tardes')
          : N('Good evening', 'Buenas noches');
      return saud + m[2] + m[3];
    }

    // Contadores e botões das páginas de otimização.
    m = /^(\d+)\s+de\s+(\d+)\s+ajustes\s+ligados$/i.exec(txt);
    if (m) return en ? m[1] + ' of ' + m[2] + ' tweaks on' : m[1] + ' de ' + m[2] + ' ajustes activados';
    m = /^(\d+)\s+de\s+(\d+)\s+ligados$/i.exec(txt);
    if (m) return en ? m[1] + ' of ' + m[2] + ' on' : m[1] + ' de ' + m[2] + ' activados';
    m = /^Aplicando\s+(\d+)\s+de\s+(\d+)…$/i.exec(txt);
    if (m) return N('Applying ' + m[1] + ' of ' + m[2] + '…', 'Aplicando ' + m[1] + ' de ' + m[2] + '…');
    m = /^Aplicar recomendados\s+\((\d+)\)$/i.exec(txt);
    if (m) return N('Apply recommended (' + m[1] + ')', 'Aplicar recomendados (' + m[1] + ')');
    if (/^Recomendados aplicados\s*✓?$/i.test(txt)) return N('Recommended applied ✓', 'Recomendados aplicados ✓');
    if (/^Rodando…$/.test(txt)) return N('Running…', 'Ejecutando…');
    if (/^Aplicando…$/.test(txt)) return N('Applying…', 'Aplicando…');
    if (/^Verificando…$/.test(txt)) return N('Checking…', 'Comprobando…');
    m = /^(\d+)\s+de\s+(\d+)\s+ajustes aplicados\.\s*(.*)$/i.exec(txt);
    if (m) {
      var resto = m[4] || '';
      var mr = /^(\d+)\s+(vale|valem) depois de reiniciar o PC\.$/i.exec(resto);
      if (mr) resto = en ? (' ' + mr[1] + (mr[1] === '1' ? ' takes effect' : ' take effect') + ' after restarting the PC.')
        : (' ' + mr[1] + ' ' + (mr[1] === '1' ? 'vale' : 'valen') + ' tras reiniciar el PC.');
      return (en ? m[1] + ' of ' + m[2] + ' tweaks applied.' : m[1] + ' de ' + m[2] + ' ajustes aplicados.') + resto;
    }
    m = /^(\d+)\s+(pendente|pendentes)$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[2] === 'pendente' ? 'pending' : 'pending'), m[1] + ' ' + (m[2] === 'pendente' ? 'pendiente' : 'pendientes'));
    m = /^Ver (a pendente|as\s+(\d+) pendentes)$/i.exec(txt);
    if (m) return m[2] ? N('View the ' + m[2] + ' pending', 'Ver las ' + m[2] + ' pendientes') : N('View the pending one', 'Ver la pendiente');
    m = /^Falta só (.+?)\.$/i.exec(txt);
    if (m) return N('Only ' + titulo(m[1]) + ' is missing.', 'Sólo falta ' + titulo(m[1]) + '.');
    m = /^Faltam (\d+) otimizações, a começar por (.+?)\.$/i.exec(txt);
    if (m) return N(m[1] + ' optimizations are missing, starting with ' + titulo(m[2]) + '.', 'Faltan ' + m[1] + ' optimizaciones, empezando por ' + titulo(m[2]) + '.');
    if (/^Todos os ajustes recomendados para o seu PC estão ligados\./i.test(txt)) {
      return N('All recommended tweaks for your PC are on. Any of them can be turned off whenever you want.', 'Todos los ajustes recomendados para tu PC están activados. Cualquiera puede desactivarse cuando quieras.');
    }
    m = /^(\d+)\s+(app abre|apps abrem) junto com o Windows\.$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'app opens' : 'apps open') + ' with Windows.', m[1] + ' ' + (m[1] === '1' ? 'app se abre' : 'apps se abren') + ' con Windows.');
    m = /^(.+) de temporários para limpar\.$/i.exec(txt);
    if (m) return N(m[1] + ' of temporary files to clean.', m[1] + ' de temporales para limpiar.');
    m = /^(\d+)\s+(vale|valem) depois de reiniciar o PC\.$/i.exec(txt);
    if (m) return N(m[1] + (m[1] === '1' ? ' takes effect' : ' take effect') + ' after restarting the PC.', m[1] + (m[1] === '1' ? ' vale' : ' valen') + ' tras reiniciar el PC.');
    m = /^(\d+)\s+de\s+(\d+)$/i.exec(txt);
    if (m) return en ? m[1] + ' of ' + m[2] : m[1] + ' de ' + m[2];
    if (/^de\s+/i.test(txt)) return (en ? 'of ' : 'de ') + txt.slice(3);

    // Última execução ("há 2 h", "há 3 dias").
    m = /^última vez há (.+)$/i.exec(txt);
    if (m) {
      var dur = m[1].replace(/^(\d+)\s*dias?$/i, en ? '$1 days' : '$1 días')
        .replace(/^(\d+)\s*min$/i, '$1 min')
        .replace(/^(\d+)\s*h$/i, '$1 h');
      return N('last time ' + dur + ' ago', 'última vez hace ' + dur);
    }

    // Toasts: "Título: ligado.", "Título: desligado, voltou como estava." etc.
    m = /^O Windows já vem assim\.\s*(.+)$/i.exec(txt);
    if (m) {
      var depois = traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1];
      return N('Windows already comes like this. ' + depois, 'Windows ya viene así. ' + depois);
    }
    m = /^(.+?):\s*ligado\.\s*Vale depois de reiniciar o PC\.$/i.exec(txt);
    if (m) return N(titulo(m[1]) + ': on. Takes effect after restarting the PC.', titulo(m[1]) + ': activado. Surte efecto tras reiniciar el PC.');
    m = /^(.+?):\s*(ligado|desligado|concluído)\.$/i.exec(txt);
    if (m) {
      var suf = m[2].toLowerCase();
      var sfx = suf === 'ligado' ? N('on', 'activado') : suf === 'desligado' ? N('off', 'desactivado') : N('done', 'completado');
      return titulo(m[1]) + ': ' + sfx + '.';
    }
    m = /^(.+?):\s*desligado, voltou como estava\.$/i.exec(txt);
    if (m) return N(titulo(m[1]) + ': off, returned to how it was.', titulo(m[1]) + ': desactivado, volvió como estaba.');
    m = /^(.+?):\s*não foi possível (aplicar|desfazer|concluir)\.$/i.exec(txt);
    if (m) return N(titulo(m[1]) + ': could not ' + (m[2] === 'aplicar' ? 'apply' : m[2] === 'desfazer' ? 'undo' : 'finish') + '.', titulo(m[1]) + ': no se pudo ' + (m[2] === 'aplicar' ? 'aplicar' : m[2] === 'desfazer' ? 'deshacer' : 'completar') + '.');
    m = /^(.+?):\s*(.+)$/.exec(txt);
    if (m) {
      var mt = traduzirExato(m[2]) || null;
      var tt = traduzirExato(m[1]) || titulo(m[1]);
      if (mt && tt !== m[1]) return tt + ': ' + mt;
    }

    // Login / validação / confirms.
    m = /^Falha de conexão:\s*(.+)$/i.exec(txt);
    if (m) return N('Connection failed: ' + m[1], 'Error de conexión: ' + m[1]);
    if (/^Aplicar (\d+) ajustes? recomendados?\?$/i.test(txt)) {
      m = /^Aplicar (\d+) ajustes? recomendados?\?$/i.exec(txt);
      return N('Apply ' + m[1] + ' recommended tweak' + (m[1] === '1' ? '' : 's') + '?', '¿Aplicar ' + m[1] + ' ajuste' + (m[1] === '1' ? '' : 's') + ' recomendado' + (m[1] === '1' ? '' : 's') + '?');
    }
    if (/^Todos têm volta: dá para desligar um por um depois\.$/.test(txt)) return N('All can be reverted: you can turn them off one by one later.', 'Todos se pueden revertir: puedes desactivarlos uno por uno después.');
    if (/^Depois disso não dá para recuperar os arquivos que estão nela\.$/.test(txt)) return N('After that you cannot recover the files in it.', 'Después de eso no podrás recuperar los archivos que contiene.');
    m = /^Remover o OptiScaler de (.+)\?$/i.exec(txt);
    if (m) return N('Remove OptiScaler from ' + m[1] + '?', '¿Quitar OptiScaler de ' + m[1] + '?');
    if (/^Os arquivos originais do jogo voltam para o lugar\.$/.test(txt)) return N('The game original files return to their place.', 'Los archivos originales del juego vuelven a su lugar.');
    if (/^Este jogo tem anti-cheat\. Continue só se for jogar offline\.$/.test(txt)) return N('This game has anti-cheat. Continue only if you are playing offline.', 'Este juego tiene anti-cheat. Continúa solo si vas a jugar sin conexión.');
    if (/^Voltar os gráficos do FiveM para como estavam antes do VL\?$/.test(txt)) return N('Restore FiveM graphics to how they were before VL?', '¿Restaurar los gráficos de FiveM como estaban antes de VL?');
    if (/^Esvaziar a Lixeira\?$/.test(txt)) return N('Empty the Recycle Bin?', '¿Vaciar la Papelera de reciclaje?');
    m = /^Ligado\s+—\s+clique para voltar como estava$/i.exec(txt);
    if (m) return N('On — click to return it to how it was', 'Activado — haz clic para volver a como estaba');
    m = /^Desligado\s+—\s+clique para aplicar$/i.exec(txt);
    if (m) return N('Off — click to apply', 'Desactivado — haz clic para aplicar');
    m = /^(\d+)\s+programas?$/i.exec(txt);
    if (m) return N(m[1] + (m[1] === '1' ? ' program' : ' programs'), m[1] + (m[1] === '1' ? ' programa' : ' programas'));
    m = /^(.+)\s+de arquivos temporários$/i.exec(txt);
    if (m) return N(m[1] + ' of temporary files', m[1] + ' de archivos temporales');

    // FPS / informações do PC com valores dinâmicos.
    m = /^Base\s+([\d.,]+)\s+FPS$/i.exec(txt);
    if (m) return N('Base ' + m[1] + ' FPS', 'Base ' + m[1] + ' FPS');
    m = /^Marcada em (.+)\. Abra esse jogo para ver o ganho\.$/i.exec(txt);
    if (m) return N('Marked in ' + m[1] + '. Open that game to see the gain.', 'Marcada en ' + m[1] + '. Abre ese juego para ver la ganancia.');
    m = /^Gravando (.+) por (\d+) s\. Volte para o jogo e jogue normalmente\.$/i.exec(txt);
    if (m) return N('Recording ' + m[1] + ' for ' + m[2] + ' s. Go back to the game and play normally.', 'Grabando ' + m[1] + ' durante ' + m[2] + ' s. Vuelve al juego y juega normalmente.');
    m = /^Gravando (.+)… (\d+) s$/i.exec(txt);
    if (m) return N('Recording ' + m[1] + '… ' + m[2] + ' s', 'Grabando ' + m[1] + '… ' + m[2] + ' s');
    m = /^(\d+) núcleos e (\d+) threads$/i.exec(txt);
    if (m) return N(m[1] + ' cores and ' + m[2] + ' threads', m[1] + ' núcleos y ' + m[2] + ' hilos');
    m = /^([\d.,]+) GHz de base$/i.exec(txt);
    if (m) return N(m[1] + ' GHz base', m[1] + ' GHz de base');
    m = /^soquete (.+)$/i.exec(txt);
    if (m) return N('socket ' + m[1], 'zócalo ' + m[1]);
    return null;
  }

  function traduzirString(s) {
    if (lang === 'pt') return null;
    var original = String(s);
    // Avisos do motor começam com "⚠ "; ícones não entram na chave do dicionário.
    var prefixo = /^([⚠✅❌•·]+\s*)([\s\S]*)$/.exec(original);
    if (prefixo) {
      var corpo = traduzirString(prefixo[2]);
      if (corpo) return prefixo[1] + corpo;
    }
    var exato = traduzirExato(original);
    if (exato) return exato;
    // Texto composto no mesmo nó (ex.: hero do dashboard com 3 frases).
    // Divide antes de aplicar padrões para um regex guloso não engolir o resto.
    if (/[.!?…]\s+/.test(original)) {
      var partes = original.split(/(?<=[.!?…])\s+/);
      var mudou = false;
      var saida = partes.map(function (parte) {
        var t = traduzirExato(parte) || traduzirPadrao(parte);
        if (t) { mudou = true; return t; }
        return parte;
      });
      if (mudou) return saida.join(' ');
    }
    return traduzirPadrao(original);
  }

  function traduzirTextoNode(node) {
    if (!node || node.nodeType !== 3 || paiIgnorado(node)) return;
    var original = node.nodeValue;
    if (textoIgnorado(original)) return;
    var anterior = NODOS ? NODOS.get(node) : null;
    if (anterior && anterior.lang === lang && anterior.texto === original) return;
    var traduzido = traduzirString(original);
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
    var traduzido = traduzirString(original);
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
      var nome = (NOMES_IDIOMA[lang] && NOMES_IDIOMA[lang][l.id]) || l.nome;
      botoes += '<button type="button" class="vl-lang-btn' + (l.id === lang ? ' on' : '') + '" data-lang="' + l.id + '" title="' + nome + '" aria-label="' + nome + '" aria-pressed="' + (l.id === lang ? 'true' : 'false') + '">' + svgBandeira(flag) + '<span>' + l.id.toUpperCase() + '</span></button>';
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

  function traduzirMensagem(msg) {
    if (lang === 'pt') return String(msg || '');
    return String(msg || '').split('\n').map(function (linha) {
      var b = /^(\s*[•\-]\s*)(.*)$/.exec(linha);
      if (b) return b[1] + (traduzirString(b[2]) || b[2]);
      return traduzirString(linha) || linha;
    }).join('\n');
  }

  function instalarNativos() {
    if (window.__vlNativosI18n) return;
    window.__vlNativosI18n = true;
    var c = window.confirm;
    if (typeof c === 'function') {
      window.confirm = function (mensagem) {
        try { return c.call(window, lang === 'pt' ? mensagem : traduzirMensagem(mensagem)); }
        catch (e) { return c.call(window, mensagem); }
      };
    }
    var a = window.alert;
    if (typeof a === 'function') {
      window.alert = function (mensagem) {
        try { return a.call(window, lang === 'pt' ? mensagem : traduzirMensagem(mensagem)); }
        catch (e) { return a.call(window, mensagem); }
      };
    }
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
    instalarNativos();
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

  // Gancho de teste (não usado pela tela): permite validar frases dinâmicas
  // sem abrir um confirm nativo. Não expõe token nem dado do usuário.
  try {
    window.__VL_I18N_TEST__ = {
      traduzir: traduzirMensagem,
      texto: traduzirString,
      idioma: function () { return lang; },
    };
  } catch (e) { }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  } else {
    iniciar();
  }
})();
