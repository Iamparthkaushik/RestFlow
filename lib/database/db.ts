import mongoose from "mongoose"

interface MongooseCache {
  conn: typeof mongoose | null
  promise: Promise<typeof mongoose> | null
}

declare global {
  // eslint-disable-next-line no-var
  var __mongooseCache: MongooseCache | undefined
}

const cached: MongooseCache = (globalThis.__mongooseCache ??= {
  conn: null,
  promise: null
})

/**
 * Connects to MongoDB and reuses the connection across invocations.
 * In serverless environments every new instance would otherwise pay a full
 * handshake, so the connection promise is cached on globalThis.
 */
const connectDB = async (): Promise<boolean> => {
  if (!process.env.MONGODB_URI) {
    console.error("🔴 MONGODB_URI is not defined.")
    return false
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return true
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(process.env.MONGODB_URI, {
      // Fail fast instead of buffering commands for 10s when the cluster is unreachable
      bufferCommands: false,
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 20000,
      connectTimeoutMS: 10000
    })
  }

  try {
    cached.conn = await cached.promise
    return true
  } catch (error) {
    // Reset so the next invocation retries instead of reusing a rejected promise
    cached.promise = null
    cached.conn = null
    console.error("🔴 Failed to connect to MongoDB:", error)
    return false
  }
}

export default connectDB
