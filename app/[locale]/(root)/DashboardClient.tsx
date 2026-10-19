"use client";

import { useState, useTransition } from "react";
import { Link } from "@/i18n/routing";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  Zap,
  CheckCircle2,
  XCircle,
  Calendar,
  Clock,
  Edit3,
  Plus,
  Trash2,
  ChevronRight,
  Flame,
  Award,
  ArrowRight,
  Loader2,
  Check,
  Dumbbell,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  saveSchedule,
  deleteSchedule,
  completeWorkoutSession,
  getUserDashboardData,
} from "@/lib/actions/workout";

const DAYS_ORDER = [
  { day: 1, name: "Monday", short: "Mon" },
  { day: 2, name: "Tuesday", short: "Tue" },
  { day: 3, name: "Wednesday", short: "Wed" },
  { day: 4, name: "Thursday", short: "Thu" },
  { day: 5, name: "Friday", short: "Fri" },
  { day: 6, name: "Saturday", short: "Sat" },
  { day: 0, name: "Sunday", short: "Sun" },
];

interface ExerciseItem {
  _id: string;
  name: string;
  icon?: string;
  primaryMuscleGroup?: string;
}

interface ActiveSession {
  dayOfWeek: number;
  dayName: string;
  headerTitle: string; // "Today's Plan", "Tomorrow's Plan", "Wednesday's Plan", etc.
  offset: number;
  isToday: boolean;
  isTomorrow: boolean;
  exercises: ExerciseItem[];
}

interface RecordItem {
  _id: string;
  dateString: string;
  dayOfWeek: number;
  dayName: string;
  status: "completed" | "missed";
  title: string;
  completedAt: string | null;
  exercises: Array<{
    exerciseId?: string;
    name: string;
    primaryMuscleGroup?: string;
    setsCount?: number;
  }>;
}

interface DashboardData {
  todayDateString: string;
  todayDayOfWeek: number;
  todayDayName: string;
  todayCompleted: boolean;
  hasAnySchedule: boolean;
  activeSessions: ActiveSession[];
  records: RecordItem[];
  allExercises: ExerciseItem[];
  schedulesByDay: Record<number, any>;
}

// Helper for muscle group color badges (Whoop/Strava athletic palette)
const getMuscleGroupStyle = (group?: string) => {
  if (!group) return "bg-muted/70 text-muted-foreground border-border/50";
  const g = group.toLowerCase();
  if (g.includes("chest") || g.includes("push")) {
    return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/25";
  }
  if (g.includes("back") || g.includes("pull")) {
    return "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/25";
  }
  if (g.includes("leg") || g.includes("squat") || g.includes("lower")) {
    return "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/25";
  }
  if (g.includes("shoulder") || g.includes("delt")) {
    return "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/25";
  }
  if (g.includes("core") || g.includes("abs")) {
    return "bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/25";
  }
  return "bg-muted/70 text-muted-foreground border-border/50";
};

