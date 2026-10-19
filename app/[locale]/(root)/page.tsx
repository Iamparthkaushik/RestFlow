import { auth } from "@/auth"
import { Link } from "@/i18n/routing"
import { ArrowRight, Activity, Clock, Zap } from "lucide-react"
import { getUserDashboardData } from "@/lib/actions/workout"
import DashboardClient from "./DashboardClient"

export default async function Home() {
  const session = await auth()

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 w-full text-center px-4 py-8 sm:py-16">
        <div className="max-w-3xl space-y-8">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 border border-primary/25 px-4 py-1.5 text-xs font-bold text-primary tracking-wide uppercase">
            <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            Smarter Workouts, Better Recovery
          </div>
          <h1 className="text-4xl font-black tracking-tight sm:text-6xl lg:text-7xl leading-[1.08]">
            Maximize your <span className="text-primary glow-primary">Rest Efficiency</span>
          </h1>
          <p className="mx-auto max-w-2xl text-base sm:text-xl text-muted-foreground leading-relaxed">
            RestFlow uses an advanced dynamic algorithm to calculate exactly how much rest you need between sets based on intensity, fatigue, and historical data. Never rest too little, never rest too long.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4 pt-2">
            <Link 
              href="/auth/register" 
              className="inline-flex h-14 items-center justify-center rounded-2xl bg-primary px-8 text-base font-bold text-primary-foreground shadow-xl shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all"
            >
              Get Started <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
            <Link 
              href="/auth/login" 
              className="inline-flex h-14 items-center justify-center rounded-2xl border border-border/70 bg-card/60 backdrop-blur-md px-8 text-base font-bold shadow-sm transition-all hover:bg-muted/60 active:scale-[0.98]"
            >
              Sign In
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 pt-12 sm:pt-16 text-left">
            <div className="glass-card border border-border/60 hover:border-primary/40 rounded-3xl p-6 sm:p-7 shadow-sm transition-all duration-300 flex flex-col items-center md:items-start space-y-3">
              <div className="p-3 rounded-2xl bg-primary/15 text-primary border border-primary/20 shadow-xs">
                <Activity className="h-6 w-6" />
              </div>
              <h3 className="font-extrabold text-lg sm:text-xl tracking-tight">Dynamic Adaptation</h3>
              <p className="text-xs sm:text-sm text-muted-foreground text-center md:text-left leading-relaxed">Your rest timer automatically adjusts based on RPE, exercise type, and cumulative fatigue.</p>
            </div>
            <div className="glass-card border border-border/60 hover:border-primary/40 rounded-3xl p-6 sm:p-7 shadow-sm transition-all duration-300 flex flex-col items-center md:items-start space-y-3">
              <div className="p-3 rounded-2xl bg-primary/15 text-primary border border-primary/20 shadow-xs">
                <Clock className="h-6 w-6" />
              </div>
              <h3 className="font-extrabold text-lg sm:text-xl tracking-tight">Minimalist Tracking</h3>
              <p className="text-xs sm:text-sm text-muted-foreground text-center md:text-left leading-relaxed">Designed for mobile. A single tap after each set is all you need to log performance.</p>
            </div>
            <div className="glass-card border border-border/60 hover:border-primary/40 rounded-3xl p-6 sm:p-7 shadow-sm transition-all duration-300 flex flex-col items-center md:items-start space-y-3">
              <div className="p-3 rounded-2xl bg-primary/15 text-primary border border-primary/20 shadow-xs">
                <Zap className="h-6 w-6" />
              </div>
              <h3 className="font-extrabold text-lg sm:text-xl tracking-tight">Learns From You</h3>
              <p className="text-xs sm:text-sm text-muted-foreground text-center md:text-left leading-relaxed">Manually adjust the timer and RestFlow learns your preferences over time.</p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const dashboardData = await getUserDashboardData();

  if (!dashboardData) {
    return null;
  }

  return (
    <DashboardClient 
      initialData={dashboardData} 
      userName={session.user?.name || "Athlete"} 
    />
  );
}
