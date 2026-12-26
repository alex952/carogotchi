// First, because Zod reads it while the modules with schemas load.
import './app/zod-config';
import { render } from 'preact';
import { App } from './app/app';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element');
render(<App />, root);
