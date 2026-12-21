import { createApp } from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  try {
    await connectDatabase();
    const app = createApp();
    app.listen(env.port, () => {
      console.log(`SupportDesk API listening on http://localhost:${env.port} (${env.nodeEnv})`);
    });
  } catch (error) {
    console.error('Failed to start SupportDesk server:', error.message);
    process.exit(1);
  }
}

startServer();
