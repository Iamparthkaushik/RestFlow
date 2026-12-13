import { getRequestConfig } from "next-intl/server"

import defaultMessages from "@/messages/en.json"
import { Locale, routing } from "./routing"

type Messages = Record<string, unknown>

/**
 * A locale file that is only partially translated used to throw MISSING_MESSAGE,
 * which also broke static prerendering. Merge over English so any untranslated
 * key falls back instead of failing the page.
 */
const mergeMessages = (fallback: Messages, messages: Messages): Messages => {
  const result: Messages = { ...fallback }

  for (const [key, value] of Object.entries(messages)) {
    const fallbackValue = fallback[key]

    result[key] =
      value && fallbackValue && typeof value === "object" && typeof fallbackValue === "object"
        ? mergeMessages(fallbackValue as Messages, value as Messages)
        : value
  }

  return result
}

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale

  // Ensure that a valid locale is used
  if (!locale || !routing.locales.includes(locale as Locale)) {
    locale = routing.defaultLocale
  }

  const messages = (await import(`@/messages/${locale}.json`)).default

  return {
    locale,
    messages: mergeMessages(defaultMessages as Messages, messages as Messages),
  }
})
