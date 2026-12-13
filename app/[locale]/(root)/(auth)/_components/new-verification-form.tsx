"use client"

import { useCallback, useEffect, useState } from "react"
import { useTranslations } from "next-intl"
import { newVerification } from "@/lib/actions/auth/new-verification"

import { FormError } from "@/components/shared/form/form-error"
import { FormSuccess } from "@/components/shared/form/form-success"
import { FormWrapper } from "@/components/shared/form/form-wrapper"
import { Spinner } from "@/components/shared/spinner"

export const NewVerificationForm = () => {
  const [error, setError] = useState<string | undefined>("")
  const [success, setSuccess] = useState<string | undefined>("")
  
  const tUi = useTranslations("NewVerificationForm.ui")
  const tError = useTranslations("Common.error")

  const onSubmit = useCallback(() => {
    if (success || error) return

    // Read the token inside the effect instead of with useSearchParams
    const token = new URLSearchParams(window.location.search).get("token")

    if (!token) {
      setError(tError("missingToken"))
      return
    }

    newVerification(token)
      .then((data) => {
        if (data?.error) {
          setError(data.error)
        } else if (data?.success) {
          setSuccess(data.success)
        }
      })
      .catch(() => setError(tError("generic")))
  }, [success, error, tError])

  useEffect(() => {
    onSubmit()
  }, [onSubmit])

  return (
    <FormWrapper
      headerLabel={tUi("header")}
      backButtonLabel={tUi("backButton")}
      backButtonHref="/signin"
    >
      <div className="flex items-center w-full justify-center">
        {!success && !error && (
          <Spinner />
        )}
        <FormSuccess message={success} />
        {!success && (
          <FormError message={error} />
        )}
      </div>
    </FormWrapper>
  )
}