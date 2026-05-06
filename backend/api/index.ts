import { createApp } from '../src/lib/app';

// Shared serverless entrypoint. This reuses the same app factory and env loading
// as the local Node server in src/index.ts.
const app = createApp();

export default app;
