"use client"

import { Suspense } from "react"

import { Spinner } from "@/components/shared/spinner"
import { ErrorCard } from "../_components/error-card"

const AuthErrorPage = () => {
  return (
    <section className="">
      {/* The form reads useSearchParams, which needs its own boundary to prerender */}
      <Suspense
        fallback={
          <div className="flex w-full items-center justify-center py-16">
            <Spinner />
          </div>
        }
      >
        <ErrorCard />
      </Suspense>
    </section>
  )
}

export default AuthErrorPage
