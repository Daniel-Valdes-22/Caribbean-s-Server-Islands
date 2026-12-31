export type Lang = 'en' | 'es';
export type LightingMood = 'sunset' | 'dusk' | 'lagoon';

export const SERVER_INFO = {
  address: '147.185.221.222:15401',
  password: 'JoinPass',
  map: 'TheIsland',
  platform: 'Steam PC',
  game: 'ARK: Survival Evolved',
  repoUrl: 'https://github.com/Daniel-Valdes-22/Caribbeans-Many-Islands',
  liveUrl: 'https://daniel-valdes-22.github.io/Caribbeans-Many-Islands/',
} as const;

export interface StepItem {
  id: string;
  parts: Array<{ text: string; strong?: boolean; code?: boolean }>;
}

export interface TroubleItem {
  id: string;
  question: string;
  bullets: Array<Array<{ text: string; strong?: boolean; code?: boolean }>>;
}

export interface LocaleContent {
  nav: {
    brand: string;
    primaryLabel: string;
    languageLabel: string;
    server: string;
    guide: string;
    trouble: string;
    joinBtn: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    loadingScene: string;
    fallbackAlt: string;
    dragHint: string;
    touchExplore: string;
    touchDone: string;
    moods: Record<LightingMood, string>;
    statMap: string;
    statPlatform: string;
    statAccess: string;
    statAccessVal: string;
    scrollCue: string;
  };
  dock: {
    sectionKicker: string;
    sectionTitle: string;
    sectionSub: string;
    addressLabel: string;
    addressNote: string;
    launchSteam: string;
    passwordLabel: string;
    passwordNote: string;
    mapLabel: string;
    mapNote: string;
    copy: string;
    copied: string;
    reveal: string;
    hide: string;
  };
  guide: {
    kicker: string;
    title: string;
    subtitle: string;
    progressLabel: string;
    resetBtn: string;
    doneBadge: string;
    tabSteam: string;
    tabArk: string;
    steamTitle: string;
    steamSubtitle: string;
    steamSteps: StepItem[];
    steamMockup: {
      windowTitle: string;
      menuItems: string[];
      menuHighlight: string;
      dialogTitle: string;
      dialogHint: string;
      cancel: string;
      ok: string;
      resetLabel: string;
      addedToast: string;
      serverRowSub: string;
    };
    arkTitle: string;
    arkSubtitle: string;
    arkSteps: StepItem[];
    arkMockup: {
      windowTitle: string;
      serverName: string;
      serverMeta: string;
      join: string;
      filterLabel: string;
      filterValue: string;
      passwordPrompt: string;
      passwordPlaceholder: string;
      enterWorld: string;
      resetLabel: string;
      passwordOk: string;
      passwordErr: string;
    };
    proTipLabel: string;
    proTip: Array<{ text: string; strong?: boolean; em?: boolean }>;
  };
  trouble: {
    kicker: string;
    title: string;
    subtitle: string;
    items: TroubleItem[];
  };
  showcase: {
    kicker: string;
    title: string;
    subtitle: string;
    badge: string;
    imageAlt: string;
    card1Title: string;
    card1Desc: string;
    card2Title: string;
    card2Desc: string;
    card3Title: string;
    card3Desc: string;
  };
  footer: {
    tagline: string;
    note: string;
    backToTop: string;
    github: string;
  };
}

