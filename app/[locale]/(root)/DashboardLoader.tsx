"use client"

import dynamic from "next/dynamic"

/**
 * Loaded only for signed-in visitors. Keeping the import behind a client-side
 * dynamic boundary means the landing page no longer ships framer-motion (122 KB)
 * to people who never see the dashboard.
 */
const DashboardClient = dynamic(() => import("./DashboardClient"), {
  loading: () => (
    <div className="flex flex-1 items-center justify-center py-24">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
    </div>
  )
})

type DashboardLoaderProps = {
  initialData: any
  userName?: string
}

export default function DashboardLoader({ initialData, userName }: DashboardLoaderProps) {
  return <DashboardClient initialData={initialData} userName={userName} />
}
