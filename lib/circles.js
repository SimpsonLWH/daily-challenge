import crypto from "crypto";
import slugify from "slugify";
import { connectToDatabase } from "./db";
import { Circle } from "./models/Circle";
import { Membership } from "./models/Membership";
import { DailyEntry } from "./models/DailyEntry";
import { toDateKey } from "./date";

export function createJoinToken() {
  return crypto.randomBytes(16).toString("base64url");
}

function initialsFromName(name) {
  return String(name || "CIRCLE")
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 4)
    .toUpperCase();
}

function normalizeCircleCode(value) {
  return String(value || "")
    .trim()
    .toUpperCase();
}

function isValidCircleCode(value) {
  return /^[A-Z]{1,4}-[A-F0-9]{6}$/.test(normalizeCircleCode(value));
}

async function uniqueCircleCode({ name, slug }) {
  await connectToDatabase();

  const prefix = initialsFromName(name) || "CRC";
  let index = 0;
  let code = "";

  while (true) {
    const hash = crypto
      .createHash("sha1")
      .update(`${slug}:${index}`)
      .digest("hex")
      .slice(0, 6)
      .toUpperCase();
    code = `${prefix}-${hash}`;

    const exists = await Circle.exists({ circleCode: code });
    if (!exists) {
      return code;
    }
    index += 1;
  }
}

export async function ensureCircleCode(circleInput) {
  if (!circleInput) {
    return null;
  }

  const circle =
    typeof circleInput.toObject === "function"
      ? circleInput.toObject()
      : { ...circleInput };

  const normalizedCode = normalizeCircleCode(circle.circleCode);
  if (isValidCircleCode(normalizedCode)) {
    return { ...circle, circleCode: normalizedCode };
  }

  const code = await uniqueCircleCode({ name: circle.name, slug: circle.slug });
  const updated = await Circle.findByIdAndUpdate(
    circle._id,
    { $set: { circleCode: code } },
    { new: true },
  ).lean();

  if (!updated) {
    return { ...circle, circleCode: code };
  }

  return updated;
}

export async function ensureCircleCodes(circles) {
  return Promise.all((circles || []).map((circle) => ensureCircleCode(circle)));
}

export async function uniqueSlugFromName(name) {
  await connectToDatabase();

  const base =
    slugify(name, { lower: true, strict: true, trim: true }) || "circle";
  let slug = base;
  let index = 1;

  while (await Circle.exists({ slug })) {
    slug = `${base}-${index}`;
    index += 1;
  }

  return slug;
}

export async function createCircleForUser({
  userId,
  name,
  startDate,
  durationDays,
  goalPeriod,
  periodTarget,
  dailyTarget,
  penaltyPerMiss,
  currencyCode,
}) {
  await connectToDatabase();

  const slug = await uniqueSlugFromName(name);
  const circleCode = await uniqueCircleCode({ name, slug });
  const joinToken = createJoinToken();

  const circle = await Circle.create({
    name,
    slug,
    circleCode,
    ownerId: userId,
    startDate: new Date(startDate),
    durationDays,
    goalPeriod,
    periodTarget,
    dailyTarget: dailyTarget || periodTarget,
    penaltyPerMiss,
    currencyCode,
    joinToken,
  });

  await Membership.create({
    circleId: circle._id,
    userId,
    role: "owner",
  });

  return circle;
}

export async function getCircleBySlug(slug) {
  await connectToDatabase();
  const circle = await Circle.findOne({ slug });
  if (!circle) {
    return null;
  }
  return ensureCircleCode(circle);
}

export async function isMember({ circleId, userId }) {
  await connectToDatabase();
  return Boolean(await Membership.exists({ circleId, userId }));
}

export async function joinCircle({ circle, userId, joinToken }) {
  await connectToDatabase();

  if (joinToken !== circle.joinToken) {
    throw new Error("Invalid join token.");
  }

  const existing = await Membership.findOne({ circleId: circle._id, userId });
  if (existing) {
    return existing;
  }

  return Membership.create({
    circleId: circle._id,
    userId,
    role: "member",
  });
}

export async function upsertTodayEntry({
  circleId,
  userId,
  date,
  count,
  notes,
}) {
  await connectToDatabase();

  const key = date || toDateKey();
  const incrementBy = Math.max(0, Number(count || 0));
  return DailyEntry.findOneAndUpdate(
    { circleId, userId, date: key },
    {
      $inc: { count: incrementBy },
      $set: { notes: notes || null },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}
