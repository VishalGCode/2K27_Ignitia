import { createApp } from '../server/app.js';

const app = createApp({
  dbPath: process.env.IGNITIA_DB_PATH || '/tmp/ignitia.db',
  serveStatic: false,
});

export default app;
