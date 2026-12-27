/**
 * UNCOVER - Structured Backend Request Logger
 * Logs HTTP method, path, status, and latency without printing credentials or headers.
 */

function requestLogger(req, res, next) {
  const start = process.hrtime.bigint();
  const pathOnly = req.originalUrl ? req.originalUrl.split("?")[0] : req.path;

  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const entry = {
      timestamp: new Date().toISOString(),
      method: req.method,
      path: pathOnly,
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(1))
    };

    if (process.env.NODE_ENV !== "test") {
      console.log(`[HTTP] ${JSON.stringify(entry)}`);
    }
  });

  next();
}

module.exports = requestLogger;
