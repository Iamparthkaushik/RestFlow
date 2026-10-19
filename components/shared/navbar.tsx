import { Link } from "@/i18n/routing"

import { SiAuth0 } from "react-icons/si"
import { MainNav } from "@/components/shared/main-nav"
import { LocaleSwitcher } from "@/components/shared/button/locale-switcher"
import { UserButton } from "@/components/shared/button/user-button"
import { ModeToggle } from "@/components/shared/button/mode-toggle"

export const Navbar = () => {
  return (
    <header className="w-full sticky top-0 z-50 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b border-border shadow-xs">
      <nav className="h-16 px-4 sm:px-6 flex items-center justify-between max-w-7xl mx-auto w-full">
        <div className="flex items-center">
          <Link href="/" className="flex items-center gap-2.5 group transition-transform active:scale-95">
            <div className="p-2 rounded-xl bg-primary/10 text-primary border border-primary/20 group-hover:bg-primary/20 transition-colors">
              <SiAuth0 className="h-5 w-5" />
            </div>
            <span className="font-black text-base tracking-tight">
              Rest<span className="text-primary font-black">Flow</span>
            </span>
          </Link>
          <MainNav />
        </div>
        <div className="flex items-center space-x-2 sm:space-x-3">
          <LocaleSwitcher />
          <UserButton />
          <ModeToggle />
        </div>
      </nav>
    </header>
  )
}