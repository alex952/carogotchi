/**
 * Every visible text and accessible name that the browser tests rely on, with the section of
 * EXPERIENCE.md it comes from. Resolve a wording mismatch here, by checking the specification.
 * Entries marked ASSUMED are not fixed by any document.
 */
export const LABELS = {
  /** Information Architecture, surface «Código de Familia»; UJ-1 step 1. Name of the field. */
  familyCodeField: 'Código de Familia',
  /** Information Architecture, «Un campo y "Entrar"». */
  enter: 'Entrar',
  /** State Patterns, «Código no válido». */
  invalidCode: 'Ese código no vale. Pide otro.',
  /** Component Patterns, «Teclado de PIN». The digit keys are named by their digit (ASSUMED). */
  erase: 'Borrar',
  /** Accessibility Floor, «El PIN anuncia "2 de 4", nunca los dígitos». */
  pinProgress: (digits: number) => `${digits} de 4`,
  /** State Patterns, «PIN temporal». */
  chooseNewPin: 'Elige un PIN nuevo',
  /**
   * Component Patterns only says «otra vez para confirmar», without a text for the screen.
   * Not in EXPERIENCE.md – implementation's wording, flagged for UX.
   */
  repeatPin: 'Otra vez',
  /** State Patterns and UJ-1 «Fallos»; E01-REQ-26. */
  pinsDiffer: 'No son iguales',
  /** State Patterns, «PIN erróneo». */
  wrongPin: 'Prueba otra vez',
  /**
   * State Patterns, «PIN erróneo»: from the third failure, what `attemptsLeft` of the answer says
   * (E01-REQ-154).
   */
  attemptsLeft: (left: 1 | 2) =>
    left === 2 ? 'Prueba otra vez. Te quedan 2 intentos' : 'Prueba otra vez. Te queda 1 intento',
  /** State Patterns, «Sesión caducada»: the line above the pad (E01-REQ-155). */
  expiredSession: 'Ha pasado mucho tiempo. Escribe tu PIN otra vez',
  /** Component Patterns, «Elegir un PIN nuevo»: the hint of the screen (E01-REQ-156). */
  weakPinHint: 'No vale 1234, 1111 ni un año',
  /**
   * State Patterns, «PIN demasiado fácil»: the PIN is refused at the first writing. The icon is «!»
   * and the pad stays at that step.
   */
  weakPin: 'Muy fácil. Elige otro.',
  /**
   * State Patterns, «Espera por fallos»: the sentence, with the time that is left. The wording of
   * the time («menos de un minuto», «14 minutos», «23 horas») is fixed by the ruling of story 1.4,
   * not by EXPERIENCE.md: minutes up to 60, hours only above. No other letter may follow, so that
   * «1 minuto» does not match «1 minutos».
   */
  waitFor: (time: string) => new RegExp(`Prueba en ${time}(?!\\p{L})`, 'u'),
  /** ASSUMED glyphs: State Patterns names the icons «✕» (wrong PIN) and «!» (weak PIN). */
  wrongPinIcon: '✕',
  weakPinIcon: '!',
  /**
   * Not in EXPERIENCE.md – implementation's wording, accepted by the ruling of story 1.4 and
   * flagged for UX. It follows `blocked` when `resetBy` is «family».
   */
  blockedFamilyHelp: 'Pide ayuda a quien lleva tu familia',
  /** State Patterns, «PIN bloqueado», whoever resets it. A help line follows it. */
  blocked: 'PIN bloqueado. Pide uno nuevo.',
  /** The same state: the help line that follows `blocked` when `resetBy` is «clan». */
  blockedAdmin: 'Pide ayuda a quien lleva el clan',
  /** State Patterns, «Demasiadas peticiones». */
  rateLimited: 'Vas muy deprisa. Espera un minuto.',
  /** Information Architecture, surface «PIN»: where an expired session returns to. */
  writePin: 'Escribe tu PIN',
  /** Information Architecture, surface «Casa». ASSUMED to be the heading of the placeholder. */
  home: 'Casa',
  /**
   * Information Architecture, surface «Yo». Since story 1.2 it is on «Yo» and no longer in the
   * header of the provisional Casa (rulings 1.2).
   */
  signOut: 'Salir',
  /** State Patterns, «Carga inicial». */
  loading: 'Un momento…',
  retry: 'Reintentar',
  /** Information Architecture, «"Atrás" (botón visible y gesto del navegador)». */
  back: 'Atrás',
  /** Information Architecture, surface «Elegir perfil o crear». */
  chooseProfile: 'Elegir perfil',
  /** State Patterns, «Sin conexión». The band also carries an icon (E01-REQ-159). */
  offline: 'No hay conexión',
  /** State Patterns, «Error al actuar». */
  actionFailed: 'No ha podido ser',

  // Story 1.2. «rulings 1.2» are the rulings of the build of story 1.2, taken where EXPERIENCE.md
  // gives no text; they are recorded in the planning documents by its documentation phase.

  /** Information Architecture, surface «Elegir perfil»; UJ-1 step 2. */
  newProfile: 'Soy nuevo',
  /** Assumptions, A-UX-7. ASSUMED to be a button of «Elegir perfil», as in the mockup. */
  otherFamily: 'Otra familia',
  /** Information Architecture, surface «Yo». ASSUMED as the name of the avatar button of Casa. */
  me: 'Yo',
  /** Information Architecture, surface «Yo». */
  changePin: 'Cambiar PIN',
  lessMotion: 'Menos movimiento',
  /** Component Patterns, «Administración»; E01-REQ-102. */
  writePinToGoOn: 'Escribe tu PIN para seguir',
  /** State Patterns, «Sin permiso»; E01-REQ-103. Its button goes to `home`. */
  noEntry: 'Aquí no se puede pasar',
  /** Component Patterns, «Códigos de Familia». */
  issueCode: 'Emitir código',
  issueAnotherCode: 'Emitir otro',
  annulCode: 'Anular',
  copyCode: 'Copiar',
  codeSeenOnce: 'Solo se ve ahora',
  codeActive: 'Código activo',
  /** rulings 1.2, «Soy nuevo»: the title of the screen. */
  newProfileTitle: 'Soy nuevo',
  /** rulings 1.2: the name field of «Soy nuevo» and of «Yo». */
  yourName: 'Tu nombre',
  /** rulings 1.2: the avatar chooser of «Soy nuevo». */
  chooseAvatar: 'Elige tu dibujo',
  /** rulings 1.2, «Corrections after slice A»: what a screen reader says. Provisional. */
  avatar: (number: number) => `Dibujo ${number}`,
  /** rulings 1.2. */
  goOn: 'Seguir',
  invalidName: 'Ese nombre no vale',
  nameTaken: 'Ese nombre ya está',
  familyFull: 'La familia está completa',
  /** rulings 1.2, «Lost answer on Soy nuevo», with a button named as `chooseProfile`. */
  maybeJoined: 'Puede que ya estés. Busca tu nombre.',
  /** rulings 1.2, «Yo». */
  myAvatar: 'Tu dibujo',
  save: 'Guardar',
  saved: 'Guardado',
  pinChanged: 'PIN cambiado',
  administerClan: 'Administrar el clan',
  /** rulings 1.2, «Otra familia». */
  otherFamilyQuestion: '¿Entrar con otra familia?',
  yes: 'Sí',
  no: 'No',
  // Story 1.2, administration (slice B). EXPERIENCE.md gives `issueCode` to `codeActive` and
  // `writePinToGoOn` above; the rest are those of rulings 1.2, «Clan (administración)».
  renameClan: 'Cambiar nombre',
  clanNameField: 'Nombre del clan',
  createFamily: 'Crear familia',
  familyNameField: 'Nombre de la familia',
  create: 'Crear',
  familyTaken: 'Esa familia ya está',
  closeSessions: 'Cerrar sesiones',
  makeAdmin: 'Hacer administrador',
  removeAdmin: 'Quitar administrador',
  done: 'Hecho',
  /** rulings 1.2, «Confirmations»: the question and the button that goes on. «No» is `no`. */
  annulQuestion:
    '¿Anular el código? Ya no servirá para entrar. Quien está dentro sigue hasta salir. ' +
    'Para echar a todos, usa «Cerrar sesiones».',
  /** Fix phase of story 1.2: added when the Family is that of the clan admin. */
  ownCodeAnnulledWarning: 'Es tu familia. Saca un código nuevo antes de salir.',
  ownCodeReplacedWarning:
    'Es tu familia. Apunta el código nuevo: lo necesitarás para volver a entrar.',
  ownSessionsWarning: 'Es tu familia. Tú también saldrás.',
  issueAnotherQuestion: '¿Emitir otro código? El anterior deja de valer.',
  closeSessionsQuestion: '¿Cerrar las sesiones de esta familia?',
  close: 'Cerrar',
  removeAdminQuestion: (name: string) => `¿Quitar a ${name} como administrador?`,
  remove: 'Quitar',
  /** rulings 1.2, «Accepted from the slice B implementation»: the roles in the list of Members. */
  roles: {
    member: 'Miembro',
    family_admin: 'Administrador de Familia',
    clan_admin: 'Administrador del Clan',
  },

  // Story 1.3. «rulings 1.3» are the rulings of its build; PROVISIONAL marks the words that neither
  // they nor EXPERIENCE.md give, fixed in CONTRACTS-1.3.md so that both tracks agree.

  /** Information Architecture, surface «Mi Familia»: the button of «Yo» and the title. */
  myFamily: 'Mi Familia',
  /** PROVISIONAL: the button that opens the form of a new Member, its fields and its button. */
  addMember: 'Añadir miembro',
  memberNameField: 'Nombre',
  memberAvatar: 'Elige su dibujo',
  add: 'Añadir',
  /** PROVISIONAL: opens the name field of a Member (`memberNameField`), saved with `save`. */
  renameMember: 'Renombrar',
  /** Key Flows, UX-4 step 2. */
  resetPin: 'Restablecer PIN',
  /** rulings 1.3, D7. The button of the dialog; the other one is `no`. */
  resetPinQuestion: (name: string) => `¿Restablecer el PIN de ${name}? Tendrá que elegir otro.`,
  reset: 'Restablecer',
  /** Component Patterns, «Restablecer PIN de un administrador»; E01-REQ-138. */
  resetByClanAdmin: 'Lo restablece quien lleva el clan',
  /** rulings 1.3, D7: the button of a Member and that of its dialog have the same text. */
  retire: 'Retirar',
  retireQuestion: (name: string) => `¿Retirar a ${name}? Ya no podrá entrar.`,
  /** Component Patterns, «Tras retirar a un Miembro»; E01-REQ-70 and E01-REQ-114. */
  changeCodeQuestion: '¿Cambiar también el código?',
  annulAndIssue: 'Anular y emitir otro',
  notNow: 'Ahora no',
  tellClanAdmin: 'Avisa a quien lleva el clan',
  /** Component Patterns, «Miembros retirados». ASSUMED to be a button of Clan (administración). */
  retiredMembers: 'Miembros retirados',
  codeUnchanged: 'Código sin cambiar',
  reactivate: 'Reactivar',
  /** rulings 1.3, D7 and, for who was a family admin, D1. */
  reactivateQuestion: (name: string) => `¿Reactivar a ${name}? Volverá a su familia.`,
  backAsAdmin: 'Volverá como administrador de su familia.',
  /** Component Patterns, «Miembros retirados»: only when reactivating. Adding says `familyFull`. */
  noRoomToReactivate: 'No caben más en la familia',
  nameTakenPickAnother: 'Ese nombre ya está. Pon otro.',
  /** Fix phase of story 1.3: on the Member whom nobody can name yet. */
  mustEnterFirst: 'Primero tiene que entrar y elegir su PIN.',
  /** Fix phase of story 1.3: on the Family of whoever was reactivated, while it has no code. */
  needsCode: 'No tiene código. Emite uno para que pueda entrar.',
  // Story 2.2. The section is of EXPERIENCE.md. PINNED: fixed by CONTRACTS-2.2.md.

  /** State Patterns, «Sin Carogotchi». */
  adopt: 'Adoptar mi huevo',
  /** Information Architecture, «cabecera de Casa»: the name in the header, with an egg. */
  egg: 'Huevo',
  /** Component Patterns, «Huevo»: the name of the meter and that of the key. */
  warmth: 'Calor',
  /** Accessibility Floor, «texto alternativo vivo»: the egg is an image. */
  eggAlt: (warmth: number) => `Huevo, calor ${warmth} de 5`,
  /** The same, for the newborn. */
  babyAlt: (name: string) => `${name}, cría, está bien`,
  /** PINNED: the egg in its nest, before anybody adopts it. */
  nestAlt: 'Huevo en un nido',
  /** Component Patterns, «Eclosión»: the main button of Casa, and then the full screen. */
  aboutToHatch: '¡Va a nacer!',
  nameIt: 'Ponle nombre',
  petName: 'Nombre',
  ready: 'Listo',
  hello: (name: string) => `¡Hola, ${name}!`,
  /** Component Patterns, «Teclas de cuidado»: «Calor» with the meter full. */
  alreadyWarm: 'Ya está calentito',
  /** State Patterns, «Adopción ya hecha en otro dispositivo». */
  alreadyAdopted: 'Ya tienes tu huevo',
  /** State Patterns, «Otro dispositivo actuó antes»: `not_egg`, and `egg` or `not_ready`. */
  alreadyBorn: '¡Ya ha nacido!',
  hasChanged: 'Ha cambiado. Mira otra vez',
  /** State Patterns, «Tope del día». */
  dailyLimit: 'Por hoy ya está. Vuelve mañana',

  // Story 2.3. The section is of EXPERIENCE.md. PINNED: fixed by CONTRACTS-2.3.md.

  /** Component Patterns, «Medidores»: their names, in this order. */
  meters: { food: 'Comida', hygiene: 'Limpieza', happiness: 'Alegría', energy: 'Energía' },
  /** Accessibility Floor, «E02 – medidores»: the button beside each one, which marks its key. */
  raiseWith: {
    food: 'Comida: Comer',
    hygiene: 'Limpieza: Baño',
    happiness: 'Alegría: Jugar',
    energy: 'Energía: Dormir',
  },
  /** Component Patterns, «Teclas de cuidado». «Arriba» takes the place of «Dormir». */
  keys: {
    feed: 'Comer',
    clean: 'Baño',
    play: 'Jugar',
    sleep: 'Dormir',
    wake: 'Arriba',
    heal: 'Curar',
  },
  /** The same row: why a key cannot be used now. */
  notHungry: 'No tiene hambre',
  alreadyClean: 'Ya está limpio',
  enoughPlay: 'No quiere jugar más',
  notSleepy: 'No tiene sueño',
  isAsleep: 'Está dormido',
  isTired: 'Está cansado',
  isSick: 'Está malito. ¡Cúralo!',
  isHealthy: 'Está sano',
  /** State Patterns, «Otro dispositivo actuó antes»: `awake`. */
  alreadyAwake: 'Ya está despierto',
  /** Accessibility Floor, «texto alternativo vivo». */
  petAlt: (
    name: string,
    stage: 'cría' | 'adulto',
    // «está descansando» is PINNED by CONTRACTS-5.1.md.
    state: 'está bien' | 'está triste' | 'está malito' | 'está dormido' | 'está descansando',
  ) => `${name}, ${stage}, ${state}`,
  /** Key Flows, UX-5: healing always says so. */
  healed: '¡Ya está bien!',
  /**
   * «Animaciones de la mascota», last column: only with less motion (PINNED for E02). «Calor» says
   * its own since story 3.2.
   */
  results: {
    feed: 'Ha comido',
    clean: 'Está limpio',
    play: 'Ha jugado',
    sleep: 'A dormir',
    wake: '¡Arriba!',
    warm: 'Más calentito',
  },
  /** PINNED: what a screen reader hears when a meter changes. */
  meterChange: (name: string, segments: number) => `${name}, ${segments} de 5`,

  // Story 2.4. The section is of EXPERIENCE.md. PINNED: fixed by CONTRACTS-2.4.md.

  /** Component Patterns, «Evolución»: the main button of Casa, the full screen and its button. */
  growing: '¡Está creciendo!',
  grown: (name: string) => `¡${name} ha crecido!`,
  okay: '¡Vale!',
  /** State Patterns, «Otro dispositivo actuó antes»: `not_baby`. */
  alreadyGrown: '¡Ya ha crecido!',
  /** Component Patterns, «Cambiar nombre»: the sheet, and the button of each row that opens it. */
  renamePet: 'Cambiar nombre',
  /** Component Patterns, «Sus Carogotchis»: the heading, and a Member without any. */
  theirPets: 'Sus Carogotchis',
  noPetYet: 'Aún sin Carogotchi',

  // Story 2.6. Component Patterns, «Cómo va el clan», unless it says otherwise.

  /** The button of Clan (administración) and the title of the screen. */
  clanProgress: 'Cómo va el clan',
  week: (number: number) => `Semana ${number}`,
  previousWeek: 'Anterior',
  nextWeek: 'Siguiente',
  activeFamilies: (active: number, families: number) =>
    `Familias activas: ${active} de ${families}`,
  constantMembers: (constant: number, members: number) =>
    `Cuidan 3 días o más: ${constant} de ${members}`,
  /** The two warnings, in this order. A «!» goes before each one. */
  singleMemberFamilies: 'Ojo: una sola persona mueve a muchas familias',
  longSick: 'Ojo: muchos llevan días malitos',
  /** State Patterns, «Métricas sin semanas cerradas». */
  noClosedWeeks: 'Aún no hay semanas cerradas',

  // Story 4.1. The section is of EXPERIENCE.md. PINNED: fixed by CONTRACTS-4.1.md.

  /** Accessibility Floor, «E04 – nombres»: the tab, the title of the screen and its list. */
  backpack: 'Mochila',
  /** The same: the name of the tab while something won has not been seen. */
  backpackNews: 'Mochila, hay cosas nuevas',
  /** State Patterns, «Mochila vacía». */
  emptyBackpack: '¡Juega y gana cosas!',
  goHome: 'Ir a Casa',
  /** Accessibility Floor, «E04 – nombres»: an item in the backpack. */
  itemTile: (name: string, quantity: number) => `${name}, tienes ${quantity}`,
  /** DESIGN.md, «Hoja de un Objeto», and EXPERIENCE.md, «Ficha de especie». */
  youHave: (quantity: number) => `Tienes ${quantity}`,
  /** Accessibility Floor, «E04 – nombres»: how an effect is heard. It is seen as «+3». */
  itemRaises: (meter: 'Comida' | 'Alegría', segments: number) => `${meter}, más ${segments}`,
  itemHeals: 'Cura',
  /** Component Patterns, «Ganar un Objeto». */
  won: (itemWithArticle: string) => `¡Has ganado ${itemWithArticle}!`,

  // Story 4.2. The section is of EXPERIENCE.md.

  /** Component Patterns, «Hoja de cuidado»: the title of the sheet of each key. */
  careSheets: { feed: '¿Qué le das?', play: '¿Con qué jugáis?', heal: '¿Con qué lo curas?' },
  /** The same row: its first option, which spends nothing. An item there is named by `itemTile`. */
  freeCare: { feed: 'Comida de casa', play: 'Jugar sin nada', heal: 'Cuidados de casa' },
  /** Component Patterns, «Ficha de un Objeto»: the button of the sheet and that of the dialog. */
  use: 'Usar',
  /**
   * «Efecto de los Objetos», last column. «una baya» is «la baya» here, and «un jarabe», «el
   * jarabe».
   */
  useQuestion: (itemWithArticle: string, pet: string) =>
    `¿Usar ${itemWithArticle.replace(/^una /, 'la ').replace(/^un /, 'el ')} con ${pet}?`,
  /** State Patterns, «Sin Carogotchi o con Huevo». */
  cannotUseYet: 'Todavía no puede usarlo',
  /** State Patterns, «Objeto ya gastado en otro dispositivo». */
  noneLeft: 'Ya no te queda',

  // Story 5.1. The section is of EXPERIENCE.md.

  /** Accessibility Floor, «E05 – nombres»: the strip, and the title of the sheet «Todos». */
  myPets: 'Mis Carogotchis',
  /** The same: the button at the end of the strip. */
  allPets: 'Todos',
  /** Component Patterns, «Sheet "Todos"»: the headings of its groups. */
  atHome: (count: number, max: number) => `En casa (${count} de ${max})`,
  resting: 'Descansando',
  /** Accessibility Floor, «E05 – sheet y segmentos»: each button says who it is about. */
  sendToRest: (name: string) => `A descansar: ${name}`,
  bringHome: (name: string) => `A casa: ${name}`,
  /** Component Patterns, «Mandar a descansar»: the question and its two buttons (`no`). */
  restQuestion: (name: string) => `¿${name} se va a descansar?`,
  restWarning: 'No habrá que cuidarlo. Nadie podrá visitarlo.',
  confirmRest: 'A descansar',
  /** The same row: what is read in the sheet once the server confirms. */
  nowResting: (name: string) => `${name} está descansando`,
  nowAtHome: (name: string) => `${name} ya está en casa`,
  /** State Patterns, «Descansar o volver rechazado». */
  onlyAdultsRest: 'Solo descansan los adultos',
  isResting: 'Está descansando',
  oneHasToStay: 'Tiene que quedar uno en casa',
  alreadyAtHome: 'Ya está en casa',
  homeFull: 'No caben más en casa',

  // Story 5.2. The section is of EXPERIENCE.md.

  /** Component Patterns, «Premio "¡Huevo nuevo!"»: its title, its reasons and its buttons. */
  newEgg: '¡Huevo nuevo!',
  becauseStreak: 'Por tu racha',
  becauseGrown: 'Por crecer',
  seeEgg: 'Ver huevo',
  later: 'Luego',
  /** Component Patterns, «Traer un Huevo a casa»: with the house full, if one can rest and if not. */
  sendOneToRest: 'No caben más en casa. Manda uno a descansar.',
  waitUntilGrown: 'No caben más en casa. Espera a que crezcan.',
  /** Component Patterns, «Sheet "Todos"»: the heading of the third group. */
  waitingEggs: 'Huevos esperando',
  /** Accessibility Floor, «E05 – sheet y segmentos». */
  claimEgg: (number: number, total: number) => `Traer a casa: huevo ${number} de ${total}`,
  /** Component Patterns, «Traer un Huevo a casa»: what is read in the sheet. */
  eggAtHome: 'El huevo ya está en casa',
  /** State Patterns, «Huevo ya traído desde otro dispositivo». */
  alreadyClaimed: 'Ya lo has traído',
  /** Component Patterns, «Mis Carogotchis»: the name of «Todos» while an egg waits. */
  allPetsNews: 'Todos, hay huevos esperando',

  // Story 5.3. The section is of EXPERIENCE.md.

  /** Information Architecture: the third tab, and the title of its screen. */
  carodex: 'Carodex',
  /** Component Patterns, «Carodex»: the two segments and what is under them. */
  mine: 'Mío',
  ofFamily: 'Familia',
  discovered: (count: number, total: number) => `${count} de ${total}`,
  /** Component Patterns, «Línea de racha». */
  daysInARow: (days: number) => `Días seguidos: ${days}`,
  nextEggAt: (days: number) => `Huevo nuevo a los ${days}`,
  /** Component Patterns, «Carodex»: the word of each rarity, as it is seen. */
  rarities: {
    common: 'Común',
    rare: 'Rara',
    very_rare: 'Muy rara',
    friendship: 'De amistad',
  },
  /** Accessibility Floor, «E05 – nombres»: the name of a card. `rarity` is one of `rarities`. */
  discoveredCard: (species: string, rarity: string) =>
    `${species}, ${rarity.toLowerCase()}, descubierta`,
  undiscoveredCard: (rarity: string) => `Por descubrir, ${rarity.toLowerCase()}`,
  /** Component Patterns, «Carodex»: in the place of the name, and what those of friendship add. */
  unknownSpecies: '?',
  bornOfFriendship: 'Nace de una amistad',
  /** Accessibility Floor, «E05 – nombres»: the description of a card of «Familia» (D-E05-57). */
  whoHasIt: (...names: readonly string[]) =>
    names.length === 1
      ? `La tiene ${names[0]}`
      : `La tienen ${names.slice(0, -1).join(', ')} y ${names.at(-1)}`,
  /** Ruling 1 of CONTRACTS-5.3.md: those of a card that are not drawn, and how it is heard then. */
  moreAvatars: (count: number) => `+${count}`,
  howManyHaveIt: (...names: readonly string[]) =>
    `La tienen ${names.length}: ${names.slice(0, -1).join(', ')} y ${names.at(-1)}`,
  /** State Patterns, «Ficha por descubrir tocada». */
  notDiscovered: 'Aún no la has descubierto',
  nobodyHasIt: 'Aún no la tiene nadie',
  /** State Patterns, «Familia sin descubrimientos». */
  nobodyBorn: 'Aún no ha nacido ninguno',
  /** Component Patterns, «Ficha de especie». Its egg is named `egg`, and how many, `youHave`. */
  baby: 'Cría',
  adult: 'Adulto',
  membersWithIt: 'Quién la tiene',
  /** Component Patterns, «"¡Nueva especie!"». Its other button is `okay`. */
  newSpecies: '¡Nueva especie!',
  seeInCarodex: 'Ver en el Carodex',

  // Story 6.1. The section is of EXPERIENCE.md.

  /**
   * Information Architecture: the third tab. Look for it with `exact`: «Administrar el clan» has the
   * same word. The title of its screen is the name of the Clan.
   */
  clanTab: 'Clan',
  /** Component Patterns, «Franja "Necesitan ayuda"». */
  needHelp: 'Necesitan ayuda',
  allWell: '¡Todos están bien!',
  /** Accessibility Floor, «E06 – nombres y listas»: a card of that strip. */
  needHelpCard: (name: string, owner: string, state: 'está malito' | 'está triste') =>
    `${name}, de ${owner}, ${state}`,
  /** Component Patterns, «Franja "Necesitan ayuda"»: what is read under the name. */
  ofOwner: (owner: string) => `de ${owner}`,
  /** Component Patterns, «Listas de Familias». Without any pet, `noPetYet`; an egg, `egg`. */
  families: 'Familias',
  /** Component Patterns, «Cabecera y escena de la Visita». */
  ofOwnerAndFamily: (owner: string, family: string) => `de ${owner} – ${family}`,
  /** Accessibility Floor, «E06 – Visita»: the drawing. */
  visitedPet: (
    name: string,
    stage: 'cría' | 'adulto',
    owner: string,
    state: 'está bien' | 'está triste' | 'está malito' | 'está dormido',
  ) => `${name}, ${stage} de ${owner}, ${state}`,
  visitedEgg: (owner: string) => `Huevo de ${owner}`,
  /** Component Patterns, «Sección "Ayudar"» and «Fila "Regalo" y "Emote"». */
  /** Its screen while nothing of the pet is known: still being read, or a read that failed. */
  visit: 'Visita',
  helpSection: 'Ayudar',
  helpsToday: 'Ayudas de hoy',
  giftRow: 'Regalo',
  emoteRow: 'Emote',
  /**
   * Accessibility Floor, «E06 – Visita»: how the squares of a row are heard. The document says it of
   * `helpsToday`; until 6.3 the other two rows are heard in the same way (CONTRACTS-6.1.md).
   */
  usesLeft: (row: string, left: number, max: number) =>
    `${row}: ${left === 1 ? 'queda' : 'quedan'} ${left} de ${max}`,
  /** State Patterns, «Ya no se ve». */
  gone: 'Ya no está',

  // Story 6.2. The section is of EXPERIENCE.md.

  /** Component Patterns, «Sección "Ayudar"»: the three buttons, as they are seen. */
  helps: { feed: 'Dar comida', clean: 'Limpiar', cheer: 'Animar' },
  /** Accessibility Floor, «E06 – Visita»: how each one is heard, with `left` uses today. */
  helpButton: (help: 'dar comida' | 'limpiar' | 'animar', left: number) =>
    left === 0
      ? `Ayudar: ${help}, vuelve mañana`
      : `Ayudar: ${help}, ${left === 1 ? 'queda' : 'quedan'} ${left} hoy`,
  /** Component Patterns, «Interacciones (Visita)»: what a spent button adds, and what it says. */
  tomorrow: 'Mañana',
  comeBackTomorrow: 'Vuelve mañana',
  /** Component Patterns, «Resultado de una Ayuda»: of each kind, and of the one that heals. */
  helped: {
    feed: (name: string) => `${name} ha comido`,
    clean: (name: string) => `${name} está más limpio`,
    cheer: (name: string) => `${name} se anima`,
  },
  cured: (name: string) => `¡${name} ya está bien!`,
  /** State Patterns, «Ayuda rechazada». The others are `notHungry`, `alreadyClean` and `isAsleep`. */
  alreadyHappy: 'Ya está contento',
  isEgg: 'Es un huevo',
  /** State Patterns, «El estado cambió»: somebody else healed it first. */
  alreadyCured: '¡Ya está curado!',

  // Story 6.3. The section is of EXPERIENCE.md. The two buttons are seen as `giftRow` and `emoteRow`.

  /** Accessibility Floor, «E06 – Visita»: how each one is heard, with `left` uses today. */
  sendButton: (word: 'Regalo' | 'Emote' | 'Cita', left: number) =>
    left === 0
      ? `${word}: vuelve mañana`
      : `${word}, ${left === 1 ? 'queda' : 'quedan'} ${left} hoy`,
  /** Component Patterns, «Hoja "Elige un regalo"». An item is named by `itemTile`. */
  giftSheet: 'Elige un regalo',
  /** Accessibility Floor, «E06 – hojas y diálogo»: one that cannot be given now, with
   * `isAsleep`, `notHungry` or `isHealthy`. */
  giftOff: (tile: string, reason: string) => `${tile}. ${reason}`,
  /** State Patterns, «Sin Objetos para regalar». */
  nothingToGive: 'No tienes nada que regalar',
  /** Component Patterns, «Regalar un Objeto»: the item with its article, as in `useQuestion`. */
  giftQuestion: (itemWithArticle: string, pet: string) =>
    `¿Regalar ${itemWithArticle.replace(/^una /, 'la ').replace(/^un /, 'el ')} a ${pet}?`,
  /** In that question, and in the sheet of an item of Mochila. */
  give: 'Regalar',
  /** Component Patterns, «Confirmar el Regalo» and «Emotes». */
  giftSent: 'Regalo enviado',
  emoteSent: 'Emote enviado',
  /** Component Patterns, «Emotes»: the sheet and its six, in order. */
  emoteSheet: 'Envía un emote',
  emotes: ['Hola', 'Corazón', '¡Ánimo!', 'Risa', '¡Bien!', 'Te echo de menos'],
  /** Component Patterns, «Regalar un Objeto desde la Mochila». */
  visitToGive: 'Visita a alguien para regalar',
  goToClan: 'Ir al Clan',

  // Story 7.1. The section is of EXPERIENCE.md. «Cita» is heard as `sendButton`.

  /** Component Patterns, «Medidor de Amistad». */
  friendship: 'Amistad',
  /** Component Patterns, «Botón "Cita"». */
  dateRow: 'Cita',
  /** Accessibility Floor, «E07 – movimiento reducido»: what the hearts are heard as, after the word. */
  hearts: (level: number) => `${level} de 5`,
  /** Component Patterns, «Hoja "¿Quién va a la cita?"». An empty one says `noPetYet`. */
  dateSheet: '¿Quién va a la cita?',
  /** Accessibility Floor, «E07 – nombres y semántica»: a row, with `isAsleep` or `unwell` if it cannot
   * go. */
  dateOption: (name: string, level: number, reason?: string) =>
    `${name}, Amistad ${level} de 5${reason ? `. ${reason}` : ''}`,
  dateEgg: 'Huevo. Es un huevo',
  /** Of one that is sick: not `isSick`, which asks for a cure. */
  unwell: 'Está malito',
  nobodyCanGo: 'Ahora no puede ir ninguno',
  /** Component Patterns, «Confirmar la Cita». Its other button is `no`. */
  dateQuestion: (mine: string, visited: string) => `¿${mine} queda con ${visited}?`,
  goOnDate: '¡A la cita!',
  /** Component Patterns, «Escena de Cita». It is closed with `okay`. */
  dateScene: '¡Cita!',
  onADate: (mine: string, visited: string) => `${mine} y ${visited} en una cita`,
  closerFriends: (mine: string, visited: string) => `${mine} y ${visited} son más amigos`,
  leveledUp: (level: number) =>
    level === 1 ? '¡Ya tienen 1 corazón!' : `¡Ya tienen ${level} corazones!`,
  /** PINNED: what a screen reader hears once as it opens (CONTRACTS-7.1.md, R191). */
  dateHeard: (mine: string, visited: string, level: number, up = false) =>
    [
      `¡Cita! ${mine} y ${visited} son más amigos.`,
      up && (level === 1 ? '¡Ya tienen 1 corazón!' : `¡Ya tienen ${level} corazones!`),
      `Amistad, ${level} de 5`,
    ]
      .filter(Boolean)
      .join(' '),
  /** State Patterns, «Cita rechazada». The others are `isAsleep`, `isEgg` and `comeBackTomorrow`. */
  chooseAnother: 'Elige otro',

  // Story 7.2. The section is of EXPERIENCE.md.

  /** Under the hearts, with one of another Family. Not as in EXPERIENCE.md: with its number (D-E07-29). */
  datesToGo: (count: number) =>
    count === 1 ? 'Falta 1 cita para el huevo' : `Faltan ${count} citas para el huevo`,
  /** And with one of the same. */
  onlyAcrossFamilies: 'Los huevos de amistad nacen entre familias distintas',
  /** Component Patterns, «¡Huevo de amistad!»: its title, in the place of `newEgg`. */
  friendshipEgg: '¡Huevo de amistad!',
  /** PINNED (D-E07-21): why it was won, in «Huevos esperando» only. */
  becauseFriendship: 'Por una amistad',

  // Story 8.1. The section is of EXPERIENCE.md. The segments are `ofFamily` and `clanTab`.

  /** Information Architecture: the fourth tab, and the title of its segment «Familia». */
  wall: 'Muro',
  /** Component Patterns, «Muro: frases y día»: one sentence for each fact, with the names of now. */
  wallVisited: (actor: string, pet: string) => `${actor} visitó a ${pet}`,
  wallHelped: (actor: string, pet: string, kind?: 'feed' | 'clean' | 'cheer') => {
    if (kind === 'feed') return `${actor} dio de comer a ${pet}`;
    if (kind === 'clean') return `${actor} limpió a ${pet}`;
    if (kind === 'cheer') return `${actor} animó a ${pet}`;
    return `${actor} ayudó a ${pet}`;
  },
  wallGift: (actor: string, pet: string) => `${actor} hizo un regalo a ${pet}`,
  /** That of whoever had the date goes first. */
  wallDate: (own: string, visited: string) => `${own} y ${visited} tuvieron una cita`,
  wallEmote: (actor: string, pet: string) => `${actor} saludó a ${pet}`,
  wallHatched: (pet: string) => `Ha nacido ${pet}`,
  wallGrown: (pet: string) => `${pet} ya es adulto`,
  wallEgg: (owner: string) => `${owner} tiene un huevo nuevo`,
  wallFriendshipEgg: (owner: string) => `${owner} tiene un huevo de amistad`,
  wallSick: (pet: string) => `${pet} ha enfermado`,
  /** In the place of the name of one that has none yet. */
  anEgg: 'un huevo',
  /** The other days are those of `dayLabel` of the contracts. */
  today: 'Hoy',
  yesterday: 'Ayer',
  /** Accessibility Floor, «E08 – nombres y semántica»: an entry, with the name of its Emote if it has one. */
  wallEntry: (sentence: string, day: string, emote?: string) =>
    `${sentence}${emote ? `: ${emote}` : ''}, ${day}`,
  /** That of «ha enfermado», and that of an empty Muro. */
  visitSomebody: 'Visitar',
  /** How the first one is heard. */
  visitPet: (name: string) => `Visitar a ${name}`,
  /** Component Patterns, «Ver más». */
  seeMore: 'Ver más',
  /** State Patterns, «Muro vacío». */
  nothingYet: 'Aún no ha pasado nada',

  // Story 8.2. The section is of EXPERIENCE.md. The rest are of before: `friendshipEgg`, `seeEgg`,
  // `dateScene`, `closerFriends`, `onADate`, `tomorrow`, `comeBackTomorrow`, `emoteSheet`, `emoteSent`,
  // `hasChanged`, `goOn`, `actionFailed` and `retry`.

  /** Component Patterns, «Mientras no estabas»: the title of the last screen. */
  whileAway: 'Mientras no estabas',
  /** Under the egg, whose drawing is heard as `friendshipEggAlt`. */
  areFriends: (own: string, other: string) => `${own} y ${other} son amigos`,
  friendshipEggAlt: 'Huevo de amistad',
  /** In a date, `goOn` is in the place of «¡Vale!», and this one leaves out the dates that are left. */
  skip: 'Saltar',
  /** What somebody did, each with its number. In this order. */
  didCount: (what: 'visit' | 'help' | 'gift' | 'date' | 'emote', count: number) => {
    const words = { visit: 'visita', help: 'ayuda', gift: 'regalo', date: 'cita', emote: 'emote' };
    return `${count} ${words[what]}${count === 1 ? '' : 's'}`;
  },
  /** As it is seen, and how it is heard with `left` Emotes today. */
  reply: 'Responder',
  replyTo: (name: string, left: number) =>
    left === 0
      ? `Responder a ${name}: vuelve mañana`
      : `Responder a ${name}, ${left === 1 ? 'queda' : 'quedan'} ${left} hoy`,
  /** With more than 5 people. */
  seeAllInWall: 'Ver todo en el Muro',
  howTheyAre: 'Así están ahora',

  // Story 8.3. The section is of EXPERIENCE.md. The title of the screen is still `wall`; the rest are of
  // before: `loading`, `actionFailed`, `retry` and `offline`.

  /** Component Patterns, «Segmentos del Muro»: the third one. */
  rankingTab: 'Ranking',
  /** Component Patterns, «Tarjetas del ranking»: over the list, under one's own Family and at the end. */
  thisWeek: 'Esta semana',
  /** On a Monday, in place of the one before. */
  lastWeek: 'La semana pasada',
  yourFamily: 'tu familia',
  rankingFoot: 'Da igual ser muchos o pocos: cuenta jugar cada día',
  /** Under the title of the week, whenever there are Families. */
  todayCounts: 'Lo de hoy se cuenta mañana',
  /** When nobody could have played yet, in place of the line of today, the list and the foot. */
  weekStarts: 'Aún no hay días que contar. Mañana verás el ranking.',
  /** How a Family is heard. Its name is seen as it is, without the word before it. */
  rankHeard: (position: number | undefined, name: string) =>
    `${position ? `${position}. ` : ''}${/^familia(\s|$)/i.test(name) ? '' : 'Familia '}${name}`,
  /** The name of its bar: never how much it is. */
  rankBar: (position: number, shared: boolean) =>
    `Puesto ${position}${shared ? ', compartido' : ''}`,

  // Story 9.1. The section is of EXPERIENCE.md. The rest are of before: `me`, `signOut`, `notNow`,
  // `actionFailed`, `lessMotion`, `myFamily`, `administerClan` and `offline`.

  /** Component Patterns, «Poner en la pantalla de inicio»: a text beside «Instalar», or the button itself. */
  onHomeScreen: 'Poner en la pantalla de inicio',
  install: 'Instalar',
  /** Component Patterns, «Hoja "Ponlo en tu pantalla"»: the name of the dialog. */
  installSheet: 'Ponlo en tu pantalla',
  /** The list puts the numbers: they are not in the text. */
  installSteps: [
    'Toca Compartir (si no lo ves, toca antes “…”)',
    'Elige “Añadir a pantalla de inicio”',
    'Toca “Añadir”',
  ],
  ownDevice: 'Mejor en tu propio móvil o tableta',
  understood: 'Entendido',
  /** Component Patterns, «Tarjeta para instalar»: its heading, and the name of its region. */
  installCard: 'Pon el juego en tu pantalla',
  seeHow: 'Ver cómo',
  /** Component Patterns, «Después de instalar». */
  installed: '¡Listo! Ya está en tu pantalla',

  // Story 9.2. The rest are of before: `offline`, `actionFailed`, `retry` and `familyCodeField`.

  /** Information Architecture, «Código de Familia»: under the field, only in the installed game. */
  askForCode: '¿No tienes el código? Pídelo a quien lleva el clan',
} as const;
