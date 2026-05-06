import { createApp } from './lib/app';
import { env } from './lib/env';

const app = createApp();
const host = '0.0.0.0';
const localUrl = `http://localhost:${env.port}`;

app.listen(env.port, host, () => {
  console.log(`Nightflow API [${env.nodeEnv}] running on ${localUrl}`);
  console.log(`Health check available at ${localUrl}/health`);
});
