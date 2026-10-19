"use client";

import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/utils";
import { LayoutDashboard, Calendar, Zap, Award } from "lucide-react";

export const BottomNav = () => {
  const tLink = useTranslations("Navbar.ui.links");
  const pathname = usePathname();

  // Helper to check active state accounting for locale prefix (e.g. /en, /en/workout)
  const isActive = (url: string) => {
    if (url === "/") {
      return pathname === "/" || pathname === "/en" || pathname === "/zh";
    }
    return pathname?.includes(url);
  };

  const navItems = [
    { key: "dashboard", url: "/", icon: LayoutDashboard },
    { key: "schedule", url: "/schedule", icon: Calendar },
    { key: "workout", url: "/workout", icon: Zap, isHero: true },
    { key: "records", url: "/records", icon: Award },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background/90 backdrop-blur-xl border-t border-border/80 shadow-2xl transition-all"
      style={{
        paddingBottom: "max(env(safe-area-inset-bottom, 0px), 8px)",
      }}
    >
      <div className="grid grid-cols-4 h-16 items-center max-w-md mx-auto px-2">
        {navItems.map((item) => {
          const active = isActive(item.url);
          const Icon = item.icon;

          return (
            <Link
              key={item.key}
              href={item.url}
              className={cn(
                "flex flex-col items-center justify-center min-h-[48px] py-1 px-1 rounded-2xl transition-all duration-150 active:scale-90",
                active
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground font-medium"
              )}
            >
              <div
                className={cn(
                  "relative flex items-center justify-center p-1.5 rounded-xl transition-colors",
                  item.isHero && active
                    ? "bg-primary text-primary-foreground shadow-sm glow-primary"
                    : item.isHero
                    ? "bg-muted text-foreground"
                    : active
                    ? "bg-primary/10 text-primary"
                    : ""
                )}
              >
                <Icon className={cn("h-5 w-5 stroke-[2.2]", active && "scale-105")} />
              </div>
              <span className="text-[10px] tracking-tight mt-0.5 capitalize truncate max-w-[70px]">
                {tLink(item.key)}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};
