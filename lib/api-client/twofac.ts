import connectDB from "@/lib/database/db"
import { TwoFactorConfirmation } from "@/lib/database/models/auth.model"
import { ITwoFactorConfirmation } from "@/lib/database/types"

/** In-process replacement for the previous /api/twofac HTTP round trip. */

export const fetchConfirmationByUserId = async (
  userId: string
): Promise<ITwoFactorConfirmation | null> => {
  try {
    if (!(await connectDB())) return null

    const confirmation = await TwoFactorConfirmation.findOne({ userId }).lean()
    if (!confirmation) return null

    return {
      ...confirmation,
      _id: confirmation._id.toString()
    } as unknown as ITwoFactorConfirmation
  } catch {
    return null
  }
}

export const deleteConfirmationById = async (id: string) => {
  try {
    if (!(await connectDB())) return

    await TwoFactorConfirmation.findByIdAndDelete(id)
  } catch {
    // The confirmation is single-use; a failed delete only costs one extra check
  }
}
