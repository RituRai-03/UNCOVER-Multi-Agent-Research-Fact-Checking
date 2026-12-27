/**
 * UNCOVER - MongoDB Atlas Connection Manager (Mongoose)
 * Prevents duplicate connections, enforces safe timeouts, handles lifecycle events,
 * and never logs connection strings or credentials.
 */

const mongoose = require("mongoose");

const READY_STATE_LABELS = {
  0: "disconnected",
  1: "connected",
  2: "connecting",
  3: "disconnecting"
};

let activeConnectionPromise = null;
let listenersAttached = false;
let lastConnectionError = null;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("error", (err) => {
    lastConnectionError = err ? err.message : "Database error";
    if (process.env.NODE_ENV !== "test") {
      console.error("[Database] MongoDB connection error occurred.");
    }
  });

  mongoose.connection.on("disconnected", () => {
    if (process.env.NODE_ENV !== "test") {
      console.warn("[Database] MongoDB connection disconnected.");
    }
  });

  mongoose.connection.on("connected", () => {
    lastConnectionError = null;
  });
}

async function connectDatabase(uriOverride) {
  const uri = typeof uriOverride === "string" ? uriOverride.trim() : (process.env.MONGODB_URI || "").trim();

  if (!uri) {
    const err = new Error("MONGODB_URI is not configured in environment variables.");
    err.code = "DATABASE_NOT_CONFIGURED";
    lastConnectionError = err.message;
    throw err;
  }

  // Reuse established connection cleanly
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // Reuse in-flight connection attempt
  if (activeConnectionPromise) {
    return activeConnectionPromise;
  }

  attachConnectionListeners();

  const dbName = (process.env.MONGODB_DB_NAME || "uncover").trim() || "uncover";

  activeConnectionPromise = mongoose
    .connect(uri, {
      dbName,
      serverSelectionTimeoutMS: 8000,
      connectTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10
    })
    .then((conn) => {
      lastConnectionError = null;
      if (process.env.NODE_ENV !== "test") {
        console.log(`[Database] Connected to MongoDB Atlas database "${conn.connection.name}".`);
      }
      return conn.connection;
    })
    .catch((err) => {
      lastConnectionError = err ? err.message : "Failed to connect to MongoDB";
      const safeErr = new Error("Failed to establish MongoDB connection.");
      safeErr.code = "DATABASE_CONNECTION_FAILED";
      throw safeErr;
    })
    .finally(() => {
      activeConnectionPromise = null;
    });

  return activeConnectionPromise;
}

async function disconnectDatabase() {
  activeConnectionPromise = null;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDatabaseStatus() {
  const readyState = mongoose.connection ? mongoose.connection.readyState : 0;
  const connected = readyState === 1;

  return {
    connected,
    readyState,
    state: READY_STATE_LABELS[readyState] || "unknown",
    name: connected && mongoose.connection.name ? mongoose.connection.name : null,
    configured: Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim()),
    lastError: connected ? null : lastConnectionError
  };
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus
};
