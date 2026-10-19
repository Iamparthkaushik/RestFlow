import { useTranslations } from "next-intl"
import { Link } from "@/i18n/routing"
import { footerLinks } from "@/constants/nav-links"

import { SiAuth0 } from "react-icons/si"

export const Footer = () => {
  const tSection = useTranslations("Footer.ui.sections")
  const tLink = useTranslations("Footer.ui.links")
  
  return (
    <footer className="flex flex-col text-muted-foreground text-sm mt-auto border-t border-border/60 bg-card/20 backdrop-blur-md pb-24 md:pb-6">
      <div className="flex flex-wrap justify-between max-w-7xl mx-auto w-full gap-8 px-6 py-10 sm:gap-16">
        {footerLinks.map((section) => (
          <div key={section.sectionKey} className="min-w-[120px]">
            <h3 className="pb-2 font-bold text-xs uppercase tracking-wider text-foreground">
              {tSection(section.sectionKey)}
            </h3>
            <div className="flex flex-col gap-2.5">
              {section.links.map((link) => (
                <Link 
                  key={link.key} 
                  href={link.url} 
                  className="text-xs text-muted-foreground hover:text-foreground transition-colors active:scale-95"
                >
                  {tLink(link.key)}
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between border-t border-border/40 gap-3 px-6 py-4 max-w-7xl mx-auto w-full text-xs">
        <div className="flex items-center gap-2">
          <SiAuth0 className="h-4 w-4 text-primary" />
          <p className="font-semibold text-foreground">
            &copy; RestFlow
          </p>
        </div>
        <div className="flex max-sm:flex-col gap-3 sm:gap-6 text-muted-foreground">
          <Link href="/" className="hover:text-foreground transition-colors">{tLink("privacy")}</Link>
          <Link href="/" className="hover:text-foreground transition-colors">{tLink("terms")}</Link>
        </div>
      </div>
    </footer>
  )
}