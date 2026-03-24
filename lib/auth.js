import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { connectToDatabase } from "./db";
import { User } from "./models/User";
import { Session } from "./models/Session";
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "./security";

export const SESSION_COOKIE = "pushup_session";
const SESSION_DAYS = 30;

function normalizeUsername(value) {
  return value.trim().toLowerCase();
}

function avatarFromUsername(username) {
  return `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(username)}`;
}

async function writeSessionCookie(rawToken, expiresAt) {
  const store = await cookies();
  store.set(SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function registerWithPassword({
  username,
  displayName,
  password,
}) {
  await connectToDatabase();

  const normalizedUsername = normalizeUsername(username);
  const existing = await User.findOne({ username: normalizedUsername });
  if (existing) {
    throw new Error("Username is already taken.");
  }

  const passwordHash = await hashPassword(password);

  const user = await User.create({
    username: normalizedUsername,
    displayName: displayName.trim(),
    passwordHash,
    avatarUrl: avatarFromUsername(normalizedUsername),
  });

  await createSessionForUser(user._id);
  return user;
}

export async function loginWithPassword({ username, password }) {
  await connectToDatabase();

  const normalizedUsername = normalizeUsername(username);
  const user = await User.findOne({ username: normalizedUsername });
  if (!user) {
    throw new Error("Invalid username or password.");
  }

  const ok = await verifyPassword(password, user.passwordHash);
  if (!ok) {
    throw new Error("Invalid username or password.");
  }

  await createSessionForUser(user._id);
  return user;
}

export async function createSessionForUser(userId) {
  await connectToDatabase();

  const rawToken = createSessionToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await Session.create({ userId, tokenHash, expiresAt });
  await writeSessionCookie(rawToken, expiresAt);
}

export async function destroySession() {
  await connectToDatabase();

  const store = await cookies();
  const rawToken = store.get(SESSION_COOKIE)?.value;
  if (rawToken) {
    await Session.deleteOne({ tokenHash: hashSessionToken(rawToken) });
  }

  store.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSessionUser() {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) {
    return null;
  }

  await connectToDatabase();

  const tokenHash = hashSessionToken(raw);
  const session = await Session.findOne({ tokenHash });
  if (!session || session.expiresAt <= new Date()) {
    return null;
  }

  const user = await User.findById(session.userId);
  return user || null;
}

export async function requireSessionUser() {
  const user = await getSessionUser();
  if (!user) {
    redirect("/auth");
  }
  return user;
}
