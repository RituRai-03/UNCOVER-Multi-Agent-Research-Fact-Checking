/**
 * UNCOVER - Standalone Backend HTTP Server Entrypoint
 */

const { getConfig } = require("./config/env");
const { createApp } = require("./app");

const cfg = getConfig();
const app = createApp();

const server = app.listen(cfg.port, cfg.host, () => {
  console.log("=================================================");
  console.log("  UNCOVER MERN Backend Server Running");
  console.log(`  URL:    http://${cfg.host}:${cfg.port}`);
  console.log(`  Health: http://${cfg.host}:${cfg.port}/api/v1/health`);
  console.log(`  Model:  ${cfg.ai.model}`);
  console.log("=================================================");
});

function shutdown(signal) {
  console.log(`[Server] Received ${signal}. Closing HTTP server cleanly...`);
  server.close(() => {
    console.log("[Server] HTTP server closed.");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

module.exports = {
  app,
  server
};
