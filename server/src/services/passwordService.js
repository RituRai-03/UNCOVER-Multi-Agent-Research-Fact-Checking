/**
 * UNCOVER - Password Hashing Service (bcryptjs)
 * Never stores or compares plaintext passwords directly in database records.
 */

const bcrypt = require("bcryptjs");

const SALT_ROUNDS = Number(process.env.BCRYPT_SALT_ROUNDS) || 12;

async function hashPassword(plainPassword) {
  if (!plainPassword || typeof plainPassword !== "string") {
    throw new Error("Password must be a non-empty string.");
  }
  const rounds = process.env.NODE_ENV === "test" ? 4 : SALT_ROUNDS;
  return await bcrypt.hash(plainPassword, rounds);
}

async function verifyPassword(plainPassword, passwordHash) {
  if (!plainPassword || !passwordHash) {
    return false;
  }
  return await bcrypt.compare(plainPassword, passwordHash);
}

module.exports = {
  hashPassword,
  verifyPassword
};
