"use client"

import { Link } from "@/i18n/routing"
import { cn } from "@/lib/utils"
import { usePathname } from "next/navigation"
import { useCurrentUser } from "@/hooks/use-session"
import { useTranslations } from "next-intl"

import { FaRegUserCircle } from "react-icons/fa"
import { IoMdLogIn, IoMdLogOut } from "react-icons/io"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu"
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@/components/ui/avatar"
import { SignInButton } from "@/components/shared/button/signin-button"
import { SignOutButton } from "@/components/shared/button/signout-button"

interface NavLink {
  title: string
  url: string
}

interface UserNavLinksProps {
  userNavLinks: NavLink[]
  pathName: string
}

const UserNavLinks = ({
  userNavLinks,
  pathName
}:  UserNavLinksProps) => (
  userNavLinks.map((link) => (
    <DropdownMenuItem key={link.title}>
      <Link
        href={link.url}
        className={cn(
          "py-2 text-sm transition-colors",
          pathName === link.url ? "text-black dark:text-white" : "text-muted-foreground"
        )}
      >
        {link.title}
      </Link>
    </DropdownMenuItem>
  ))
)

export const AuthLink = ({ isSignedIn = false }: { isSignedIn?: boolean }) => {
  const tUi = useTranslations("Navbar.ui")

  return isSignedIn ? (
    <SignOutButton>
      <IoMdLogOut className="h-4 w-4 mr-2"/>
      {tUi("signout")}
    </SignOutButton>
  ) : (
    <SignInButton>
      <IoMdLogIn className="h-4 w-4 mr-2"/>
      {tUi("signin")}
    </SignInButton>
  )
}

export const UserButton = () => {
  const pathName = usePathname()
  const user = useCurrentUser()
  // console.log({user})

  const tUi = useTranslations("Navbar.ui")

  const userNavLinks = [
    { title: tUi("settings"), url: "/settings" }
  ]
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="User profile menu"
          className="rounded-full ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 p-0.5 transition-transform active:scale-95 flex items-center justify-center"
        >
          <Avatar className="h-9 w-9 border border-border/80 shadow-xs">
            <AvatarImage src={user?.image || ""} />
            <AvatarFallback className="bg-primary/15 text-primary">
              <FaRegUserCircle className="h-full w-full p-0.5" />
            </AvatarFallback>
          </Avatar>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-48 rounded-2xl glass-card border-border/70 p-1.5 shadow-xl" align="end">
      {user && (
      <>
        <UserNavLinks userNavLinks={userNavLinks} pathName={pathName}/>
        <DropdownMenuSeparator className="my-1 bg-border/60" />
      </>
      )}
        <DropdownMenuItem className="cursor-pointer rounded-xl font-medium text-xs py-2">
          <AuthLink isSignedIn={!!user} />
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
