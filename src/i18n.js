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
      'Qualquer um pode ser desligado quando você quiser.': 'Any of them can be turned off whenever you want.',
      'Tudo aqui tem volta: desligue para deixar como estava.': 'Everything here is reversible: turn it off to put it back how it was.',
      'o backup fica na pasta de dados do VL, em "desinstalacoes"': 'the backup stays in the VL data folder, in "uninstalls"',
      'VL Optimizer': 'VL Optimizer',
      'Discord': 'Discord',
      'Segoe UI Variable Display': 'Segoe UI Variable Display',
      'VL Optimizer — Entrar': 'VL Optimizer — Sign in',
      'VL Optimizer — Criar conta': 'VL Optimizer — Create account',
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
      'Qualquer um pode ser desligado quando você quiser.': 'Cualquiera puede desactivarse cuando quieras.',
      'Tudo aqui tem volta: desligue para deixar como estava.': 'Todo aquí se puede revertir: desactívalo para dejarlo como estaba.',
      'o backup fica na pasta de dados do VL, em "desinstalacoes"': 'la copia de seguridad queda en la carpeta de datos de VL, en "desinstalaciones"',
      'VL Optimizer': 'VL Optimizer',
      'Discord': 'Discord',
      'Segoe UI Variable Display': 'Segoe UI Variable Display',
      'VL Optimizer — Entrar': 'VL Optimizer — Iniciar sesión',
      'VL Optimizer — Criar conta': 'VL Optimizer — Crear cuenta',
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
    if (/\bdiscord\b/i.test(src) && !/\bdiscord\b/i.test(out)) out = out.replace(/\bdiscordia\b/gi, 'Discord');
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
    var detalhe = (x) => {
      try { return traduzirExato(x) || traduzirPadrao(x) || x; }
      catch (e) { return x; }
    };
    var detalheLow = (x) => String(x).replace(/\bmelhor\b/gi, en ? 'better' : 'mejor').replace(/\bpior\b/gi, en ? 'worse' : 'peor');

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
    m = /^(\d+)\s+de\s+(\d+)\s+recomendados$/i.exec(txt);
    if (m) return en ? m[1] + ' of ' + m[2] + ' recommended' : m[1] + ' de ' + m[2] + ' recomendados';
    if (/^Recomendados\s*✓?$/.test(txt)) return en ? 'Recommended ✓' : 'Recomendados ✓';
    if (/^Sons ligados$/.test(txt)) return en ? 'Sound on' : 'Sonido activado';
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
      var resto = m[3] || '';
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
      return N('All recommended tweaks for your PC are on.', 'Todos los ajustes recomendados para tu PC están activados.');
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

    // ── Textos interpolados (nomes, números, tamanhos e horários) ──
    // Programas instalados.
    m = /^([\d.,]+)\s+programas?(?:\s+·\s+(.+))?$/i.exec(txt);
    if (m) return en ? (m[1] + (m[1] === '1' ? ' program' : ' programs') + (m[2] ? ' · ' + m[2] : ''))
      : (m[1] + (m[1] === '1' ? ' programa' : ' programas') + (m[2] ? ' · ' + m[2] : ''));
    if (/^Nenhum programa encontrado para essa busca\.$/.test(txt)) return N('No program found for this search.', 'Ningún programa encontrado para esta búsqueda.');
    if (/^Não foi possível ler os programas\.$/.test(txt)) return N('Could not read the programs.', 'No se pudieron leer los programas.');
    m = /^versão ([\d][\w.-]*)$/i.exec(txt);
    if (m) return N('version ' + m[1], 'versión ' + m[1]);
    m = /^instalado em (.+)$/i.exec(txt);
    if (m) return N('installed on ' + m[1], 'instalado el ' + m[1]);

    // Limpeza de disco.
    m = /^Limpeza:\s*(.+?)\s+liberados\.(.*)$/i.exec(txt);
    if (m) {
      var restoLimpeza = m[2] || '';
      var ml = /^\s*(\d+)\s+(app abriu|apps abriram) no meio e (ficou|ficaram) de fora\.$/i.exec(restoLimpeza);
      if (ml) restoLimpeza = N(' ' + ml[1] + ' ' + (ml[1] === '1' ? 'app opened' : 'apps opened') + ' in the middle and ' + (ml[1] === '1' ? 'was' : 'were') + ' left out.', ' ' + ml[1] + ' ' + (ml[1] === '1' ? 'app se abrió' : 'apps se abrieron') + ' en medio y ' + (ml[1] === '1' ? 'quedó' : 'quedaron') + ' fuera.');
      return N('Cleanup: ' + m[1] + ' freed.', 'Limpieza: ' + m[1] + ' liberados.') + restoLimpeza;
    }
    m = /^Limpeza:\s*(.+)$/i.exec(txt);
    if (m) return N('Cleanup: ' + m[1], 'Limpieza: ' + m[1]);
    m = /^Limpeza de arquivos:\s*(.+)$/i.exec(txt);
    if (m) return N('File cleanup: ' + m[1], 'Limpieza de archivos: ' + m[1]);
    m = /^Lendo (.+?)…\s*([\d.,]+)\s+arquivos(?:\s+·\s+(.+))?$/i.exec(txt);
    if (m) return N('Reading ' + m[1] + '… ' + m[2] + ' files' + (m[3] ? ' · ' + m[3] : ''), 'Leyendo ' + m[1] + '… ' + m[2] + ' archivos' + (m[3] ? ' · ' + m[3] : ''));
    m = /^Preparando a leitura de (.+)…$/i.exec(txt);
    if (m) return N('Preparing to read ' + m[1] + '…', 'Preparando la lectura de ' + m[1] + '…');
    m = /^Ainda não analisado\.\s*(.+)\s+ocupados\.$/i.exec(txt);
    if (m) return N('Not analyzed yet. ' + m[1] + ' used.', 'Aún no analizado. ' + m[1] + ' ocupados.');
    m = /^(.+?) em ([\d.,]+) arquivos · lido às (.+)$/i.exec(txt);
    if (m) return N(m[1] + ' in ' + m[2] + ' files · read at ' + m[3], m[1] + ' en ' + m[2] + ' archivos · leído a las ' + m[3]);
    if (/^Não foi possível analisar agora\.$/.test(txt)) return N('Could not analyze now.', 'No se pudo analizar ahora.');
    if (/^Não foi possível ler o disco\.$/.test(txt)) return N('Could not read the disk.', 'No se pudo leer el disco.');
    m = /^Analisar (.+)$/i.exec(txt);
    if (m) return N('Analyze ' + m[1], 'Analizar ' + m[1]);

    // Informações do PC.
    // Selos, botões e tempos das páginas de otimização.
    if (/^Analisando…$/.test(txt)) return N('Analyzing…', 'Analizando…');
    if (/^Limpando…$/.test(txt)) return N('Cleaning…', 'Limpiando…');
    if (/^Verificar$/.test(txt)) return N('Check', 'Comprobar');
    if (/^Executar$/.test(txt)) return N('Run', 'Ejecutar');
    if (/^Uma vez$/.test(txt)) return N('One time', 'Una vez');
    if (/^Só verifica$/.test(txt)) return N('Checks only', 'Sólo comprueba');
    m = /^(.+?) · pode continuar usando o PC$/i.exec(txt);
    if (m) return N((traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]) + ' · you can keep using the PC', (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]) + ' · puedes seguir usando el PC');
    m = /^⏱\s*(.+?) · pode continuar usando o PC$/i.exec(txt);
    if (m) return N('⏱ ' + (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]) + ' · you can keep using the PC', '⏱ ' + (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]) + ' · puedes seguir usando el PC');
    m = /^Leva de (.+)$/i.exec(txt);
    if (m) return N('Takes from ' + m[1], 'Tarda de ' + m[1]);
    m = /^⏱\s*(.+)$/i.exec(txt);
    if (m) return '⏱ ' + (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]);

    // Valores de configuração do GTA RP.
    var valorGta = function (x) {
      var mapa = en
        ? { 'desligado': 'off', 'desligada': 'off', 'ligada': 'on', 'Normal': 'Normal', 'Alta': 'High', 'Muito alta': 'Very high', 'Ultra': 'Ultra', 'sem bordas': 'borderless', 'janela': 'windowed', 'tela cheia': 'fullscreen', 'Nativo': 'Native' }
        : { 'desligado': 'desactivado', 'desligada': 'desactivada', 'ligada': 'activada', 'Normal': 'Normal', 'Alta': 'Alta', 'Muito alta': 'Muy alta', 'Ultra': 'Ultra', 'sem bordas': 'sin bordes', 'janela': 'ventana', 'tela cheia': 'pantalla completa', 'Nativo': 'Nativo' };
      return mapa[x] || x;
    };
    m = /^Agora: MSAA (.+) · Grama (.+) · Distância estendida (.+) · Frame Scaling (.+) · (.+)$/i.exec(txt);
    if (m) return N('Now: MSAA ' + valorGta(m[1]) + ' · Grass ' + valorGta(m[2]) + ' · Extended distance ' + valorGta(m[3]) + ' · Frame Scaling ' + valorGta(m[4]) + ' · ' + valorGta(m[5]), 'Ahora: MSAA ' + valorGta(m[1]) + ' · Hierba ' + valorGta(m[2]) + ' · Distancia extendida ' + valorGta(m[3]) + ' · Frame Scaling ' + valorGta(m[4]) + ' · ' + valorGta(m[5]));
    m = /^(.+) de memória de vídeo$/i.exec(txt);
    if (m) return N(m[1] + ' of video memory', m[1] + ' de memoria de vídeo');
    m = /^driver (.+?)(?:\s+de\s+(.+))?$/i.exec(txt);
    if (m) return N('driver ' + m[1] + (m[2] ? ' from ' + m[2] : ''), 'driver ' + m[1] + (m[2] ? ' de ' + m[2] : ''));
    m = /^([\d.,]+)\s+pentes? de (.+)$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'stick' : 'sticks') + ' of ' + m[2], m[1] + ' ' + (m[1] === '1' ? 'módulo' : 'módulos') + ' de ' + m[2]);
    m = /^([\d.,]+)\s+pentes?$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'stick' : 'sticks'), m[1] + ' ' + (m[1] === '1' ? 'módulo' : 'módulos'));

    // Atualização.
    m = /^Baixando a versão (.+?)…\s*([\d.,]+)%$/i.exec(txt);
    if (m) return N('Downloading version ' + m[1] + '… ' + m[2] + '%', 'Descargando la versión ' + m[1] + '… ' + m[2] + '%');
    m = /^Conferindo a assinatura da versão (.+?)…$/i.exec(txt);
    if (m) return N('Checking version ' + m[1] + ' signature…', 'Comprobando la firma de la versión ' + m[1] + '…');
    m = /^Versão (.+?) pronta para instalar\.$/i.exec(txt);
    if (m) return N('Version ' + m[1] + ' ready to install.', 'Versión ' + m[1] + ' lista para instalar.');
    if (/^Reiniciar e atualizar$/.test(txt)) return N('Restart and update', 'Reiniciar y actualizar');

    // Base de FPS e OptiScaler.
    m = /^Base marcada:\s*([\d.,]+)\s*FPS\. Agora ligue o DLSS no jogo\.$/i.exec(txt);
    if (m) return N('Baseline marked: ' + m[1] + ' FPS. Now enable DLSS in the game.', 'Base marcada: ' + m[1] + ' FPS. Ahora activa DLSS en el juego.');
    m = /^OptiScaler instalado em (.+?)\. Abra o jogo e escolha o upscaler no menu de gráficos\.$/i.exec(txt);
    if (m) return N('OptiScaler installed in ' + m[1] + '. Open the game and choose the upscaler in the graphics menu.', 'OptiScaler instalado en ' + m[1] + '. Abre el juego y elige el upscaler en el menú de gráficos.');

    // Tour e busca.
    if (/^Pular tutorial$/.test(txt)) return N('Skip tutorial', 'Omitir tutorial');
    if (/^Fechar tour$/.test(txt)) return N('Close tour', 'Cerrar tour');
    if (/^Agora não$/.test(txt)) return N('Not now', 'Ahora no');
    m = /^Passo (\d+) de (\d+)$/i.exec(txt);
    if (m) return N('Step ' + m[1] + ' of ' + m[2], 'Paso ' + m[1] + ' de ' + m[2]);
    m = /^O que dá para fazer em (.+)$/i.exec(txt);
    if (m) return N('What you can do in ' + m[1], 'Lo que puedes hacer en ' + m[1]);
    m = /^Todas as páginas do app, na ordem do menu, com o que dá para fazer em cada uma\. São (\d+) passos e dá para sair quando quiser com Esc\. Nada é aplicado no seu PC\.$/i.exec(txt);
    if (m) return N('All app pages, in menu order, with what you can do on each one. There are ' + m[1] + ' steps and you can leave anytime with Esc. Nothing is applied to your PC.', 'Todas las páginas de la app, en el orden del menú, con lo que puedes hacer en cada una. Son ' + m[1] + ' pasos y puedes salir cuando quieras con Esc. No se aplica nada en tu PC.');
    m = /^Nada encontrado para "(.+)"\.$/i.exec(txt);
    if (m) return N('Nothing found for "' + m[1] + '".', 'Nada encontrado para "' + m[1] + '".');
    m = /^\+?\s*([\d.,]+)\s+resultados?: escreva mais para filtrar$/i.exec(txt);
    if (m) return N(m[1] + ' results: type more to filter', m[1] + ' resultados: escribe más para filtrar');
    m = /^·?\s*([\d.,]+) s de jogo$/i.exec(txt);
    if (m) return N(m[1] + ' s of game', m[1] + ' s de juego');
    m = /^Gravação "(.+)": ([\d.,]+) FPS de média\.$/i.exec(txt);
    if (m) return N('Recording "' + m[1] + '": ' + m[2] + ' FPS average.', 'Grabación "' + m[1] + '": ' + m[2] + ' FPS de media.');
    m = /^Disco (.+) analisado$/i.exec(txt);
    if (m) return N('Disk ' + m[1] + ' analyzed', 'Disco ' + m[1] + ' analizado');
    m = /^há ([\d.,]+) (min|h|d)$/i.exec(txt);
    if (m) return N(m[1] + ' ' + m[2] + ' ago', 'hace ' + m[1] + ' ' + m[2]);
    m = /^provável ([\d.,]+) (kHz|Hz)$/i.exec(txt);
    if (m) return N('likely ' + m[1] + ' ' + m[2], 'probable ' + m[1] + ' ' + m[2]);
    m = /^Tem (.+): dá para usar o OptiScaler\.$/i.exec(txt);
    if (m) return N('Has ' + m[1] + ': you can use OptiScaler.', 'Tiene ' + m[1] + ': puedes usar OptiScaler.');
    m = /^([\d.,]+) ainda está instalado$/i.exec(txt);
    if (m) return N(m[1] + ' is still installed', m[1] + ' todavía está instalado');
    m = /^([\d.,]+) ajustes? recomendados? desligados?$/i.exec(txt);
    if (m) return N(m[1] + ' recommended tweak' + (m[1] === '1' ? '' : 's') + ' off', m[1] + ' ajuste' + (m[1] === '1' ? '' : 's') + ' recomendado' + (m[1] === '1' ? '' : 's') + ' desactivado' + (m[1] === '1' ? '' : 's'));
    m = /^([\d.,]+)% de desconto$/i.exec(txt);
    if (m) return N(m[1] + '% off', m[1] + '% de descuento');
    m = /^Oferta:\s*(.+)$/i.exec(txt);
    if (m) return N('Offer: ' + (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]), 'Oferta: ' + (traduzirExato(m[1]) || traduzirPadrao(m[1]) || m[1]));
    m = /^([\d.,]+)% de desconto$/i.exec(txt);
    if (m) return N(m[1] + '% off', m[1] + '% de descuento');
    m = /^(.+) de desconto$/i.exec(txt);
    if (m) return N(m[1] + ' off', m[1] + ' de descuento');
    m = /^upgrade:\s*os (.+) do mensal viram crédito$/i.exec(txt);
    if (m) return N('upgrade: the ' + m[1] + ' from the monthly plan become credit', 'upgrade: los ' + m[1] + ' del mensual se convierten en crédito');
    m = /^([\d.,]+) dias?, sem renovação automática$/i.exec(txt);
    if (m) return N(m[1] + ' days, no automatic renewal', m[1] + ' días, sin renovación automática');
    m = /^Você ganha ([\d.,]+) dias de plano a cada amigo que comprar\.$/i.exec(txt);
    if (m) return N('You earn ' + m[1] + ' plan days for every friend who buys.', 'Ganas ' + m[1] + ' días de plan por cada amigo que compre.');
    m = /^Código (.+) copiado\. Mande para o seu amigo\.$/i.exec(txt);
    if (m) return N('Code ' + m[1] + ' copied. Send it to your friend.', 'Código ' + m[1] + ' copiado. Envíalo a tu amigo.');
    m = /^Seu PC ainda tem (.+)\. O plano pago libera todos, e cada um tem volta\.$/i.exec(txt);
    if (m) return N('Your PC still has ' + detalhe(m[1]) + '. The paid plan unlocks all of them, and each one can be reverted.', 'Tu PC aún tiene ' + detalhe(m[1]) + '. El plan pago los libera todos, y cada uno se puede revertir.');
    m = /^Seu PC ainda tem (.+)\. Com o plano pago você liga todos e grava de novo para comparar no mesmo jogo\.$/i.exec(txt);
    if (m) return N('Your PC still has ' + detalhe(m[1]) + '. With the paid plan you turn everything on and record again to compare in the same game.', 'Tu PC aún tiene ' + detalhe(m[1]) + '. Con el plan pago activas todo y grabas de nuevo para comparar en el mismo juego.');
    m = /^Ela liga o básico\. Seu PC ainda tem (.+), liberados no plano pago\.$/i.exec(txt);
    if (m) return N('It turns on the basics. Your PC still has ' + detalhe(m[1]) + ', unlocked in the paid plan.', 'Activa lo básico. Tu PC aún tiene ' + detalhe(m[1]) + ', liberados en el plan pago.');
    m = /^Renove o mensal ou passe para o vitalício por (.+): os (.+) do mensal viram crédito\.$/i.exec(txt);
    if (m) return N('Renew the monthly or switch to lifetime for ' + m[1] + ': the ' + m[2] + ' from the monthly become credit.', 'Renueva el mensual o pasa al vitalicio por ' + m[1] + ': los ' + m[2] + ' del mensual se convierten en crédito.');
    m = /^Cupom (.+): (.+)\. Já vem aplicado ao abrir os planos\.$/i.exec(txt);
    if (m) return N('Coupon ' + m[1] + ': ' + detalhe(m[2]) + '. Already applied when you open the plans.', 'Cupón ' + m[1] + ': ' + detalhe(m[2]) + '. Ya viene aplicado al abrir los planes.');
    m = /^Vitalício por (.+)$/i.exec(txt);
    if (m) return N('Lifetime for ' + m[1], 'Vitalicio por ' + m[1]);
    m = /^Os (.+) que você pagou no mensal viram crédito enquanto ele estiver ativo\.$/i.exec(txt);
    if (m) return N('The ' + m[1] + ' you paid on the monthly become credit while it is active.', 'Los ' + m[1] + ' que pagaste en el mensual se convierten en crédito mientras esté activo.');
    m = /^os engasgos diminuíram \(1% low ([\d.,]+)% melhor\)$/i.exec(txt);
    if (m) return N('stutters decreased (1% low ' + m[1] + '% better)', 'los tirones disminuyeron (1% low ' + m[1] + '% mejor)');
    m = /^os engasgos aumentaram \(1% low ([\d.,]+)% pior\)$/i.exec(txt);
    if (m) return N('stutters increased (1% low ' + m[1] + '% worse)', 'los tirones aumentaron (1% low ' + m[1] + '% peor)');
    m = /^os engasgos diminuíram \(([^)]*)\)$/i.exec(txt);
    if (m) return N('stutters decreased (' + m[1] + ')', 'los tirones disminuyeron (' + m[1] + ')');
    m = /^Agora: MSAA (.+) · Grama (.+) · Distância estendida (.+) · Frame Scaling (.+) · (.+)$/i.exec(txt);
    if (m) return N('Now: MSAA ' + valorGta(m[1]) + ' · Grass ' + valorGta(m[2]) + ' · Extended distance ' + valorGta(m[3]) + ' · Frame Scaling ' + valorGta(m[4]) + ' · ' + valorGta(m[5]), 'Ahora: MSAA ' + valorGta(m[1]) + ' · Hierba ' + valorGta(m[2]) + ' · Distancia extendida ' + valorGta(m[3]) + ' · Frame Scaling ' + valorGta(m[4]) + ' · ' + valorGta(m[5]));

    // Dashboard: inicialização, restauração, gargalo e memória.
    m = /^Configurações restauradas \((\d+) otimizaç(?:ão|ões)\)\.$/i.exec(txt);
    if (m) return N('Settings restored (' + m[1] + ' optimization' + (m[1] === '1' ? '' : 's') + ').', 'Configuración restaurada (' + m[1] + (m[1] === '1' ? ' optimización' : ' optimizaciones') + ').');
    m = /^Não foi possível restaurar:\s*(.+)$/i.exec(txt);
    if (m) return N('Could not restore: ' + detalhe(m[1]), 'No se pudo restaurar: ' + detalhe(m[1]));
    m = /^(\d+)\s+(app abre|apps abrem) com o Windows$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'app opens' : 'apps open') + ' with Windows', m[1] + ' ' + (m[1] === '1' ? 'app se abre' : 'apps se abren') + ' con Windows');
    m = /^Só (.+) para limpar agora\.$/i.exec(txt);
    if (m) return N('Only ' + m[1] + ' to clean now.', 'Sólo ' + m[1] + ' para limpiar ahora.');
    m = /^(.+?) (vai abrir|não vai mais abrir) com o Windows\.$/i.exec(txt);
    if (m) return N(m[1] + (m[2] === 'vai abrir' ? ' will open' : ' will no longer open') + ' with Windows.', m[1] + (m[2] === 'vai abrir' ? ' se abrirá' : ' ya no se abrirá') + ' con Windows.');
    m = /^(.+?) (ativado|desativado) na inicialização$/i.exec(txt);
    if (m) return N(m[1] + (m[2] === 'ativado' ? ' enabled' : ' disabled') + ' at startup', m[1] + (m[2] === 'ativado' ? ' activado' : ' desactivado') + ' en el inicio');
    m = /^Não foi possível alterar (.+?):\s*(.+)$/i.exec(txt);
    if (m) return N('Could not change ' + m[1] + ': ' + detalhe(m[2]), 'No se pudo cambiar ' + m[1] + ': ' + detalhe(m[2]));
    m = /^(.+?) — concluído!$/i.exec(txt);
    if (m) return N(titulo(m[1]) + ' — done!', titulo(m[1]) + ' — ¡completado!');
    m = /^(.+?) — falhou:\s*(.+)$/i.exec(txt);
    if (m) return N(titulo(m[1]) + ' — failed: ' + detalhe(m[2]), titulo(m[1]) + ' — falló: ' + detalhe(m[2]));
    m = /^Não foi possível reverter:\s*(.+)$/i.exec(txt);
    if (m) return N('Could not revert: ' + detalhe(m[1]), 'No se pudo revertir: ' + detalhe(m[1]));
    m = /^Limpeza automática ligada: a cada (.+)\.$/i.exec(txt);
    if (m) return N('Automatic cleanup on: every ' + m[1] + '.', 'Limpieza automática activada: cada ' + m[1] + '.');
    m = /^Medindo (.+?): volte para o jogo$/i.exec(txt);
    if (m) return N('Measuring ' + m[1] + ': go back to the game', 'Midiendo ' + m[1] + ': vuelve al juego');
    m = /^([\d.,]+) s de partida$/i.exec(txt);
    if (m) return N(m[1] + ' s of gameplay', m[1] + ' s de partida');
    m = /^([\d.,]+) s de jogo$/i.exec(txt);
    if (m) return N(m[1] + ' s of game', m[1] + ' s de juego');
    if (/^Não encerrou: processo protegido\.$/.test(txt)) return N('Did not close: protected process.', 'No se cerró: proceso protegido.');
    m = /^Não encerrou:\s*(.+)$/i.exec(txt);
    if (m) return N('Did not close: ' + detalhe(m[1]), 'No se cerró: ' + detalhe(m[1]));
    m = /^Capa de (.+)$/i.exec(txt);
    if (m) return N('Cover of ' + m[1], 'Portada de ' + m[1]);
    m = /^Não deu para apagar (.+)$/i.exec(txt);
    if (m) return N('Could not delete ' + detalhe(m[1]), 'No se pudo borrar ' + detalhe(m[1]));
    m = /^([\d.,]+)\s+(pastas? foram|pasta foi) para a Lixeira(.*)$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'folder was' : 'folders were') + ' sent to the Recycle Bin' + m[3], m[1] + ' ' + (m[1] === '1' ? 'carpeta fue' : 'carpetas fueron') + ' a la Papelera' + m[3]);
    m = /^([\d.,]+)\s+(chaves? do registro saíram|chave do registro saiu)\s*\((.+)\)$/i.exec(txt);
    if (m) {
      var backup = traduzirExato(m[3]) || m[3];
      return N(m[1] + ' registry ' + (m[1] === '1' ? 'key was' : 'keys were') + ' removed (' + backup + ')', m[1] + ' ' + (m[1] === '1' ? 'clave del registro salió' : 'claves del registro salieron') + ' (' + backup + ')');
    }
    m = /^([\d.,]+)\s+(chaves? do registro saíram|chave do registro saiu)(.*)$/i.exec(txt);
    if (m) return N(m[1] + ' registry ' + (m[1] === '1' ? 'key was' : 'keys were') + ' removed' + m[3], m[1] + ' ' + (m[1] === '1' ? 'clave del registro salió' : 'claves del registro salieron') + m[3]);
    m = /^Última limpeza(?: \(automática\))?:\s*(.+)$/i.exec(txt);
    if (m) return N('Last cleanup: ' + m[1], 'Última limpieza: ' + m[1]);
    m = /^Não foi possível ler a inicialização\.$/i.exec(txt);
    if (m) return N('Could not read startup.', 'No se pudo leer el inicio.');
    m = /^Tem novidade na versão (.+)$/i.exec(txt);
    if (m) return N('There is something new in version ' + m[1], 'Hay novedades en la versión ' + m[1]);
    m = /^VL Optimizer · Informações do PC · (.+)$/i.exec(txt);
    if (m) return N('VL Optimizer · PC information · ' + m[1], 'VL Optimizer · Información del PC · ' + m[1]);
    m = /^\. O botão "(.+)" leva ao próximo que falta\. Cada ajuste diz o que faz e o que você perde, e tem interruptor para desligar\.$/i.exec(txt);
    if (m) return N('. The "' + m[1] + '" button goes to the next missing one. Each tweak says what it does and what you lose, and it has a switch to turn it off.', '. El botón "' + m[1] + '" lleva al siguiente que falta. Cada ajuste dice qué hace y qué pierdes, y tiene un interruptor para desactivarlo.');
    m = /^Não foi possível analisar o sistema agora\.$/i.exec(txt);
    if (m) return N('Could not analyze the system now.', 'No se pudo analizar el sistema ahora.');

    // Teste do mouse.
    m = /^Deu ([\d.,]+) Hz, perto da taxa da tela:.*$/i.exec(txt);
    if (m) return N(m[1] + ' Hz, close to the screen rate: movements arrived once per frame, not on every mouse report.', m[1] + ' Hz, cerca de la tasa de la pantalla: los movimientos llegaron una vez por fotograma, no en cada informe del ratón.');
    m = /^Teste de novo com o app em primeiro plano, sem outra janela por cima\.$/i.exec(txt);
    if (m) return N('Test again with the app in the foreground, with no other window on top.', 'Prueba de nuevo con la app en primer plano, sin otra ventana encima.');
    m = /^O mouse está reportando ([\d.,]+) Hz\. Se ele suporta 1000 Hz ou mais, suba no software do fabricante \(G Hub, Synapse, etc\.\) e teste de novo\.$/i.exec(txt);
    if (m) return N('The mouse is reporting ' + m[1] + ' Hz. If it supports 1000 Hz or more, raise it in the manufacturer software (G Hub, Synapse, etc.) and test again.', 'El ratón está informando ' + m[1] + ' Hz. Si soporta 1000 Hz o más, súbelo en el software del fabricante (G Hub, Synapse, etc.) y prueba de nuevo.');
    m = /^Taxa instável costuma ser receptor sem fio longe do mouse, hub USB ou porta frontal\. Teste numa porta traseira da placa-mãe\.$/i.exec(txt);
    if (m) return N('An unstable rate is usually a wireless receiver far from the mouse, a USB hub or a front port. Test on a rear motherboard port.', 'Una tasa inestable suele ser un receptor inalámbrico lejos del ratón, un hub USB o un puerto frontal. Prueba en un puerto trasero de la placa base.');

    // Medições longas do dashboard.
    m = /^Medir o gargalo neste jogo\? Depois de confirmar, volte para ele e jogue normalmente\. Contam (\d+) segundos com o jogo na tela\.$/i.exec(txt);
    if (m) return N('Measure the bottleneck in this game? After confirming, go back to it and play normally. ' + m[1] + ' seconds count with the game on screen.', '¿Medir el cuello de botella en este juego? Después de confirmar, vuelve a él y juega normalmente. Cuentan ' + m[1] + ' segundos con el juego en pantalla.');
    m = /^Seu PC tem ([\d.,]+) GB, o que basta para jogar: quem encheu a memória foram os programas abertos\. Feche o navegador e o que não estiver usando antes de jogar\.$/i.exec(txt);
    if (m) return N('Your PC has ' + m[1] + ' GB, which is enough to play: open programs filled the memory. Close the browser and anything you are not using before playing.', 'Tu PC tiene ' + m[1] + ' GB, lo que basta para jugar: los programas abiertos llenaron la memoria. Cierra el navegador y lo que no uses antes de jugar.');
    m = /^Calcula o jogo: física, NPCs e scripts\. O jogo depende de um núcleo principal, então vale o mais ocupado \(todos juntos: ([\d.,]+)%\)\.$/i.exec(txt);
    if (m) return N('The game computes: physics, NPCs and scripts. The game depends on one main core, so the busiest one counts (all together: ' + m[1] + '%).', 'El juego calcula: física, NPCs y scripts. El juego depende de un núcleo principal, así que vale el más ocupado (todos juntos: ' + m[1] + '%).');
    m = /^Guarda o jogo e os programas abertos\. Este é o pico de uso dos seus ([\d.,]+) GB\.$/i.exec(txt);
    if (m) return N('Holds the game and open programs. This is peak usage of your ' + m[1] + ' GB.', 'Guarda el juego y los programas abiertos. Este es el pico de uso de tus ' + m[1] + ' GB.');
    m = /^([\d.,]+)\s+(app abriu|apps abriram) no meio e (ficou|ficaram) de fora\.$/i.exec(txt);
    if (m) return N(m[1] + ' ' + (m[1] === '1' ? 'app opened' : 'apps opened') + ' in the middle and ' + (m[1] === '1' ? 'was' : 'were') + ' left out.', m[1] + ' ' + (m[1] === '1' ? 'app se abrió' : 'apps se abrieron') + ' en medio y ' + (m[1] === '1' ? 'quedó' : 'quedaron') + ' fuera.');
    m = /^Guarda o jogo e os programas abertos\. Este é o pico de uso(.*)$/i.exec(txt);
    if (m) return N('Holds the game and open programs. This is peak usage' + m[1], 'Guarda el juego y los programas abiertos. Este es el pico de uso' + m[1]);

    // Página FPS: labels fixos, comparação antes/depois e valores dinâmicos.
    if (/^Ao vivo$/.test(txt)) return N('Live', 'En vivo');
    if (/^Medindo$/.test(txt)) return N('Measuring', 'Midiendo');
    if (/^Ganho ao vivo$/.test(txt)) return N('Live gain', 'Ganancia en vivo');
    if (/^Marcar base agora$/.test(txt)) return N('Mark baseline now', 'Marcar base ahora');
    if (/^O que mostrar$/.test(txt)) return N('What to show', 'Qué mostrar');
    if (/^Comparar antes e depois$/.test(txt)) return N('Compare before and after', 'Comparar antes y después');
    if (/^Limpar$/.test(txt)) return N('Clear', 'Borrar');
    if (/^Gravar$/.test(txt)) return N('Record', 'Grabar');
    if (/^Gravar de novo$/.test(txt)) return N('Record again', 'Grabar de nuevo');
    if (/^Antes$/.test(txt)) return N('Before', 'Antes');
    if (/^Depois$/.test(txt)) return N('After', 'Después');
    if (/^Nativo$/.test(txt)) return N('Native', 'Nativo');
    if (/^DLSS Qualidade$/.test(txt)) return N('DLSS Quality', 'DLSS Calidad');
    if (/^janela$/.test(txt)) return N('windowed', 'ventana');
    if (/^tela cheia sem bordas$/.test(txt)) return N('borderless fullscreen', 'pantalla completa sin bordes');
    if (/^ou$/.test(txt)) return N('or', 'o');
    if (/^Aparece com o jogo em$/.test(txt)) return N('Appears with the game in', 'Aparece con el juego en');
    m = /^\(borderless\)\. Em tela cheia exclusiva o Windows não deixa nenhum programa desenhar por cima: troque o modo de tela no jogo\.$/i.exec(txt);
    if (m) return N('(borderless). In exclusive fullscreen Windows does not let any program draw on top: change the screen mode in the game.', '(borderless). En pantalla completa exclusiva Windows no deja que ningún programa dibuje encima: cambia el modo de pantalla en el juego.');
    m = /^(\d+) segundos$/i.exec(txt);
    if (m) return N(m[1] + ' seconds', m[1] + ' segundos');
    m = /^Grave o "(.+?)" no mesmo lugar$/i.exec(txt);
    if (m) return N('Record the "' + detalhe(m[1]) + '" in the same place', 'Graba el "' + detalhe(m[1]) + '" en el mismo lugar');
    m = /^Ex\.: (.+)$/i.exec(txt);
    if (m) return N('e.g.: ' + detalhe(m[1]), 'ej.: ' + detalhe(m[1]));
    m = /^FPS médio praticamente igual entre (.+) e (.+): a diferença está dentro da variação normal\.$/i.exec(txt);
    if (m) return N('average FPS practically the same between ' + detalhe(m[1]) + ' and ' + detalhe(m[2]) + ': the difference is within normal variation.', 'FPS medio prácticamente igual entre ' + detalhe(m[1]) + ' y ' + detalhe(m[2]) + ': la diferencia está dentro de la variación normal.');
    m = /^FPS médio praticamente igual entre (.+) e (.+)$/i.exec(txt);
    if (m) return N('average FPS practically the same between ' + detalhe(m[1]) + ' and ' + detalhe(m[2]), 'FPS medio prácticamente igual entre ' + detalhe(m[1]) + ' y ' + detalhe(m[2]));
    m = /^"(.+?)" rodou$/i.exec(txt);
    if (m) return N('"' + detalhe(m[1]) + '" ran', '"' + detalhe(m[1]) + '" corrió');
    m = /^\s*que "(.+?)", e os engasgos diminuíram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(' than "' + detalhe(m[1]) + '", and stutters decreased (' + detalheLow(m[2]) + ').', ' que "' + detalhe(m[1]) + '", y los tirones disminuyeron (' + detalheLow(m[2]) + ').');
    m = /^\s*que "(.+?)", mas os engasgos diminuíram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(' than "' + detalhe(m[1]) + '", but stutters decreased (' + detalheLow(m[2]) + ').', ' que "' + detalhe(m[1]) + '", pero los tirones disminuyeron (' + detalheLow(m[2]) + ').');
    m = /^\s*que "(.+?)", e os engasgos aumentaram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(' than "' + detalhe(m[1]) + '", and stutters increased (' + detalheLow(m[2]) + ').', ' que "' + detalhe(m[1]) + '", y los tirones aumentaron (' + detalheLow(m[2]) + ').');
    m = /^\s*que "(.+?)", mas os engasgos aumentaram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(' than "' + detalhe(m[1]) + '", but stutters increased (' + detalheLow(m[2]) + ').', ' que "' + detalhe(m[1]) + '", pero los tirones aumentaron (' + detalheLow(m[2]) + ').');
    m = /^\s*que "(.+?)"\.$/i.exec(txt);
    if (m) return N(' than "' + detalhe(m[1]) + '".', ' que "' + detalhe(m[1]) + '".');
    m = /^([\d.,]+)% mais rápido$/i.exec(txt);
    if (m) return N(m[1] + '% faster', m[1] + '% más rápido');
    m = /^([\d.,]+)% mais devagar$/i.exec(txt);
    if (m) return N(m[1] + '% slower', m[1] + '% más lento');
    m = /^, e os engasgos diminuíram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(', and stutters decreased (' + m[1] + ').', ', y los tirones disminuyeron (' + m[1] + ').');
    m = /^, mas os engasgos diminuíram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(', but stutters decreased (' + m[1] + ').', ', pero los tirones disminuyeron (' + m[1] + ').');
    m = /^, e os engasgos aumentaram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(', and stutters increased (' + m[1] + ').', ', y los tirones aumentaron (' + m[1] + ').');
    m = /^, mas os engasgos aumentaram \(([^)]*)\)\.$/i.exec(txt);
    if (m) return N(', but stutters increased (' + m[1] + ').', ', pero los tirones aumentaron (' + m[1] + ').');
    m = /^ que "(.+?)"$/i.exec(txt);
    if (m) return N(' than "' + m[1] + '"', ' que "' + m[1] + '"');
    m = /^As gravações são de jogos diferentes \((.+)\): a comparação não vale\.$/i.exec(txt);
    if (m) return N('The recordings are from different games (' + m[1] + '): the comparison is not valid.', 'Las grabaciones son de juegos diferentes (' + m[1] + '): la comparación no vale.');
    m = /^Automático(?: \((.+)\))?$/i.exec(txt);
    if (m) return N('Automatic' + (m[1] ? ' (' + m[1] + ')' : ''), 'Automático' + (m[1] ? ' (' + m[1] + ')' : ''));
    m = /^Dentro do jogo, aperte <b>(.+?)<\/b>\.$/i.exec(txt);
    if (m) return N('In the game, press <b>' + m[1] + '</b>.', 'En el juego, pulsa <b>' + m[1] + '</b>.');

    // Resumo de hardware e resultado do gargalo.
    if (/^Processador:$/i.test(txt)) return N('Processor:', 'Procesador:');
    if (/^Placa de vídeo:$/i.test(txt)) return N('Video card:', 'Tarjeta gráfica:');
    if (/^\(integrada\)$/.test(txt)) return N('(integrated)', '(integrada)');
    m = /^(.+) \(integrada\)$/i.exec(txt);
    if (m) return N(m[1] + ' (integrated)', m[1] + ' (integrada)');
    if (/^não detectado$/.test(txt)) return N('not detected', 'no detectado');
    m = /^Resultado · (.+?) · ([\d.,]+) s de jogo(?: \(medição parcial\))?$/i.exec(txt);
    if (m) return N('Result · ' + m[1] + ' · ' + m[2] + ' s of game (partial measurement)', 'Resultado · ' + m[1] + ' · ' + m[2] + ' s de juego (medición parcial)');
    if (/^\(o jogo fechou antes do fim\)$/.test(txt)) return N('(the game closed before the end)', '(el juego se cerró antes del final)');
    if (/^Desenha a imagem do jogo\. É a peça que você alivia baixando resolução e gráficos\.$/.test(txt)) return N('Draws the game image. It is the part you relieve by lowering resolution and graphics.', 'Dibuja la imagen del juego. Es la pieza que alivias bajando resolución y gráficos.');
    m = /^Placa de vídeo e processador ficaram com folga\.(.*)$/i.exec(txt);
    if (m) return N('Video card and processor have headroom.' + detalhe(m[1]), 'Tarjeta gráfica y procesador tienen margen.' + detalhe(m[1]));
    m = /^O jogo foi limitado pela (.+)\.$/i.exec(txt);
    if (m) return N('The game was limited by the ' + detalhe(m[1]) + '.', 'El juego fue limitado por la ' + detalhe(m[1]) + '.');

    // Mensagens cruas do motor.
    m = /^nenhuma conta do Steam foi encontrada neste PC\. Entre no Steam uma vez e tente de novo\.$/i.exec(txt);
    if (m) return N('no Steam account was found on this PC. Sign in to Steam once and try again.', 'no se encontró ninguna cuenta de Steam en este PC. Inicia sesión en Steam una vez e inténtalo de nuevo.');
    if (/^o Windows nao deixou voltar o DNS ao automatico\.$/i.test(txt)) return N('Windows would not restore DNS to automatic.', 'Windows no dejó volver el DNS a automático.');
    m = /^o Windows nao deixou voltar o DNS ao automatico\. Precisa de administrador\.$/i.exec(txt);
    if (m) return N('Windows would not restore DNS to automatic. Needs administrator.', 'Windows no dejó volver el DNS a automático. Necesita administrador.');
    m = /^o DISM terminou com o código ([\d.,]+)\.$/i.exec(txt);
    if (m) return N('DISM finished with code ' + m[1] + '.', 'DISM terminó con el código ' + m[1] + '.');
    m = /^O Windows não voltou ao estado anterior\. Se o ajuste continuar ligado, use "Reverter Tudo" e fale no suporte\.$/i.exec(txt);
    if (m) return N('Windows did not return to the previous state. If the tweak is still on, use "Revert All" and contact support.', 'Windows no volvió al estado anterior. Si el ajuste sigue activo, usa "Revertir todo" y contacta con soporte.');
    m = /^O Windows não aplicou a mudança\. Confira se o VL está aberto como administrador\.$/i.exec(txt);
    if (m) return N('Windows did not apply the change. Check that VL is open as administrator.', 'Windows no aplicó el cambio. Comprueba que VL está abierto como administrador.');
    m = /^Nenhum app foi removido\. O Windows nao deixou remover estes apps nesta sessao: isso precisa de administrador\.$/i.exec(txt);
    if (m) return N('No app was removed. Windows did not allow removing these apps in this session: this needs administrator.', 'No se eliminó ninguna app. Windows no dejó eliminar estas apps en esta sesión: esto necesita administrador.');
    m = /^VL_ERRO:\s*(.+)$/i.exec(txt);
    if (m) return N('VL_ERRO: ' + detalhe(m[1]), 'VL_ERRO: ' + detalhe(m[1]));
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
      // Nomes padrão de gravação ("Antes"/"Depois") chegam como value, não como nó.
      var vals = host.querySelectorAll('input');
      for (var j = 0; j < vals.length; j++) {
        if (vals[j] === document.activeElement || vals[j].dataset.dirty) continue;
        var v = vals[j].value;
        if (v !== 'Antes' && v !== 'Depois') continue;
        var tv = traduzirExato(v);
        if (tv && tv !== v) vals[j].value = tv;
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
