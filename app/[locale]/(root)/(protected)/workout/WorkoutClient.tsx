"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, Zap, Check, Play, Pause, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { logSetAndGetRest, completeRest, completeWorkoutSession } from "@/lib/actions/workout";

export default function WorkoutClient({ 
  initialSchedule, 
  dayOfWeek 
}: { 
  initialSchedule: any[]; 
  dayOfWeek?: number;
}) {
  const [phase, setPhase] = useState<"ready" | "warmup" | "workout" | "rest" | "done">("ready");
  const [warmupTime, setWarmupTime] = useState(600); // 10 minutes
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [exercises, setExercises] = useState(initialSchedule.map(e => e.exerciseId));
  const [currentExIndex, setCurrentExIndex] = useState(0);
  
  // Rest logic state
  const [restTime, setRestTime] = useState(0);
  const [suggestedRest, setSuggestedRest] = useState(0);
  
  // Set tracking
  const [reps, setReps] = useState<string>("");
  const [weight, setWeight] = useState<string>("0");
  const [rpe, setRpe] = useState<"easy"|"solid"|"hard"|"limit">("solid");
  
  const [sessionId, setSessionId] = useState<string | undefined>(undefined);
  const [currentSetId, setCurrentSetId] = useState<string | undefined>(undefined);
  const [isLogging, setIsLogging] = useState(false);

  // Timer effect
  useEffect(() => {
    let interval: any;
    if (isTimerRunning && (phase === "warmup" || phase === "rest")) {
      interval = setInterval(() => {
        if (phase === "warmup") {
          setWarmupTime(prev => {
            if (prev <= 1) {
              setIsTimerRunning(false);
              return 0;
            }
            return prev - 1;
          });
        } else if (phase === "rest") {
          setRestTime(prev => {
            if (prev <= 1) {
              setIsTimerRunning(false);
              setPhase("workout");
              // Fire and forget complete rest
              if (sessionId && currentSetId) {
                completeRest(sessionId, currentSetId, suggestedRest, suggestedRest);
              }
              return 0;
            }
            return prev - 1;
          });
        }
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, phase]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const logSet = async () => {
    setIsLogging(true);
    try {
      const res = await logSetAndGetRest({
        sessionId,
        exerciseId: activeExercise._id,
        reps: Number(reps),
        weightKg: Number(weight) || 0,
        rpeRating: rpe
      });
      
      setSessionId(res.sessionId);
      setCurrentSetId(res.setId);
      setSuggestedRest(res.suggestedRest);
      setRestTime(res.restTime);
      setPhase("rest");
      setIsTimerRunning(true);
      setReps("");
      setRpe("solid");
    } catch (error) {
      console.error("Failed to log set:", error);
    } finally {
      setIsLogging(false);
    }
  };

  const handleSkipRest = () => {
    setIsTimerRunning(false);
    setPhase("workout");
    if (sessionId && currentSetId) {
      // Record actual rest taken (suggestedRest - restTime remaining)
      const actualRest = Math.max(0, suggestedRest - restTime);
      completeRest(sessionId, currentSetId, actualRest, suggestedRest);
    }
  };

  const [isFinishing, setIsFinishing] = useState(false);

  const handleFinishWorkout = async () => {
    setIsFinishing(true);
    try {
      await completeWorkoutSession({
        sessionId,
        dayOfWeek: typeof dayOfWeek === "number" ? dayOfWeek : new Date().getDay(),
        exerciseIds: exercises.map((e: any) => e._id),
      });
    } catch (err) {
      console.error("Failed to complete workout:", err);
    } finally {
      setIsFinishing(false);
      setPhase("done");
    }
  };

  const nextExercise = () => {
    if (currentExIndex < exercises.length - 1) {
      setCurrentExIndex(prev => prev + 1);
      setPhase("workout");
      setIsTimerRunning(false);
    } else {
      handleFinishWorkout();
    }
  };

  if (exercises.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center space-y-4 px-4 py-12">
        <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 text-muted-foreground">
          <Activity className="h-10 w-10" />
        </div>
        <h2 className="text-xl font-black tracking-tight">No Workout Today</h2>
        <p className="text-sm text-muted-foreground max-w-xs">You don't have any exercises scheduled for today.</p>
        <Button
          variant="outline"
          onClick={() => window.location.href = "/"}
          className="rounded-2xl h-12 px-6 text-sm font-semibold mt-2"
        >
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const activeExercise = exercises[currentExIndex];

  return (
    <div className="flex-1 flex flex-col justify-center max-w-md w-full mx-auto px-4 py-4 sm:py-6">
      <AnimatePresence mode="wait">
        
        {/* READY PHASE */}
        {phase === "ready" && (
          <motion.div
            key="ready"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center text-center space-y-8 py-8"
          >
            <div className="p-6 rounded-3xl bg-primary/15 text-primary border border-primary/25 shadow-xl shadow-primary/10">
              <Zap className="h-14 w-14" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold tracking-wide uppercase">
                Ready for Training
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Ready to go?</h2>
              <p className="text-sm text-muted-foreground">You have {exercises.length} exercises planned.</p>
            </div>
            <Button 
              size="lg" 
              className="w-full sm:w-auto rounded-2xl px-12 h-14 sm:h-16 text-base sm:text-lg font-bold shadow-xl shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all"
              onClick={() => { setPhase("warmup"); setIsTimerRunning(true); }}
            >
              Start Warmup
            </Button>
          </motion.div>
        )}

        {/* WARMUP PHASE */}
        {phase === "warmup" && (
          <motion.div
            key="warmup"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center w-full space-y-8 py-4"
          >
            <div className="space-y-1 text-center">
              <span className="px-3 py-1 rounded-full bg-muted/60 border border-border/50 text-[11px] font-extrabold tracking-widest text-muted-foreground uppercase">
                Warmup
              </span>
            </div>

            {/* Giant Arm's Length Countdown Display */}
            <div className="p-8 sm:p-10 rounded-3xl glass-card border border-border/60 w-full text-center shadow-lg">
              <div className="text-7xl sm:text-8xl font-black tabular-nums tracking-tighter text-foreground font-mono">
                {formatTime(warmupTime)}
              </div>
            </div>

            {/* Timer Controls */}
            <div className="flex space-x-3 w-full">
              <Button 
                variant="outline" 
                size="icon" 
                className="h-14 sm:h-16 w-14 sm:w-16 rounded-2xl border-border/70 hover:border-primary/40 active:scale-[0.97] transition-all shrink-0"
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                title={isTimerRunning ? "Pause" : "Play"}
              >
                {isTimerRunning ? <Pause className="h-6 w-6" /> : <Play className="h-6 w-6 ml-0.5 fill-current" />}
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 h-14 sm:h-16 rounded-2xl border-border/70 hover:border-primary/40 text-sm font-bold active:scale-[0.97] transition-all"
                onClick={() => setWarmupTime(prev => prev + 60)}
              >
                +1 min
              </Button>
            </div>

            <Button 
              className="w-full rounded-2xl h-14 sm:h-16 shadow-lg shadow-primary/20 text-base font-bold active:scale-[0.98] transition-all"
              onClick={() => { setPhase("workout"); setIsTimerRunning(false); }}
            >
              Skip to Workout
            </Button>
          </motion.div>
        )}

        {/* WORKOUT PHASE */}
        {phase === "workout" && (
          <motion.div
            key="workout"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col flex-1 w-full space-y-4"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary uppercase tracking-wider">
                  Exercise {currentExIndex + 1} of {exercises.length}
                </span>
                <span className="text-[11px] text-muted-foreground font-medium">
                  {Math.round(((currentExIndex + 1) / exercises.length) * 100)}% Complete
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black leading-tight tracking-tight">
                {activeExercise?.name}
              </h2>
            </div>
            
            <div className="glass-card border border-border/60 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5">
              {/* Reps Completed Counter */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Reps Completed
                </label>
                <div className="flex items-center bg-muted/40 border border-border/50 rounded-2xl overflow-hidden h-14 sm:h-16">
                  <Button 
                    variant="ghost" 
                    className="h-full px-5 sm:px-6 text-2xl font-bold rounded-none hover:bg-muted/70 active:scale-95" 
                    onClick={() => setReps(prev => String(Math.max(0, Number(prev)-1)))}
                  >
                    -
                  </Button>
                  <input 
                    type="number" 
                    inputMode="numeric"
                    value={reps}
                    onChange={e => setReps(e.target.value)}
                    className="flex-1 bg-transparent text-center text-2xl sm:text-3xl font-black focus:outline-none tabular-nums"
                    placeholder="0"
                  />
                  <Button 
                    variant="ghost" 
                    className="h-full px-5 sm:px-6 text-2xl font-bold rounded-none hover:bg-muted/70 active:scale-95" 
                    onClick={() => setReps(prev => String(Number(prev)+1))}
                  >
                    +
                  </Button>
                </div>
              </div>

              {/* Weight Counter */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Weight (kg) - Optional
                </label>
                <div className="flex items-center bg-muted/40 border border-border/50 rounded-2xl overflow-hidden h-14 sm:h-16">
                  <Button 
                    variant="ghost" 
                    className="h-full px-5 sm:px-6 text-xl font-bold rounded-none hover:bg-muted/70 active:scale-95" 
                    onClick={() => setWeight(prev => String(Math.max(0, Number(prev)-2.5)))}
                  >
                    -
                  </Button>
                  <input 
                    type="number" 
                    inputMode="decimal"
                    step="0.5"
                    value={weight}
                    onChange={e => setWeight(e.target.value)}
                    className="flex-1 bg-transparent text-center text-2xl sm:text-3xl font-black focus:outline-none tabular-nums"
                    placeholder="0"
                  />
                  <Button 
                    variant="ghost" 
                    className="h-full px-5 sm:px-6 text-xl font-bold rounded-none hover:bg-muted/70 active:scale-95" 
                    onClick={() => setWeight(prev => String(Number(prev)+2.5))}
                  >
                    +
                  </Button>
                </div>
              </div>

              {/* RPE Selector */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Difficulty (RPE)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {(["easy", "solid", "hard", "limit"] as const).map((level) => (
                    <button
                      key={level}
                      type="button"
                      onClick={() => setRpe(level)}
                      className={`h-11 sm:h-12 rounded-xl text-xs font-bold capitalize transition-all active:scale-[0.97] ${
                        rpe === level 
                          ? "bg-primary text-primary-foreground shadow-md shadow-primary/25 ring-2 ring-primary ring-offset-2 dark:ring-offset-background font-extrabold" 
                          : "bg-muted/50 text-muted-foreground hover:bg-muted border border-border/50"
                      }`}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="mt-auto space-y-3 pt-4">
              <Button 
                className="w-full rounded-2xl h-14 sm:h-16 shadow-lg shadow-primary/25 text-base font-bold active:scale-[0.98] transition-all"
                onClick={logSet}
                disabled={!reps || isLogging || isFinishing}
              >
                {isLogging ? <Loader2 className="h-6 w-6 animate-spin" /> : "Log Set & Rest"}
              </Button>
              <div className="flex gap-2">
                <Button 
                  variant="ghost"
                  className="flex-1 rounded-2xl h-12 sm:h-13 text-sm font-semibold hover:bg-muted/60"
                  onClick={nextExercise}
                  disabled={isFinishing}
                >
                  {isFinishing ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : currentExIndex < exercises.length - 1 ? (
                    <>Next Exercise <ArrowRight className="h-4 w-4 ml-2" /></>
                  ) : (
                    <>Finish Workout 🎉</>
                  )}
                </Button>
                {currentExIndex < exercises.length - 1 && (
                  <Button
                    variant="outline"
                    className="rounded-2xl h-12 sm:h-13 px-4 text-xs font-semibold text-muted-foreground hover:text-foreground border-border/70"
                    onClick={handleFinishWorkout}
                    disabled={isFinishing}
                  >
                    Finish Early
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* REST PHASE */}
        {phase === "rest" && (
          <motion.div
            key="rest"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, y: -20 }}
            className="flex flex-col items-center justify-center w-full space-y-6 sm:space-y-8 py-2"
          >
            <div className="space-y-1 text-center">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold tracking-widest uppercase">
                RestFlow Algorithm
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">Optimal recovery time computed.</p>
            </div>
            
            {/* Glowing Circular Progress Ring */}
            <div className="relative flex items-center justify-center w-56 h-56 sm:w-68 sm:h-68 my-2">
              <div className="absolute inset-0 rounded-full bg-primary/5 blur-2xl pointer-events-none" />
              <svg className="absolute inset-0 w-full h-full transform -rotate-90 filter drop-shadow-sm" viewBox="0 0 256 256">
                <circle 
                  cx="128" 
                  cy="128" 
                  r="116" 
                  stroke="currentColor" 
                  strokeWidth="10" 
                  fill="transparent" 
                  className="text-muted/30" 
                />
                <motion.circle 
                  cx="128" 
                  cy="128" 
                  r="116" 
                  stroke="currentColor" 
                  strokeWidth="10" 
                  strokeLinecap="round"
                  fill="transparent" 
                  className="text-primary"
                  strokeDasharray="728.85"
                  initial={{ strokeDashoffset: 0 }}
                  animate={{ strokeDashoffset: suggestedRest > 0 ? 728.85 * (1 - restTime / suggestedRest) : 0 }}
                  transition={{ duration: 1, ease: "linear" }}
                />
              </svg>
              <div className="flex flex-col items-center justify-center z-10">
                <span className="text-5xl sm:text-6xl font-black tabular-nums tracking-tighter text-foreground font-mono">
                  {formatTime(restTime)}
                </span>
                <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider mt-1">
                  Remaining
                </span>
              </div>
            </div>

            {/* Quick Rest Adjustments */}
            <div className="flex space-x-3 w-full">
              <Button 
                variant="outline" 
                className="flex-1 h-14 sm:h-15 rounded-2xl border-border/70 hover:border-primary/40 font-bold text-sm active:scale-[0.97] transition-all"
                onClick={() => setRestTime(Math.max(0, restTime - 15))}
              >
                -15s
              </Button>
              <Button 
                variant="outline" 
                className="flex-1 h-14 sm:h-15 rounded-2xl border-border/70 hover:border-primary/40 font-bold text-sm active:scale-[0.97] transition-all"
                onClick={() => setRestTime(restTime + 15)}
              >
                +15s
              </Button>
            </div>

            <Button 
              className="w-full rounded-2xl h-14 sm:h-16 shadow-lg shadow-primary/25 text-base font-bold active:scale-[0.98] transition-all"
              onClick={handleSkipRest}
            >
              Skip Rest
            </Button>
          </motion.div>
        )}

        {/* DONE PHASE */}
        {phase === "done" && (
          <motion.div
            key="done"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center text-center space-y-8 py-8"
          >
            <div className="p-6 rounded-3xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/25 shadow-xl shadow-emerald-500/10">
              <Check className="h-14 w-14" />
            </div>
            <div className="space-y-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-xs font-bold tracking-wide uppercase">
                Session Finished
              </div>
              <h2 className="text-3xl sm:text-4xl font-black tracking-tight">Workout Complete!</h2>
              <p className="text-sm text-muted-foreground max-w-sm">
                Great job today! Your workout has been saved into Records and completed for the day.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-3 w-full">
              <Button 
                size="lg" 
                className="flex-1 rounded-2xl h-14 text-sm sm:text-base font-bold shadow-lg shadow-primary/25 active:scale-[0.98] transition-all"
                onClick={() => window.location.href = "/"}
              >
                Back to Dashboard
              </Button>
              <Button 
                variant="outline"
                size="lg" 
                className="flex-1 rounded-2xl h-14 text-sm sm:text-base font-bold border-border/70 hover:border-primary/40 active:scale-[0.98] transition-all"
                onClick={() => window.location.href = "/records"}
              >
                View in Records
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
