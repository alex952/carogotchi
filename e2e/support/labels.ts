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
  /** State Patterns and UJ-1 «Fallos»; E01-REQ-26. */
  pinsDiffer: 'No son iguales',
  /** State Patterns, «PIN erróneo». */
  wrongPin: 'Prueba otra vez',
  /** Information Architecture, surface «Casa». ASSUMED to be the heading of the placeholder. */
  home: 'Casa',
  /** Information Architecture, «"Yo" se abre desde el avatar de la cabecera». ASSUMED name. */
  headerAvatar: /\bYo\b/,
  /** Information Architecture, surface «Yo». */
  signOut: 'Salir',
  /** State Patterns, «Carga inicial». */
  loading: 'Un momento…',
  retry: 'Reintentar',
  /** State Patterns, «Sin conexión». */
  offline: 'No hay conexión',
  /** State Patterns, «Error al actuar». */
  actionFailed: 'No ha podido ser',
} as const;
