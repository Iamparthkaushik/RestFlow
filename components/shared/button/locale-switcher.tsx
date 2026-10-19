"use client"

import { useLocale } from "next-intl"

import { IoIosGlobe } from "react-icons/io"
import LocaleSelect from "./locale-select"

export const LocaleSwitcher = () => {
  const locale = useLocale()

  return (
    <div className="flex items-center gap-1.5">
      <IoIosGlobe className="h-4 w-4 text-muted-foreground shrink-0" />
      <LocaleSelect value={locale} label="Select a locale" />
    </div>
  )
}