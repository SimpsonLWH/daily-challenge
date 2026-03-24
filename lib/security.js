import crypto from "crypto";

const SALT_BYTES = 16;
const HASH_BYTES = 64;
const ITERATIONS = 120000;
const KEYLEN = 64;
const DIGEST = "sha512";

function pbkdf2Async(password, salt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(
      password,
      salt,
      ITERATIONS,
      KEYLEN,
      DIGEST,
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

export async function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES);
  const derived = await pbkdf2Async(password, salt);
  return [
    "pbkdf2",
    DIGEST,
    String(ITERATIONS),
    salt.toString("hex"),
    derived.toString("hex"),
  ].join("$");
}

export async function verifyPassword(password, encodedHash) {
  try {
    const [method, digest, iterRaw, saltHex, hashHex] = encodedHash.split("$");
    if (method !== "pbkdf2" || digest !== DIGEST) {
      return false;
    }

    const iterations = Number(iterRaw);
    if (!Number.isInteger(iterations) || iterations < 10000) {
      return false;
    }

    const salt = Buffer.from(saltHex, "hex");
    const expected = Buffer.from(hashHex, "hex");

    const actual = await new Promise((resolve, reject) => {
      crypto.pbkdf2(
        password,
        salt,
        iterations,
        expected.length,
        digest,
        (err, derivedKey) => {
          if (err) {
            reject(err);
            return;
          }
          resolve(derivedKey);
        },
      );
    });

    return crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

export function createSessionToken() {
  return crypto.randomBytes(HASH_BYTES).toString("base64url");
}

export function hashSessionToken(rawToken) {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}