export default function DashboardClient({
  initialData,
  userName,
}: {
  initialData: DashboardData;
  userName?: string;
}) {
  const [data, setData] = useState<DashboardData>(initialData);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDay, setEditingDay] = useState<number>(initialData.todayDayOfWeek);
  const [editingExercises, setEditingExercises] = useState<ExerciseItem[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Refresh dashboard data
  const refreshData = async () => {
    try {
      const fresh = await getUserDashboardData();
      if (fresh) setData(fresh);
    } catch (e) {
      console.error(e);
    }
  };

  // Open modal for a specific day
  const handleOpenEdit = (dayOfWeek: number) => {
    setEditingDay(dayOfWeek);
    const existing = data.schedulesByDay[dayOfWeek]?.exercises || [];
    setEditingExercises(existing);
    setEditModalOpen(true);
  };

  // Save changes from modal
  const handleSaveModal = async () => {
    setIsSavingEdit(true);
    try {
      await saveSchedule(
        editingDay,
        editingExercises.map((e) => e._id)
      );
      toast({
        title: "Session updated!",
        description: `Your workout session for ${DAYS_ORDER.find((d) => d.day === editingDay)?.name} has been saved and will repeat weekly.`,
      });
      setEditModalOpen(false);
      await refreshData();
    } catch (e) {
      toast({
        title: "Failed to save session",
        variant: "destructive",
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Clear day (make rest day)
  const handleClearDay = async () => {
    setIsSavingEdit(true);
    try {
      await deleteSchedule(editingDay);
      toast({
        title: "Session cleared",
        description: `${DAYS_ORDER.find((d) => d.day === editingDay)?.name} is now set as a rest day.`,
      });
      setEditModalOpen(false);
      await refreshData();
    } catch (e) {
      toast({
        title: "Failed to clear session",
        variant: "destructive",
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Quick mark today's workout as complete
  const handleQuickCompleteToday = async () => {
    startTransition(async () => {
      try {
        const todaySession = data.activeSessions.find((s) => s.isToday);
        const exerciseIds = todaySession?.exercises.map((e) => e._id) || [];
        await completeWorkoutSession({
          dayOfWeek: data.todayDayOfWeek,
          exerciseIds,
        });
        toast({
          title: "🎉 Workout Finished!",
          description: "Today's workout completed and secured in Records. It has been cleared from active dashboard.",
        });
        await refreshData();
      } catch (e) {
        toast({
          title: "Failed to mark workout complete",
          variant: "destructive",
        });
      }
    });
  };

  // Toggle exercise in modal
  const toggleModalExercise = (ex: ExerciseItem) => {
    if (editingExercises.find((e) => e._id === ex._id)) {
      setEditingExercises(editingExercises.filter((e) => e._id !== ex._id));
    } else {
      setEditingExercises([...editingExercises, ex]);
    }
  };

  const editingDayObj = DAYS_ORDER.find((d) => d.day === editingDay) || DAYS_ORDER[0];

  return (
    <div className="flex flex-col items-center w-full max-w-2xl mx-auto px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 flex-1">
      {/* Top Welcome Header */}
      <div className="w-full text-center space-y-2 pt-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-bold tracking-wide uppercase">
          <Sparkles className="w-3.5 h-3.5" />
          <span>7-Day Recurring Schedule</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">
          Welcome back, {userName || "Athlete"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          {data.todayCompleted
            ? "You've finished your workout for today! Recovery is just as important as training."
            : "Plan, train, and track your weekly calisthenics routine."}
        </p>
      </div>

      {/* If No Schedule Configured At All */}
      {!data.hasAnySchedule ? (
        <div className="w-full p-8 rounded-3xl border border-border/60 glass-card text-card-foreground shadow-sm flex flex-col items-center text-center space-y-4">
          <div className="p-4 rounded-2xl bg-primary/15 text-primary border border-primary/20 shadow-sm">
            <Activity className="h-8 w-8" />
          </div>
          <h2 className="text-xl font-extrabold tracking-tight">No Schedule Set Yet</h2>
          <p className="text-xs sm:text-sm text-muted-foreground max-w-sm">
            Set up your weekly routine from Monday to Sunday. Each day can have one workout session that automatically repeats every week.
          </p>
          <Link
            href="/schedule"
            className="inline-flex h-12 items-center justify-center rounded-2xl bg-primary px-8 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all mt-2"
          >
            Create Weekly Schedule <ArrowRight className="ml-2 h-4 w-4" />
          </Link>
        </div>
      ) : (
        <>
          {/* Today's Completed Celebration Banner */}
          {data.todayCompleted && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 flex items-center justify-between shadow-sm"
            >
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/20 text-emerald-500 border border-emerald-500/30">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-bold text-sm">Today&apos;s Workout Completed!</p>
                  <p className="text-xs text-muted-foreground">
                    Saved in Records · Showing upcoming days below
                  </p>
                </div>
              </div>
              <a
                href="#records-section"
                className="text-xs font-bold underline underline-offset-4 hover:opacity-85 transition-opacity px-2 py-1"
              >
                View Records
              </a>
            </motion.div>
          )}

          {/* ACTIVE SESSIONS LIST (Strictly ordered: Today, Tomorrow, Wednesday, etc.) */}
          <div className="w-full space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2">
                <Dumbbell className="h-5 w-5 text-primary" />
                <span>Active Workout Sessions</span>
              </h2>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenEdit(data.todayDayOfWeek)}
                className="rounded-full text-xs h-9 px-3.5 border-border/70 hover:border-primary/40 font-semibold"
              >
                <Plus className="h-3.5 w-3.5 mr-1 text-primary" /> Add / Plan Session
              </Button>
            </div>

            {data.activeSessions.length === 0 ? (
              <div className="p-8 rounded-3xl border border-border/50 glass-card text-center space-y-3">
                <div className="p-3.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 w-fit mx-auto">
                  <Award className="h-6 w-6" />
                </div>
                <h3 className="font-bold text-base">All Scheduled Workouts Done!</h3>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  No active workouts pending for the rest of this cycle. All completed workouts are safely stored in your Records below.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenEdit(data.todayDayOfWeek)}
                  className="rounded-full mt-2 font-semibold text-xs h-9 px-4"
                >
                  <Plus className="h-3.5 w-3.5 mr-1" /> Plan Another Session
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {data.activeSessions.map((session, index) => {
                  return (
                    <motion.div
                      key={session.dayOfWeek}
                      initial={{ opacity: 0, y: 15 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.05 }}
                      className={`rounded-3xl border glass-card text-card-foreground transition-all duration-300 overflow-hidden ${
                        session.isToday
                          ? "ring-1 ring-primary/40 border-primary/50 shadow-xl glow-card"
                          : "border-border/60 hover:border-primary/30"
                      }`}
                    >
                      {/* Card Header with respected title */}
                      <div
                        className={`p-5 sm:p-6 pb-4 border-b flex items-center justify-between ${
                          session.isToday
                            ? "border-primary/20 bg-gradient-to-r from-primary/15 via-primary/5 to-transparent"
                            : "border-border/50 bg-muted/20"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`p-2.5 rounded-2xl transition-colors ${
                              session.isToday
                                ? "bg-primary text-primary-foreground shadow-md shadow-primary/25"
                                : "bg-muted text-muted-foreground border border-border/50"
                            }`}
                          >
                            <Calendar className="h-5 w-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              {/* Header title: "Today's Plan", "Tomorrow's Plan", "Wednesday's Plan", etc. */}
                              <h3 className="text-base sm:text-lg font-extrabold tracking-tight">
                                {session.headerTitle}
                              </h3>
                              {session.isToday && (
                                <span className="px-2 py-0.5 rounded-full bg-primary/20 border border-primary/30 text-primary text-[10px] font-black uppercase tracking-wider">
                                  Today
                                </span>
                              )}
                              {session.isTomorrow && (
                                <span className="px-2 py-0.5 rounded-full bg-muted/80 border border-border/70 text-muted-foreground text-[10px] font-bold uppercase tracking-wider">
                                  Tomorrow
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {session.dayName} · Repeats every week
                            </p>
                          </div>
                        </div>

                        {/* Edit Button on the Dashboard */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenEdit(session.dayOfWeek)}
                          className="rounded-xl text-xs h-9 px-3 text-muted-foreground hover:text-foreground hover:bg-muted/60 font-semibold"
                          title="Edit this session"
                        >
                          <Edit3 className="h-3.5 w-3.5 mr-1.5" />
                          <span>Edit</span>
                        </Button>
                      </div>

                      {/* Exercises List */}
                      <div className="p-5 sm:p-6 space-y-4">
                        <div className="space-y-2">
                          {session.exercises.map((ex, exIdx) => (
                            <div
                              key={ex._id || exIdx}
                              className="flex items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-muted/30 hover:bg-muted/50 border border-border/40 transition-colors text-sm"
                            >
                              <div className="flex items-center gap-3">
                                <div className="p-2 rounded-xl bg-background border border-border/50 shadow-xs text-primary">
                                  <Activity className="h-4 w-4" />
                                </div>
                                <span className="font-bold text-sm tracking-tight">{ex.name}</span>
                              </div>
                              {ex.primaryMuscleGroup && (
                                <span
                                  className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full capitalize border ${getMuscleGroupStyle(
                                    ex.primaryMuscleGroup
                                  )}`}
                                >
                                  {ex.primaryMuscleGroup}
                                </span>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Action buttons */}
                        <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                          {session.isToday ? (
                            <>
                              <Link
                                href="/workout"
                                className="flex-1 inline-flex h-13 sm:h-14 items-center justify-center rounded-2xl bg-primary px-6 text-sm font-bold text-primary-foreground shadow-lg shadow-primary/25 hover:shadow-primary/40 active:scale-[0.98] transition-all"
                              >
                                Start Workout <Zap className="ml-2 h-4 w-4 fill-current" />
                              </Link>
                              <Button
                                variant="outline"
                                onClick={handleQuickCompleteToday}
                                disabled={isPending}
                                className="h-13 sm:h-14 rounded-2xl px-5 text-xs font-bold border-border/70 hover:border-emerald-500/40"
                              >
                                {isPending ? (
                                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                                ) : (
                                  <Check className="h-4 w-4 mr-1.5 text-emerald-500" />
                                )}
                                Mark Completed
                              </Button>
                            </>
                          ) : (
                            <div className="w-full flex items-center justify-between text-xs text-muted-foreground pt-1">
                              <span className="font-medium">Ready for {session.dayName}</span>
                              <Link
                                href={`/workout?day=${session.dayOfWeek}`}
                                className="inline-flex items-center justify-center rounded-xl bg-primary/10 hover:bg-primary/20 text-primary border border-primary/25 px-4 h-10 text-xs font-bold active:scale-[0.97] transition-all"
                              >
                                Start Early <ChevronRight className="h-3.5 w-3.5 ml-1" />
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>

          {/* RECORDS SECTION */}
          {/* Exact requirement: "make this section name as 'Records' here all the workout that are completed and not completed through out the week are stored if the workout is completed for the day it is stored as completed if it is not completed it is stored as missed it should just be shown as the days workout missed" */}
          <div id="records-section" className="w-full space-y-4 pt-4">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-2">
                  <Award className="h-5 w-5 text-emerald-500" />
                  <span>Records</span>
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Completed & missed workouts throughout the week
                </p>
              </div>
              <Link
                href="/records"
                className="text-xs font-bold text-primary hover:underline inline-flex items-center py-1 px-2"
              >
                View Full Log <ArrowRight className="h-3.5 w-3.5 ml-1" />
              </Link>
            </div>

            {data.records.length === 0 ? (
              <div className="p-6 rounded-3xl border border-border/50 glass-card text-center space-y-2">
                <Clock className="h-8 w-8 text-muted-foreground mx-auto opacity-40" />
                <p className="font-bold text-sm">No Records Logged Yet This Week</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  When you complete a workout it will appear here as completed and disappear from the active plans. Any missed workout day will be recorded as missed.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {data.records.map((record) => {
                  const isCompleted = record.status === "completed";

                  return (
                    <motion.div
                      key={record._id || record.dateString}
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                        isCompleted
                          ? "bg-emerald-500/10 dark:bg-emerald-950/20 border-emerald-500/25 text-card-foreground shadow-sm"
                          : "bg-rose-500/10 dark:bg-rose-950/20 border-rose-500/25 text-card-foreground shadow-sm"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2.5 rounded-xl mt-0.5 border ${
                              isCompleted
                                ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                                : "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30"
                            }`}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="h-5 w-5" />
                            ) : (
                              <XCircle className="h-5 w-5" />
                            )}
                          </div>
                          <div>
                            {/* Title format: e.g. "Monday's workout - Completed" or "Monday's workout missed" */}
                            <h4 className="font-extrabold text-sm sm:text-base tracking-tight">
                              {record.title}
                            </h4>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {record.dayName} · {record.dateString}
                              {record.completedAt && (
                                <span>
                                  {" "}
                                  · Finished at{" "}
                                  {new Date(record.completedAt).toLocaleTimeString([], {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                              )}
                            </p>

                            {/* Exercises in this record */}
                            {record.exercises && record.exercises.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mt-2.5">
                                {record.exercises.map((ex, i) => (
                                  <span
                                    key={i}
                                    className="text-[11px] px-2.5 py-0.5 rounded-lg bg-background/90 border border-border/50 text-muted-foreground font-semibold"
                                  >
                                    {ex.name}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Status Badge */}
                        <span
                          className={`text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider border ${
                            isCompleted
                              ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                              : "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30"
                          }`}
                        >
                          {isCompleted ? "Completed" : "Missed"}
                        </span>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}

      {/* SESSION EDITOR MODAL (Can edit any day's workout from dashboard) */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="max-w-md max-sm:bottom-0 max-sm:rounded-t-3xl rounded-3xl p-5 sm:p-6 glass-card border-border/70">
          <DialogHeader>
            <DialogTitle className="text-xl font-black flex items-center justify-between tracking-tight">
              <span>Edit {editingDayObj.name}&apos;s Session</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Workouts are scheduled once per day (Monday to Sunday) and repeat every week on that same day.
            </DialogDescription>
          </DialogHeader>

          {/* Day Selector inside Modal */}
          <div className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Select Day of the Week:
              </label>
              <div className="flex space-x-1.5 overflow-x-auto pb-1 scrollbar-hide">
                {DAYS_ORDER.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => {
                      setEditingDay(d.day);
                      const existing = data.schedulesByDay[d.day]?.exercises || [];
                      setEditingExercises(existing);
                    }}
                    className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                      editingDay === d.day
                        ? "bg-primary text-primary-foreground shadow-md shadow-primary/20 ring-1 ring-primary/40"
                        : "bg-muted/70 text-muted-foreground hover:bg-muted border border-border/40"
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
            </div>

            {/* Current Exercises in this session */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                  Exercises for {editingDayObj.name} ({editingExercises.length})
                </label>
                {/* Dropdown to add exercises */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="outline" size="sm" className="rounded-full text-xs h-8 px-3 font-semibold border-border/70">
                      <Plus className="h-3.5 w-3.5 mr-1 text-primary" /> Add Exercise
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 max-h-[250px] overflow-y-auto rounded-2xl glass-card border-border/70 p-1.5">
                    {data.allExercises
                      .filter((ex) => !editingExercises.find((e) => e._id === ex._id))
                      .map((ex) => (
                        <DropdownMenuItem
                          key={ex._id}
                          onClick={() => toggleModalExercise(ex)}
                          className="cursor-pointer rounded-xl py-2 font-medium text-xs flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <Activity className="h-3.5 w-3.5 text-primary" />
                            <span>{ex.name}</span>
                          </div>
                          {ex.primaryMuscleGroup && (
                            <span className="text-[10px] text-muted-foreground capitalize">
                              {ex.primaryMuscleGroup}
                            </span>
                          )}
                        </DropdownMenuItem>
                      ))}
                    {data.allExercises.filter(
                      (ex) => !editingExercises.find((e) => e._id === ex._id)
                    ).length === 0 && (
                      <DropdownMenuItem disabled className="text-center justify-center opacity-50 text-xs py-3">
                        All exercises added
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {editingExercises.length === 0 ? (
                <div className="p-6 rounded-2xl border border-dashed border-border/70 text-center text-xs text-muted-foreground space-y-1 bg-muted/20">
                  <p className="font-bold">No exercises planned</p>
                  <p>This day will be saved as a Rest Day.</p>
                </div>
              ) : (
                <div className="max-h-[200px] overflow-y-auto space-y-2 pr-1">
                  {editingExercises.map((ex) => (
                    <div
                      key={ex._id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/50 text-sm"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="p-1.5 rounded-lg bg-background border border-border/50 text-primary">
                          <Activity className="h-3.5 w-3.5" />
                        </div>
                        <span className="font-bold text-xs">{ex.name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleModalExercise(ex)}
                        className="p-2 text-muted-foreground hover:text-destructive active:scale-95 transition-all rounded-lg"
                        title="Remove exercise"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border/50 gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearDay}
                disabled={isSavingEdit || editingExercises.length === 0}
                className="text-xs text-destructive hover:bg-destructive/10 rounded-xl h-10 px-3 font-semibold"
              >
                Clear Day
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditModalOpen(false)}
                  className="rounded-xl text-xs h-10 px-4 font-semibold border-border/70"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={handleSaveModal}
                  disabled={isSavingEdit}
                  className="rounded-xl text-xs h-10 px-5 font-bold shadow-md shadow-primary/25"
                >
                  {isSavingEdit ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                  ) : (
                    <Check className="h-3.5 w-3.5 mr-1.5" />
                  )}
                  Save Session
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

