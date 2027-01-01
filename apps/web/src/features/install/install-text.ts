import type { Message } from '../../app/toast-queue';

/** The words of the row of «Yo». */
export const ON_HOME_SCREEN = 'Poner en la pantalla de inicio';

/** A new one each time, because a queue tells two messages apart by what they are and not by their text. */
export const installedMessage = (): Message => ({
  text: '¡Listo! Ya está en tu pantalla',
  done: true,
});

/** Without «Reintentar»: the offer of the browser is of no use any more. */
export const notOpenedMessage = (): Message => ({ text: 'No ha podido ser' });
