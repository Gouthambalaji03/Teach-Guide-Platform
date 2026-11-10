import app from './app.js';
import { config } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';

let server;

async function startServer() {
  try {
    await connectDB();

    server = app.listen(config.port, () => {
      console.log(`[Server] Teach Guide Server running on port ${config.port} (${config.env})`);
      console.log(`[Server] Health check: http://localhost:${config.port}/api/v1/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[Server] Received ${signal}. Gracefully shutting down...`);
      if (server) {
        server.close(async () => {
          await disconnectDB();
          console.log('[Server] Process terminated cleanly.');
          process.exit(0);
        });
      } else {
        process.exit(0);
      }
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('[Server] Fatal startup error:', error);
    process.exit(1);
  }
}

// Start only if not imported in test environment
if (process.env.NODE_ENV !== 'test') {
  startServer();
}

export default app;
