import mongoose from "mongoose";
import { getMongoUri } from "./env";

const globalState = globalThis;

if (!globalState.__mongooseState) {
  globalState.__mongooseState = {
    conn: null,
    promise: null,
  };
}

export async function connectToDatabase() {
  const state = globalState.__mongooseState;

  if (state.conn) {
    return state.conn;
  }

  if (!state.promise) {
    const dbName = process.env.MONGODB_DB_NAME;

    state.promise = mongoose
      .connect(getMongoUri(), {
        ...(dbName ? { dbName } : {}),
        connectTimeoutMS: 30000,
        socketTimeoutMS: 45000,
        serverSelectionTimeoutMS: 30000,
        bufferCommands: true,
      })
      .then((m) => m)
      .catch((error) => {
        state.promise = null;
        state.conn = null;
        throw error;
      });
  }

  state.conn = await state.promise;
  return state.conn;
}
