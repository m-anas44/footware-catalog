import mongoose from "mongoose";
import { getMongoEnv } from "@/lib/server/env";
import { AppError } from "@/lib/server/errors/app-error";

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForMongoose = globalThis as unknown as {
  __mongooseCache?: MongooseCache;
};

const cached: MongooseCache =
  globalForMongoose.__mongooseCache ??
  (globalForMongoose.__mongooseCache = { conn: null, promise: null });

export async function connectToDatabase(): Promise<typeof mongoose> {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  const { MONGODB_URI } = getMongoEnv();

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(MONGODB_URI, {
        bufferCommands: false,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      })
      .catch((error: unknown) => {
        cached.promise = null;
        console.error(
          "[DB] MongoDB connection failed:",
          error instanceof Error ? error.message : "Unknown error"
        );
        throw new AppError(
          "Database connection failed.",
          503,
          "DATABASE_UNAVAILABLE"
        );
      });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (error) {
    cached.promise = null;
    if (error instanceof AppError) {
      throw error;
    }
    throw new AppError(
      "Database connection failed.",
      503,
      "DATABASE_UNAVAILABLE"
    );
  }
}
