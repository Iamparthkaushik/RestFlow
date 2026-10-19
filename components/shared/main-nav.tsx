"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { useTranslations } from "next-intl"
import { Link } from "@/i18n/routing"
import { cn } from "@/lib/utils"
import { mainNavLinks } from "@/constants/nav-links"

import { AiOutlineMenu } from "react-icons/ai"

export const MainNav = () => {
  const tLink = useTranslations("Navbar.ui.links")
  const pathName = usePathname()

  const isActive = (url: string) => {
    if (url === "/") {
      return pathName === "/" || pathName === "/en" || pathName === "/zh";
    }
    return pathName?.includes(url);
  };

  return (
    <div className="hidden md:flex items-center space-x-1.5 ml-6">
      {mainNavLinks.map((link) => {
        const active = isActive(link.url);
        return (
          <Link
            key={link.key}
            href={link.url}
            className={cn(
              "px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-150 active:scale-95",
              active
                ? "bg-primary/15 text-primary border border-primary/25 shadow-xs"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            )}
          >
            {tLink(link.key)}
          </Link>
        );
      })}
    </div>
  )
}