export function getMongoUri() {
  const value = process.env.MONGODB_URI;

  if (!value) {
    throw new Error("Missing MONGODB_URI in environment variables.");
  }

  return value;
}