export const CONTENT: Record<Lang, LocaleContent> = {
  en: {
    nav: {
      brand: "Caribbean's Islands",
      primaryLabel: 'Primary',
      languageLabel: 'Language',
      server: 'Server',
      guide: 'Join Guide',
      trouble: 'Troubleshooting',
      joinBtn: 'Jump In',
    },
    hero: {
      badge: 'ARK: Survival Evolved • Steam PC',
      titleLine1: "Caribbean's",
      titleLine2: 'Server Islands',
      subtitle:
        'Explore the shoreline, awaken under the Obelisk, and follow two effortless steps to add our private island in Steam and jump right in.',
      primaryCta: 'Start Joining',
      secondaryCta: 'Copy Server IP',
      loadingScene: 'Loading 3D island…',
      fallbackAlt: "Caribbean's Server Islands — ARK: Survival Evolved island artwork",
      dragHint: 'Interactive 3D • Drag to orbit',
      touchExplore: 'Explore 3D',
      touchDone: 'Done',
      moods: {
        sunset: 'Vice Sunset',
        dusk: 'Neon Dusk',
        lagoon: 'Lagoon Day',
      },
      statMap: 'Map',
      statPlatform: 'Platform',
      statAccess: 'Access',
      statAccessVal: 'Password Protected',
      scrollCue: 'Scroll to explore',
    },
    dock: {
      sectionKicker: 'Quick Connect Info',
      sectionTitle: 'Everything you need, one tap away.',
      sectionSub: 'Copy the exact address and password before opening Steam.',
      addressLabel: 'Server Address (IP : Port)',
      addressNote: 'Use this in Steam Favorites (includes port 15401).',
      launchSteam: 'Open in Steam',
      passwordLabel: 'Server Password',
      passwordNote: 'Case-sensitive.',
      mapLabel: 'Active Map',
      mapNote: 'Private dedicated ARK server on Steam PC — latest version.',
      copy: 'Copy',
      copied: 'Copied',
      reveal: 'Reveal',
      hide: 'Hide',
    },
    guide: {
      kicker: 'Interactive Join Guide',
      title: 'On the beach in under two minutes.',
      subtitle: 'Tap any step to check it off as you go — your progress saves automatically on this device.',
      progressLabel: 'Completed',
      resetBtn: 'Reset',
      doneBadge: 'All set — see you on TheIsland!',
      tabSteam: '1. Add to Steam',
      tabArk: '2. Join in ARK',
      steamTitle: 'Add the Server to Steam Favorites',
      steamSubtitle: 'Do this once in the Steam desktop app so ARK always finds the island.',
      steamSteps: [
        {
          id: 's1',
          parts: [
            { text: 'Open the ' },
            { text: 'Steam', strong: true },
            { text: ' desktop app on your PC.' },
          ],
        },
        {
          id: 's2',
          parts: [
            { text: 'In the top-left menu bar, click ' },
            { text: 'View', strong: true },
            { text: ' → ' },
            { text: 'Game Servers', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 's3',
          parts: [
            { text: 'Select the ' },
            { text: 'Favorites', strong: true },
            { text: ' tab, then click the ' },
            { text: '+', strong: true },
            { text: ' button at the bottom.' },
          ],
        },
        {
          id: 's4',
          parts: [
            { text: 'Paste ' },
            { text: SERVER_INFO.address, code: true },
            { text: ' and click ' },
            { text: 'OK', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 's5',
          parts: [
            { text: 'Confirm the server appears in the list showing the map ' },
            { text: SERVER_INFO.map, code: true },
            { text: '.' },
          ],
        },
      ],
      steamMockup: {
        windowTitle: 'Steam — Game Servers → Favorites',
        menuItems: ['Steam', 'Friends', 'Games'],
        menuHighlight: 'View → Game Servers',
        dialogTitle: 'Add Server by IP Address (+)',
        dialogHint: 'Try clicking OK to preview what appears in Favorites.',
        cancel: 'Cancel',
        ok: 'OK',
        resetLabel: 'Reset Steam preview',
        addedToast: 'Added to Favorites — ready for Step 2',
        serverRowSub: 'Map: TheIsland • Ready',
      },
      arkTitle: 'Join from Inside ARK',
      arkSubtitle: 'Always connect from inside the game menu for a smooth password handoff.',
      arkSteps: [
        {
          id: 'a1',
          parts: [
            { text: 'Update ' },
            { text: 'ARK: Survival Evolved', strong: true },
            { text: ' to the ' },
            { text: 'latest version', strong: true },
            { text: ' in Steam, then launch the game and click ' },
            { text: 'Join ARK', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 'a2',
          parts: [
            { text: 'In the bottom-left corner, change ' },
            { text: 'Session Filter', strong: true },
            { text: ' to ' },
            { text: 'Favorites', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 'a3',
          parts: [
            { text: 'Click the server in the list, hit ' },
            { text: 'Join', strong: true },
            { text: ', and enter password ' },
            { text: SERVER_INFO.password, code: true },
            { text: '.' },
          ],
        },
      ],
      arkMockup: {
        windowTitle: 'ARK: Survival Evolved — Session Browser',
        serverName: 'ARK Dedicated Server',
        serverMeta: `Map: ${SERVER_INFO.map} • ${SERVER_INFO.address}`,
        join: 'JOIN',
        filterLabel: 'Session Filter:',
        filterValue: 'Favorites',
        passwordPrompt: 'Enter server password (case-sensitive):',
        passwordPlaceholder: 'Type JoinPass...',
        enterWorld: 'Enter Island',
        resetLabel: 'Reset ARK preview',
        passwordOk: 'Exact match — you are ready to spawn in!',
        passwordErr: 'Check capitalization: JoinPass is case-sensitive.',
      },
      proTipLabel: 'Pro Tip',
      proTip: [
        { text: 'Always join from inside ARK’s ' },
        { text: 'Favorites', em: true },
        {
          text: ' menu instead of clicking "Connect" in Steam — Steam’s direct connect button often fails on password-protected ARK servers.',
        },
      ],
    },
    trouble: {
      kicker: 'Troubleshooting',
      title: 'Quick fixes if something stalls.',
      subtitle: 'The three most common connection hiccups and how to clear them in seconds.',
      items: [
        {
          id: 'not-responding',
          question: 'Steam says "Server Not Responding"',
          bullets: [
            [
              { text: 'Make sure you pasted the full address with the port: ' },
              { text: SERVER_INFO.address, code: true },
              { text: ' (no extra spaces).' },
            ],
            [
              { text: 'Click ' },
              { text: 'Refresh', strong: true },
              { text: " in Steam's Favorites tab." },
            ],
            [
              {
                text: 'If the server just restarted, wait 3–5 minutes for the map to finish loading and try again.',
              },
            ],
          ],
        },
        {
          id: 'timeout-password',
          question: '"Connection Timed Out" or Invalid Password',
          bullets: [
            [
              { text: 'Join from inside ARK (' },
              { text: 'Join ARK → Session Filter: Favorites', strong: true },
              { text: ") rather than Steam's Connect button." },
            ],
            [
              { text: 'Double-check the password ' },
              { text: SERVER_INFO.password, code: true },
              { text: ' — it is ' },
              { text: 'case-sensitive', strong: true },
              { text: '.' },
            ],
          ],
        },
        {
          id: 'version-mismatch',
          question: '"Version Mismatch" error when joining',
          bullets: [
            [
              { text: 'Update ' },
              { text: 'ARK: Survival Evolved', strong: true },
              { text: ' to the ' },
              { text: 'latest version', strong: true },
              { text: ' in Steam and make sure all pending updates have finished downloading.' },
            ],
            [
              {
                text: 'In Steam, verify you are on the default latest release: right-click ARK → ',
              },
              { text: 'Properties → Betas → None', strong: true },
              { text: '.' },
            ],
            [
              {
                text: 'If you are fully up to date and still get this error, message the server host so the server can be updated to match.',
              },
            ],
          ],
        },
      ],
    },
    showcase: {
      kicker: 'The Archipelago',
      title: 'Built for friends. Ready for adventure.',
      subtitle: 'A serene private world on TheIsland — drop in, tame, build along the lagoon, and make it yours.',
      badge: 'Official Island Key Art',
      imageAlt: "Caribbean's Server Islands — ARK: Survival Evolved key art",
      card1Title: 'Instant Favorites Setup',
      card1Desc: 'Add the IP and port once in Steam, and the server stays pinned right inside ARK.',
      card2Title: 'Private & Password-Gated',
      card2Desc: 'Protected with JoinPass so only invited survivors step onto the sand.',
      card3Title: 'Desktop & Mobile Ready',
      card3Desc: 'Pull this guide up on your phone while Steam launches on your PC.',
    },
    footer: {
      tagline: "Caribbean's Server Islands • ARK: Survival Evolved",
      note: 'Tap any step to check it off • Ready for desktop & mobile',
      backToTop: 'Back to Island',
      github: 'GitHub Repo',
    },
  },
  es: {
    nav: {
      brand: "Caribbean's Islands",
      primaryLabel: 'Navegación principal',
      languageLabel: 'Idioma',
      server: 'Servidor',
      guide: 'Guía',
      trouble: 'Problemas',
      joinBtn: 'Entrar',
    },
    hero: {
      badge: 'ARK: Survival Evolved • Steam PC',
      titleLine1: "Caribbean's",
      titleLine2: 'Server Islands',
      subtitle:
        'Explora la costa, despierta bajo el Obelisco y sigue dos pasos súper fáciles para agregar nuestra isla privada en Steam y entrar a jugar.',
      primaryCta: 'Cómo Unirse',
      secondaryCta: 'Copiar IP',
      loadingScene: 'Cargando isla 3D…',
      fallbackAlt: "Caribbean's Server Islands — arte de la isla de ARK: Survival Evolved",
      dragHint: '3D Interactivo • Arrastra para girar',
      touchExplore: 'Explorar 3D',
      touchDone: 'Listo',
      moods: {
        sunset: 'Atardecer Vice',
        dusk: 'Anochecer Neón',
        lagoon: 'Día Laguna',
      },
      statMap: 'Mapa',
      statPlatform: 'Plataforma',
      statAccess: 'Acceso',
      statAccessVal: 'Con contraseña',
      scrollCue: 'Desliza para explorar',
    },
    dock: {
      sectionKicker: 'Datos Rápidos',
      sectionTitle: 'Todo lo que necesitas, a un toque.',
      sectionSub: 'Copia la dirección exacta y la contraseña antes de abrir Steam.',
      addressLabel: 'Dirección del Servidor (IP : Puerto)',
      addressNote: 'Úsala en Favoritos de Steam (incluye el puerto 15401).',
      launchSteam: 'Abrir en Steam',
      passwordLabel: 'Contraseña del Servidor',
      passwordNote: 'Distingue mayúsculas/minúsculas.',
      mapLabel: 'Mapa Activo',
      mapNote: 'Servidor privado dedicado de ARK en Steam PC — última versión.',
      copy: 'Copiar',
      copied: 'Copiado',
      reveal: 'Ver',
      hide: 'Ocultar',
    },
    guide: {
      kicker: 'Guía Interactiva',
      title: 'En la playa en menos de dos minutos.',
      subtitle: 'Toca cualquier paso para marcarlo — tu progreso se guarda automáticamente en este dispositivo.',
      progressLabel: 'Completados',
      resetBtn: 'Reiniciar',
      doneBadge: '¡Todo listo — nos vemos en TheIsland!',
      tabSteam: '1. Agregar a Steam',
      tabArk: '2. Entrar en ARK',
      steamTitle: 'Agrega el Servidor a Favoritos en Steam',
      steamSubtitle: 'Hazlo una sola vez en Steam de escritorio para que ARK siempre encuentre la isla.',
      steamSteps: [
        {
          id: 's1',
          parts: [
            { text: 'Abre la aplicación de escritorio de ' },
            { text: 'Steam', strong: true },
            { text: ' en tu PC.' },
          ],
        },
        {
          id: 's2',
          parts: [
            { text: 'En el menú superior izquierdo, haz clic en ' },
            { text: 'Ver', strong: true },
            { text: ' → ' },
            { text: 'Servidores de juegos', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 's3',
          parts: [
            { text: 'Selecciona la pestaña ' },
            { text: 'Favoritos', strong: true },
            { text: ' y haz clic en el botón ' },
            { text: '+', strong: true },
            { text: ' abajo.' },
          ],
        },
        {
          id: 's4',
          parts: [
            { text: 'Pega ' },
            { text: SERVER_INFO.address, code: true },
            { text: ' y haz clic en ' },
            { text: 'Aceptar', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 's5',
          parts: [
            { text: 'Confirma que el servidor aparece en la lista con el mapa ' },
            { text: SERVER_INFO.map, code: true },
            { text: '.' },
          ],
        },
      ],
      steamMockup: {
        windowTitle: 'Steam — Servidores de juegos → Favoritos',
        menuItems: ['Steam', 'Amigos', 'Juegos'],
        menuHighlight: 'Ver → Servidores de juegos',
        dialogTitle: 'Agregar Servidor por Dirección IP (+)',
        dialogHint: 'Haz clic en Aceptar para ver cómo aparece en Favoritos.',
        cancel: 'Cancelar',
        ok: 'Aceptar',
        resetLabel: 'Reiniciar vista previa de Steam',
        addedToast: 'Agregado a Favoritos — listo para el Paso 2',
        serverRowSub: 'Mapa: TheIsland • Listo',
      },
      arkTitle: 'Únete desde Dentro de ARK',
      arkSubtitle: 'Entra siempre desde el menú del juego para que la contraseña funcione sin fallos.',
      arkSteps: [
        {
          id: 'a1',
          parts: [
            { text: 'Actualiza ' },
            { text: 'ARK: Survival Evolved', strong: true },
            { text: ' a la ' },
            { text: 'última versión', strong: true },
            { text: ' en Steam, luego abre el juego y haz clic en ' },
            { text: 'Unirse a ARK', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 'a2',
          parts: [
            { text: 'En la esquina inferior izquierda, cambia ' },
            { text: 'Filtro de sesión', strong: true },
            { text: ' a ' },
            { text: 'Favoritos', strong: true },
            { text: '.' },
          ],
        },
        {
          id: 'a3',
          parts: [
            { text: 'Selecciona el servidor, haz clic en ' },
            { text: 'Unirse', strong: true },
            { text: ' e ingresa la contraseña ' },
            { text: SERVER_INFO.password, code: true },
            { text: '.' },
          ],
        },
      ],
      arkMockup: {
        windowTitle: 'ARK: Survival Evolved — Buscador de Sesiones',
        serverName: 'ARK Dedicated Server',
        serverMeta: `Mapa: ${SERVER_INFO.map} • ${SERVER_INFO.address}`,
        join: 'UNIRSE',
        filterLabel: 'Filtro de sesión:',
        filterValue: 'Favoritos',
        passwordPrompt: 'Ingresa la contraseña (mayúsculas/minúsculas):',
        passwordPlaceholder: 'Escribe JoinPass...',
        enterWorld: 'Entrar a la Isla',
        resetLabel: 'Reiniciar vista previa de ARK',
        passwordOk: '¡Coincide exacto — listo para entrar!',
        passwordErr: 'Revisa las mayúsculas: JoinPass distingue letras.',
      },
      proTipLabel: 'Consejo',
      proTip: [
        { text: 'Únete siempre desde el menú de ' },
        { text: 'Favoritos', em: true },
        {
          text: ' dentro de ARK en lugar de usar el botón "Conectar" de Steam, ya que Steam suele fallar con servidores protegidos por contraseña.',
        },
      ],
    },
    trouble: {
      kicker: 'Solución de Problemas',
      title: 'Arreglos rápidos si algo falla.',
      subtitle: 'Los tres errores de conexión más comunes y cómo resolverlos en segundos.',
      items: [
        {
          id: 'not-responding',
          question: 'Steam dice "El servidor no responde"',
          bullets: [
            [
              { text: 'Asegúrate de pegar la dirección completa con el puerto: ' },
              { text: SERVER_INFO.address, code: true },
              { text: ' (sin espacios extra).' },
            ],
            [
              { text: 'Haz clic en ' },
              { text: 'Actualizar', strong: true },
              { text: ' en la pestaña de Favoritos de Steam.' },
            ],
            [
              {
                text: 'Si el servidor se acaba de reiniciar, espera de 3 a 5 minutos a que cargue el mapa e intenta de nuevo.',
              },
            ],
          ],
        },
        {
          id: 'timeout-password',
          question: '"Tiempo de conexión agotado" o contraseña incorrecta',
          bullets: [
            [
              { text: 'Entra desde dentro de ARK (' },
              { text: 'Unirse a ARK → Filtro de sesión: Favoritos', strong: true },
              { text: ') en vez del botón Conectar de Steam.' },
            ],
            [
              { text: 'Verifica la contraseña ' },
              { text: SERVER_INFO.password, code: true },
              { text: ' — distingue ' },
              { text: 'mayúsculas y minúsculas', strong: true },
              { text: '.' },
            ],
          ],
        },
        {
          id: 'version-mismatch',
          question: 'Error de "Versión incompatible" (Version Mismatch)',
          bullets: [
            [
              { text: 'Actualiza ' },
              { text: 'ARK: Survival Evolved', strong: true },
              { text: ' a la ' },
              { text: 'última versión', strong: true },
              { text: ' en Steam y asegúrate de que se hayan descargado todas las actualizaciones pendientes.' },
            ],
            [
              { text: 'En Steam, confirma que estás en la versión pública más reciente: clic derecho en ARK → ' },
              { text: 'Propiedades → Betas → Ninguna', strong: true },
              { text: '.' },
            ],
            [
              {
                text: 'Si ya tienes el juego actualizado y sigue saliendo el error, avisa al administrador para actualizar el servidor.',
              },
            ],
          ],
        },
      ],
    },
    showcase: {
      kicker: 'El Archipiélago',
      title: 'Hecho para amigos. Listo para la aventura.',
      subtitle: 'Un mundo privado en TheIsland — entra, domestica, construye frente a la laguna y hazla tuya.',
      badge: 'Arte Oficial de la Isla',
      imageAlt: "Caribbean's Server Islands — arte oficial de ARK: Survival Evolved",
      card1Title: 'Favoritos al Instante',
      card1Desc: 'Agrega la IP y el puerto una vez en Steam y el servidor quedará guardado dentro de ARK.',
      card2Title: 'Privado y con Contraseña',
      card2Desc: 'Protegido con JoinPass para que solo los sobrevivientes invitados entren a la isla.',
      card3Title: 'Listo para PC y Móvil',
      card3Desc: 'Abre esta guía en tu teléfono mientras Steam carga en tu PC.',
    },
    footer: {
      tagline: "Caribbean's Server Islands • ARK: Survival Evolved",
      note: 'Toca cualquier paso para marcarlo • Listo para PC y móvil',
      backToTop: 'Volver a la Isla',
      github: 'Repo en GitHub',
    },
  },
};
