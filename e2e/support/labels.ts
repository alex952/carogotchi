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
   * The text is in Information Architecture, surface «Yo». Its place in the header of the
   * provisional Casa is not in EXPERIENCE.md – implementation's wording, flagged for UX. It moves
   * to «Yo» with story 1.2.
   */
  signOut: 'Salir',
  /** Not in EXPERIENCE.md – implementation's wording, flagged for UX. Body of the provisional Casa. */
  homePlaceholder: 'Estamos preparando el juego. Vuelve pronto.',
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

  // Story 1.2. Texts that no document fixes are not here: see «Texts that are missing» in
  // apps/api/test/CONTRACTS-1.2.md.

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
} as const;
