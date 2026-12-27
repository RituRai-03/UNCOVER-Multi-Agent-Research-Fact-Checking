/**
 * UNCOVER - Standalone Backend HTTP Server Entrypoint
 * Connects MongoDB Atlas cleanly before binding HTTP server, and shuts down gracefully.
 */

const { getConfig } = require("./config/env");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const { createApp } = require("./app");

const cfg = getConfig();
const app = createApp();
let server = null;

async function startServer() {
  try {
    await connectDatabase();
  } catch (err) {
    console.warn(`[Server] Starting in degraded mode without database (${err.code || "DB_UNAVAILABLE"}).`);
  }

  server = app.listen(cfg.port, cfg.host, () => {
    console.log("=================================================");
    console.log("  UNCOVER MERN Backend Server Running");
    console.log(`  URL:    http://${cfg.host}:${cfg.port}`);
    console.log(`  Health: http://${cfg.host}:${cfg.port}/api/v1/health`);
    console.log(`  Model:  ${cfg.ai.model}`);
    console.log("=================================================");
  });
}

async function shutdown(signal) {
  console.log(`[Server] Received ${signal}. Closing server and database...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDatabase().catch(() => {});
  console.log("[Server] Clean shutdown complete.");
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

if (require.main === module) {
  startServer();
}

module.exports = {
  app,
  startServer
};
