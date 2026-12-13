"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { saveSchedule } from "@/lib/actions/workout";
import { Activity, Plus, Trash2, Save, Loader2 } from "lucide-react";
import { useToast } from "@/components/ui/use-toast";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Exercise = {
  _id: string;
  name: string;
  icon: string;
  primaryMuscleGroup: string;
};

const DAYS = [
  { index: 1, name: "Monday", short: "Mon" },
  { index: 2, name: "Tuesday", short: "Tue" },
  { index: 3, name: "Wednesday", short: "Wed" },
  { index: 4, name: "Thursday", short: "Thu" },
  { index: 5, name: "Friday", short: "Fri" },
  { index: 6, name: "Saturday", short: "Sat" },
  { index: 0, name: "Sunday", short: "Sun" },
];

export default function ScheduleClient({
  allExercises,
  initialSchedules
}: {
  allExercises: Exercise[];
  initialSchedules: any[];
}) {
  const [activeDay, setActiveDay] = useState(new Date().getDay());
  const [selectedExercises, setSelectedExercises] = useState<Exercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  // The server already rendered every day of the week, so switching days is
  // instant and mounting no longer fires a second request for the same data.
  const [schedulesByDay, setSchedulesByDay] = useState<Record<number, Exercise[]>>(() => {
    const map: Record<number, Exercise[]> = {};
    for (const schedule of initialSchedules ?? []) {
      const valid = (schedule.exercises || [])
        .map((entry: any) => entry.exerciseId)
        .filter(Boolean);
      if (valid.length > 0) map[schedule.dayOfWeek] = valid;
    }
    return map;
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const dayParam = params.get("day");
      if (dayParam !== null && !isNaN(Number(dayParam))) {
        setActiveDay(Number(dayParam));
      }
    }
  }, []);

  useEffect(() => {
    setSelectedExercises(schedulesByDay[activeDay] ?? []);
    setIsLoading(false);
  }, [activeDay, schedulesByDay]);
  const handleSave = async () => {
    setIsSaving(true);
    try {
      await saveSchedule(activeDay, selectedExercises.map(e => e._id));
      setSchedulesByDay((prev) => ({ ...prev, [activeDay]: selectedExercises }));
      toast({ title: "Schedule saved!" });
    } catch (e) {
      toast({ title: "Failed to save schedule", variant: "destructive" });
    }
    setIsSaving(false);
  };

  const toggleExercise = (ex: Exercise) => {
    if (selectedExercises.find(e => e._id === ex._id)) {
      setSelectedExercises(selectedExercises.filter(e => e._id !== ex._id));
    } else {
      setSelectedExercises([...selectedExercises, ex]);
    }
  };

  const currentDayObj = DAYS.find(d => d.index === activeDay) || DAYS[0];

  return (
    <div className="w-full max-w-2xl mx-auto space-y-6 pb-12">
      {/* Page Header */}
      <div className="w-full text-center space-y-2 pt-2">
        <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Weekly Schedule</h1>
        <p className="text-xs sm:text-sm text-muted-foreground max-w-md mx-auto">
          Configure your routine for each day of the week. Workouts repeat automatically every cycle.
        </p>
      </div>

      {/* Day Selector - Monday through Sunday */}
      <div className="flex space-x-2 overflow-x-auto p-1.5 rounded-2xl bg-muted/40 border border-border/50 scrollbar-hide">
        {DAYS.map((d) => (
          <button
            key={d.name}
            onClick={() => setActiveDay(d.index)}
            className={`flex-1 min-w-[50px] py-2.5 px-3 rounded-xl whitespace-nowrap text-xs font-bold transition-all active:scale-[0.97] ${
              activeDay === d.index 
                ? "bg-primary text-primary-foreground font-extrabold shadow-md shadow-primary/25 ring-1 ring-primary/40" 
                : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
            }`}
          >
            {d.short}
          </button>
        ))}
      </div>

      <div className="glass-card border border-border/60 rounded-3xl p-5 sm:p-7 shadow-sm min-h-[420px] flex flex-col">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">{currentDayObj.name}</h2>
            <p className="text-xs text-muted-foreground mt-0.5">Repeats every {currentDayObj.name} · 1 session per day</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="rounded-xl h-10 px-3.5 text-xs font-bold border-border/70 hover:border-primary/40">
                <Plus className="h-4 w-4 mr-1.5 text-primary" /> Add Exercise
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 max-h-[300px] overflow-y-auto rounded-2xl glass-card border-border/70 p-1.5">
              {allExercises
                .filter(ex => !selectedExercises.find(e => e._id === ex._id))
                .map((ex) => (
                  <DropdownMenuItem 
                    key={ex._id} 
                    onClick={() => toggleExercise(ex)}
                    className="cursor-pointer rounded-xl py-2.5 font-medium text-xs flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-2">
                      <Activity className="h-4 w-4 text-primary" />
                      <span>{ex.name}</span>
                    </div>
                    {ex.primaryMuscleGroup && (
                      <span className="text-[10px] text-muted-foreground capitalize">
                        {ex.primaryMuscleGroup}
                      </span>
                    )}
                  </DropdownMenuItem>
              ))}
              {allExercises.filter(ex => !selectedExercises.find(e => e._id === ex._id)).length === 0 && (
                <DropdownMenuItem disabled className="text-center justify-center opacity-50 text-xs py-3">
                  All exercises added
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {isLoading ? (
          <div className="flex-1 flex justify-center items-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="flex-1 flex flex-col">
            {selectedExercises.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center space-y-3 py-12 opacity-60">
                <div className="p-4 rounded-2xl bg-muted/40 border border-border/50 text-muted-foreground">
                  <Activity className="h-8 w-8" />
                </div>
                <p className="font-bold text-sm">Rest Day.<br/><span className="font-normal text-xs text-muted-foreground">No exercises scheduled for {currentDayObj.name}.</span></p>
              </div>
            ) : (
              <div className="flex-1 space-y-2.5">
                <AnimatePresence>
                  {selectedExercises.map((ex) => (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.98 }}
                      key={ex._id}
                      className="flex items-center justify-between p-3 sm:p-3.5 rounded-2xl bg-muted/30 hover:bg-muted/50 border border-border/50 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="p-2 rounded-xl bg-background border border-border/50 shadow-xs text-primary">
                          <Activity className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-bold text-sm tracking-tight">{ex.name}</p>
                          {ex.primaryMuscleGroup && (
                            <p className="text-[10px] text-muted-foreground capitalize font-medium">
                              {ex.primaryMuscleGroup}
                            </p>
                          )}
                        </div>
                      </div>
                      <button 
                        onClick={() => toggleExercise(ex)}
                        className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-xl transition-all active:scale-95"
                        title="Remove exercise"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex justify-end pt-2">
        <Button 
          className="rounded-2xl shadow-lg shadow-primary/25 px-8 h-13 text-sm font-bold active:scale-[0.98] transition-all" 
          onClick={handleSave} 
          disabled={isLoading || isSaving}
        >
          {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Save className="h-4 w-4 mr-2" />}
          Save Schedule
        </Button>
      </div>
    </div>
  );
}
