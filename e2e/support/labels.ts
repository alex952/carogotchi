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
  /** State Patterns, «PIN demasiado fácil». The icon is «!»; the pad goes back to the first step. */
  weakPin: 'Muy fácil. Elige otro.',
  /** State Patterns, «Espera por fallos», when the wait starts. */
  wait15Minutes: 'Prueba en 15 minutos',
  wait60Minutes: 'Prueba en 60 minutos',
  wait24Hours: 'Prueba en 24 horas',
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
  /** State Patterns, «Sin conexión». */
  offline: 'No hay conexión',
  /** State Patterns, «Error al actuar». */
  actionFailed: 'No ha podido ser',
} as const;
