// First, because Zod reads it while the modules with schemas load.
import './app/zod-config';
// Before anything is painted: the browser may offer to install the game at once.
import './features/install/install-store';
import { render } from 'preact';
import { App } from './app/app';
import { applyLessMotion } from './app/less-motion';
import { registerServiceWorker } from './app/register-sw';
import { canReload } from './app/reload-gate';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element');
// Before anything moves.
applyLessMotion();
// Before the screens listen: whether to reload is settled before any of them reads again.
registerServiceWorker(canReload);
render(<App />, root);
