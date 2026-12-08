import { createApp } from './app.js';

const port = Number(process.env.PORT) || 3001;
const dbPath = process.env.IGNITIA_DB_PATH || undefined;
const app = createApp({ dbPath });

const server = app.listen(port, () => {
  console.log(`Ignitia backend API listening on http://localhost:${port}`);
});

function shutdown() {
  server.close(() => {
    app.locals.db?.close();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
