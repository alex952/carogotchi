// First, because Zod reads it while the modules with schemas load.
import './app/zod-config';
// Before anything is painted: the browser may offer to install the game at once.
import './features/install/install-store';
import { render } from 'preact';
import { App } from './app/app';
import { applyLessMotion } from './app/less-motion';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element');
// Before anything moves.
applyLessMotion();
render(<App />, root);
