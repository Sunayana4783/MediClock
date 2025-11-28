import React from 'react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, isToday, isSameMonth } from 'date-fns';
import { ChevronLeft, ChevronRight, Circle, Star, RefreshCw } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function MiniCalendar({ 
  selectedDate, 
  onDateSelect, 
  currentMonth, 
  onMonthChange,
  medicationsMap = {},
  weeklyMedicationDays = []
}) {
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
  
  // Get day of week for first day (0 = Sunday)
  const startDay = monthStart.getDay();
  const emptyDays = Array(startDay).fill(null);
  
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  
  const getDayStatus = (date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayMeds = medicationsMap[dateStr] || [];
    const dayName = format(date, 'EEEE').toLowerCase();
    
    const hasCritical = dayMeds.some(m => m.is_critical);
    const hasWeekly = weeklyMedicationDays.includes(dayName);
    
    return { hasCritical, hasWeekly, hasMeds: dayMeds.length > 0 };
  };
  
  return (
    <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
      {/* Month Navigation */}
      <div className="flex items-center justify-between mb-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(-1)}
          className="rounded-xl"
        >
          <ChevronLeft className="w-5 h-5" />
        </Button>
        <h3 className="text-lg font-semibold text-slate-800">
          {format(currentMonth, 'MMMM yyyy')}
        </h3>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => onMonthChange(1)}
          className="rounded-xl"
        >
          <ChevronRight className="w-5 h-5" />
        </Button>
      </div>
      
      {/* Day Names */}
      <div className="grid grid-cols-7 gap-1 mb-2">
        {dayNames.map((name, i) => (
          <div key={i} className="text-center text-sm font-medium text-slate-400 py-1">
            {name}
          </div>
        ))}
      </div>
      
      {/* Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {emptyDays.map((_, i) => (
          <div key={`empty-${i}`} className="h-10" />
        ))}
        
        {days.map((day) => {
          const status = getDayStatus(day);
          const isSelected = selectedDate && isSameDay(day, selectedDate);
          const today = isToday(day);
          
          return (
            <button
              key={day.toISOString()}
              onClick={() => onDateSelect(day)}
              className={cn(
                "h-10 w-full rounded-xl flex items-center justify-center relative transition-all",
                isSelected ? "bg-emerald-500 text-white" :
                today ? "bg-emerald-50 text-emerald-600 font-semibold" :
                "hover:bg-slate-100 text-slate-700"
              )}
            >
              <span className="text-sm">{format(day, 'd')}</span>
              
              {/* Indicators */}
              <div className="absolute bottom-1 flex gap-0.5">
                {status.hasCritical && (
                  <Circle className="w-1.5 h-1.5 fill-red-500 text-red-500" />
                )}
                {status.hasWeekly && (
                  <Circle className="w-1.5 h-1.5 fill-purple-500 text-purple-500" />
                )}
              </div>
            </button>
          );
        })}
      </div>
      
      {/* Legend */}
      <div className="flex items-center justify-center gap-4 mt-4 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Circle className="w-2 h-2 fill-red-500 text-red-500" />
          <span>Critical</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <Circle className="w-2 h-2 fill-purple-500 text-purple-500" />
          <span>Weekly</span>
        </div>
      </div>
    </div>
  );
}