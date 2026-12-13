import type { Account, Profile } from "next-auth"

import connectDB from "@/lib/database/db"
import { User } from "@/lib/database/models/auth.model"
import { IUser } from "@/lib/database/types"

/**
 * These helpers used to call the app's own API over HTTP, which on Vercel meant an
 * extra serverless invocation (plus a TLS handshake) for every user lookup.
 * They now read the model in-process.
 */

const toIUser = (doc: Record<string, any>): IUser =>
  ({
    ...doc,
    _id: doc._id.toString()
  }) as IUser

export const getUserByEmail = async (email: string): Promise<IUser | null> => {
  try {
    if (!(await connectDB())) return null

    const user = await User.findOne({ email }).lean()
    if (!user) return null

    return toIUser(user)
  } catch {
    return null
  }
}

export const getUserById = async (id: string): Promise<IUser | null> => {
  try {
    if (!(await connectDB())) return null

    const user = await User.findById(id).lean()
    if (!user) return null

    return toIUser(user)
  } catch {
    return null
  }
}

interface SignInWithOauthParams {
  account: Account
  profile: Profile & { picture?: string }
}

export const signInWithOauth = async ({
  account,
  profile
}: SignInWithOauthParams): Promise<boolean> => {
  try {
    if (!(await connectDB())) return false

    const existingUser = await User.findOne({ email: profile.email })

    if (existingUser) {
      await User.findByIdAndUpdate(existingUser._id, {
        emailVerified: new Date(),
        image: profile.picture
      })

      return true
    }

    const newUser = new User({
      name: profile.name,
      email: profile.email,
      image: profile.picture,
      provider: account.provider,
      emailVerified: new Date()
    })

    await newUser.save()

    return true
  } catch {
    return false
  }
}
