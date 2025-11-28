import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay } from 'date-fns';
import { 
  ChevronLeft, ChevronRight, Calendar as CalendarIcon, 
  CheckCircle2, XCircle, Clock, Pill
} from 'lucide-react';
import { cn } from "@/lib/utils";

const statusConfig = {
  taken: {
    icon: CheckCircle2,
    color: 'text-emerald-500',
    bgColor: 'bg-emerald-50',
    label: 'Taken'
  },
  missed: {
    icon: XCircle,
    color: 'text-red-500',
    bgColor: 'bg-red-50',
    label: 'Missed'
  },
  delayed: {
    icon: Clock,
    color: 'text-amber-500',
    bgColor: 'bg-amber-50',
    label: 'Delayed'
  },
  pending: {
    icon: Clock,
    color: 'text-slate-400',
    bgColor: 'bg-slate-50',
    label: 'Pending'
  }
};

export default function History() {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  
  const [user, setUser] = useState(null);
  
  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    };
    loadUser();
  }, []);
  
  // Fetch logs for selected date - only for current user
  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['history-logs', format(selectedDate, 'yyyy-MM-dd'), user?.email],
    queryFn: () => base44.entities.MedicationLog.filter({ 
      scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
      patient_id: user?.email
    }, '-scheduled_time'),
    enabled: !!user?.email
  });
  
  // Fetch all medications for weekly check - only for current user
  const { data: medications = [] } = useQuery({
    queryKey: ['medications', user?.email],
    queryFn: () => base44.entities.Medication.filter({ patient_id: user?.email }),
    enabled: !!user?.email
  });
  
  // Get weekly medications for this day
  const dayName = format(selectedDate, 'EEEE').toLowerCase();
  const weeklyMeds = medications.filter(m => 
    m.frequency === 'weekly' && m.weekly_day === dayName
  );
  
  const navigateDate = (days) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(newDate.getDate() + days);
    setSelectedDate(newDate);
  };
  
  // Calculate statistics
  const stats = {
    taken: logs.filter(l => l.status === 'taken').length,
    missed: logs.filter(l => l.status === 'missed').length,
    delayed: logs.filter(l => l.status === 'delayed').length,
    total: logs.length
  };
  
  return (
    <div className="min-h-screen bg-slate-50 pb-8">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-30">
        <div className="px-4 py-4 flex items-center gap-4">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon" className="rounded-xl">
              <ChevronLeft className="w-6 h-6 text-slate-700" />
            </Button>
          </Link>
          <h1 className="text-xl font-bold text-slate-800">History</h1>
        </div>
      </div>
      
      {/* Date Selector */}
      <div className="bg-white border-b border-slate-100 p-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigateDate(-1)}
            className="rounded-xl"
          >
            <ChevronLeft className="w-6 h-6" />
          </Button>
          
          <Popover open={showDatePicker} onOpenChange={setShowDatePicker}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-14 px-6 rounded-xl text-lg font-medium"
              >
                <CalendarIcon className="w-5 h-5 mr-2 text-emerald-500" />
                {format(selectedDate, 'MMMM d, yyyy')}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  if (date) {
                    setSelectedDate(date);
                    setShowDatePicker(false);
                  }
                }}
              />
            </PopoverContent>
          </Popover>
          
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigateDate(1)}
            className="rounded-xl"
          >
            <ChevronRight className="w-6 h-6" />
          </Button>
        </div>
      </div>
      
      {/* Statistics */}
      <div className="p-4 grid grid-cols-3 gap-3">
        <Card className={cn("p-4 text-center", statusConfig.taken.bgColor)}>
          <CheckCircle2 className={cn("w-8 h-8 mx-auto mb-2", statusConfig.taken.color)} />
          <p className="text-2xl font-bold text-slate-800">{stats.taken}</p>
          <p className="text-sm text-slate-500">Taken</p>
        </Card>
        <Card className={cn("p-4 text-center", statusConfig.missed.bgColor)}>
          <XCircle className={cn("w-8 h-8 mx-auto mb-2", statusConfig.missed.color)} />
          <p className="text-2xl font-bold text-slate-800">{stats.missed}</p>
          <p className="text-sm text-slate-500">Missed</p>
        </Card>
        <Card className={cn("p-4 text-center", statusConfig.delayed.bgColor)}>
          <Clock className={cn("w-8 h-8 mx-auto mb-2", statusConfig.delayed.color)} />
          <p className="text-2xl font-bold text-slate-800">{stats.delayed}</p>
          <p className="text-sm text-slate-500">Delayed</p>
        </Card>
      </div>
      
      {/* Weekly Medications Banner */}
      {weeklyMeds.length > 0 && (
        <div className="px-4 mb-4">
          <div className="bg-purple-50 border border-purple-200 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <Badge className="bg-purple-100 text-purple-700">Weekly</Badge>
              <span className="text-sm font-medium text-purple-700">
                Special medications for {format(selectedDate, 'EEEE')}
              </span>
            </div>
            <div className="space-y-2">
              {weeklyMeds.map(med => (
                <div key={med.id} className="flex items-center gap-2 text-purple-800">
                  <Pill className="w-4 h-4" />
                  <span className="font-medium">{med.name}</span>
                  <span className="text-purple-600">at {med.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {/* Medication Logs */}
      <div className="px-4 space-y-3">
        <h2 className="text-lg font-semibold text-slate-800">Medication History</h2>
        
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-2xl p-5 animate-pulse">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-slate-200 rounded-xl" />
                  <div className="flex-1">
                    <div className="h-5 bg-slate-200 rounded w-32 mb-2" />
                    <div className="h-4 bg-slate-100 rounded w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : logs.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-20 h-20 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Pill className="w-10 h-10 text-slate-300" />
            </div>
            <p className="text-slate-500">No medication records for this day</p>
          </div>
        ) : (
          logs.map(log => {
            const config = statusConfig[log.status] || statusConfig.pending;
            const Icon = config.icon;
            
            return (
              <Card key={log.id} className="p-5">
                <div className="flex items-center gap-4">
                  <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center", config.bgColor)}>
                    <Icon className={cn("w-6 h-6", config.color)} />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-800">{log.medication_name}</h3>
                    <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                      <span>Scheduled: {log.scheduled_time}</span>
                      {log.taken_at && (
                        <span>• Taken: {log.taken_at}</span>
                      )}
                    </div>
                  </div>
                  <Badge className={cn("capitalize", config.bgColor, config.color)}>
                    {config.label}
                  </Badge>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}