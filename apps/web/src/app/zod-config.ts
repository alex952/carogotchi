import { config } from 'zod';

// Zod tries `new Function` to go faster. The CSP blocks it, and the browser reports a violation.
config({ jitless: true });
