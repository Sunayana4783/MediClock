import React, { useState, useEffect, useCallback } from 'react';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { format, isToday, isSameDay, addMonths, parseISO } from 'date-fns';
import { 
  Plus, Menu, User, Bell, Calendar, Pill, Clock,
  ChevronRight, CheckCircle2, XCircle, AlertTriangle, Volume2
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { toast } from "sonner";

import MedicationCard from '@/components/home/MedicationCard';
import AlarmModal from '@/components/home/AlarmModal';
import EmergencyButton from '@/components/home/EmergencyButton';
import AddMedicationModal from '@/components/medication/AddMedicationModal';
import MiniCalendar from '@/components/calendar/MiniCalendar';

export default function Home() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [showAddModal, setShowAddModal] = useState(false);
  const [editMedication, setEditMedication] = useState(null);
  const [alarmMedication, setAlarmMedication] = useState(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [triggeredAlarms, setTriggeredAlarms] = useState(new Set());
  
  // Load user and profile
  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // Check if profile exists
      const profiles = await base44.entities.UserProfile.filter({ user_id: currentUser.email });
      if (profiles.length === 0) {
        navigate(createPageUrl('Onboarding'));
        return;
      }
      setProfile(profiles[0]);
    };
    loadUser();
  }, [navigate]);
  
  // Fetch medications - only for current user
  const { data: medications = [], isLoading: loadingMeds } = useQuery({
    queryKey: ['medications', user?.email],
    queryFn: () => base44.entities.Medication.filter({ patient_id: user?.email }, '-created_date'),
    enabled: !!user?.email
  });
  
  // Fetch today's logs - only for current user
  const { data: todayLogs = [] } = useQuery({
    queryKey: ['logs', format(selectedDate, 'yyyy-MM-dd'), user?.email],
    queryFn: () => base44.entities.MedicationLog.filter({ 
      scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
      patient_id: user?.email
    }),
    enabled: !!user?.email
  });
  
  // Fetch notifications - only for current user
  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.email],
    queryFn: () => base44.entities.Notification.filter({ user_id: user?.email, is_read: false }, '-created_date', 10),
    enabled: !!user?.email
  });
  
  // Filter medications for selected date
  const getMedicationsForDate = useCallback((date) => {
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayName = format(date, 'EEEE').toLowerCase();
    
    return medications.filter(med => {
      // Check date range
      const startDate = med.start_date ? parseISO(med.start_date) : null;
      const endDate = med.end_date ? parseISO(med.end_date) : null;
      
      if (startDate && date < startDate) return false;
      if (endDate && date > endDate) return false;
      
      // Check frequency
      if (med.frequency === 'weekly') {
        return med.weekly_day === dayName;
      }
      
      return true;
    });
  }, [medications]);
  
  const todayMedications = getMedicationsForDate(selectedDate);
  
  // Get medication status
  const getMedicationStatus = useCallback((medicationId) => {
    const log = todayLogs.find(l => l.medication_id === medicationId);
    return log?.status || 'pending';
  }, [todayLogs]);
  
  // Create medication map for calendar
  const medicationsMap = {};
  medications.forEach(med => {
    // This is simplified - in production, you'd calculate all dates
    const dateStr = format(new Date(), 'yyyy-MM-dd');
    if (!medicationsMap[dateStr]) medicationsMap[dateStr] = [];
    medicationsMap[dateStr].push(med);
  });
  
  // Get weekly medication days
  const weeklyMedicationDays = medications
    .filter(m => m.frequency === 'weekly')
    .map(m => m.weekly_day);
  
  // Auto-trigger alarms based on time
  useEffect(() => {
    if (!isToday(selectedDate) || todayMedications.length === 0) return;
    
    const checkAlarms = () => {
      const now = new Date();
      const currentTime = format(now, 'HH:mm');
      
      todayMedications.forEach(med => {
        const status = getMedicationStatus(med.id);
        const alarmKey = `${med.id}-${format(selectedDate, 'yyyy-MM-dd')}`;
        
        // Check if it's time for this medication and hasn't been triggered yet
        if (
          status === 'pending' && 
          med.time === currentTime && 
          !triggeredAlarms.has(alarmKey) &&
          !alarmMedication
        ) {
          setTriggeredAlarms(prev => new Set([...prev, alarmKey]));
          setAlarmMedication(med);
        }
      });
    };
    
    // Check immediately
    checkAlarms();
    
    // Check every 30 seconds
    const interval = setInterval(checkAlarms, 30000);
    
    return () => clearInterval(interval);
  }, [todayMedications, selectedDate, triggeredAlarms, alarmMedication]);
  
  // Save medication
  const saveMedication = async (data) => {
    if (editMedication) {
      await base44.entities.Medication.update(editMedication.id, data);
      toast.success('Medication updated!');
    } else {
      await base44.entities.Medication.create({
        ...data,
        patient_id: user?.email
      });
      toast.success('Medication added!');
    }
    queryClient.invalidateQueries({ queryKey: ['medications'] });
    setEditMedication(null);
  };
  
  // Handle medication taken
  const handleMedicationTaken = async (medication) => {
    const now = new Date();
    await base44.entities.MedicationLog.create({
      medication_id: medication.id,
      medication_name: medication.name,
      scheduled_time: medication.time,
      scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
      status: 'taken',
      taken_at: format(now, 'HH:mm'),
      patient_id: user?.email
    });
    
    // Update tablets available
    if (medication.tablets_available) {
      const newCount = medication.tablets_available - medication.quantity;
      await base44.entities.Medication.update(medication.id, { 
        tablets_available: newCount 
      });
      
      // Check for refill reminder
      if (newCount <= 5) {
        await base44.entities.Notification.create({
          user_id: user?.email,
          type: 'refill_reminder',
          title: 'Time to Refill!',
          message: `Only ${newCount} tablets of ${medication.name} left. Please refill soon.`,
          medication_id: medication.id,
          priority: 'high'
        });
      }
    }
    
    queryClient.invalidateQueries({ queryKey: ['medications'] });
    queryClient.invalidateQueries({ queryKey: ['logs'] });
    setAlarmMedication(null);
    toast.success('Great! Medication marked as taken.');
  };
  
  // Handle medication missed
  const handleMedicationMissed = async (medication) => {
    // Create the medication log
    await base44.entities.MedicationLog.create({
      medication_id: medication.id,
      medication_name: medication.name,
      scheduled_time: medication.time,
      scheduled_date: format(selectedDate, 'yyyy-MM-dd'),
      status: 'missed',
      patient_id: user?.email
    });
    
    // Create notification for the patient
    await base44.entities.Notification.create({
      user_id: user?.email,
      type: 'missed_medicine',
      title: '⚠️ Medicine Missed',
      message: `You missed ${medication.name} scheduled at ${medication.time}. Please take it as soon as possible or consult your doctor.`,
      medication_id: medication.id,
      priority: medication.is_critical ? 'urgent' : 'high',
      is_read: false
    });
    
    // If guardian exists, create notification for guardian too
    if (profile?.guardian_mobile) {
      await base44.entities.Notification.create({
        user_id: user?.email, // Store under patient but message is for guardian
        type: 'missed_medicine',
        title: '🚨 Guardian Alert: Medicine Not Taken',
        message: `${profile?.name || 'Patient'} did not take ${medication.name} at ${medication.time}. Guardian mobile: ${profile.guardian_mobile}`,
        medication_id: medication.id,
        priority: medication.is_critical ? 'urgent' : 'high',
        is_read: false
      });
    }
    
    // For weekly medications, create additional alert
    if (medication.frequency === 'weekly') {
      await base44.entities.Notification.create({
        user_id: user?.email,
        type: 'weekly_reminder',
        title: '📅 Weekly Medication Missed!',
        message: `IMPORTANT: ${medication.name} is a weekly medication and was missed today. Please consult your doctor about when to take it next.`,
        medication_id: medication.id,
        priority: 'urgent',
        is_read: false
      });
    }
    
    queryClient.invalidateQueries({ queryKey: ['logs'] });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
    setAlarmMedication(null);
    toast.error('Medicine marked as missed. Notification sent!');
  };
  
  // Handle emergency alert
  const handleEmergencyAlert = async (location) => {
    await base44.entities.Notification.create({
      user_id: user?.email,
      type: 'emergency_alert',
      title: '🚨 EMERGENCY ALERT',
      message: `${profile?.name || 'Patient'} needs help! ${
        location ? `Location: ${location.lat}, ${location.lng}` : ''
      }`,
      priority: 'urgent'
    });
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  };
  
  // Calculate daily summary
  const takenCount = todayLogs.filter(l => l.status === 'taken').length;
  const totalToday = todayMedications.length;
  
  // Group medications by time
  const groupedMedications = todayMedications.reduce((groups, med) => {
    const status = getMedicationStatus(med.id);
    if (!groups[status]) groups[status] = [];
    groups[status].push(med);
    return groups;
  }, {});
  
  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-pulse">
          <Pill className="w-12 h-12 text-emerald-500" />
        </div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50 pb-24">
      {/* Header */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-30">
        <div className="px-4 py-4 flex items-center justify-between">
          {/* Menu */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <Menu className="w-6 h-6 text-slate-700" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0">
              <div className="p-6 bg-emerald-500 text-white">
                <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
                  <User className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-semibold">{profile?.name || 'User'}</h2>
                <p className="text-emerald-100">{user?.email}</p>
              </div>
              <div className="p-4 space-y-2">
                <Link to={createPageUrl('History')}>
                  <Button variant="ghost" className="w-full justify-start h-14 text-lg rounded-xl">
                    <Clock className="w-5 h-5 mr-3" />
                    History
                  </Button>
                </Link>
                <Link to={createPageUrl('Profile')}>
                  <Button variant="ghost" className="w-full justify-start h-14 text-lg rounded-xl">
                    <User className="w-5 h-5 mr-3" />
                    My Account
                  </Button>
                </Link>
                <Link to={createPageUrl('Notifications')}>
                  <Button variant="ghost" className="w-full justify-start h-14 text-lg rounded-xl">
                    <Bell className="w-5 h-5 mr-3" />
                    Notifications
                    {notifications.length > 0 && (
                      <Badge className="ml-auto bg-red-500">{notifications.length}</Badge>
                    )}
                  </Button>
                </Link>
              </div>
            </SheetContent>
          </Sheet>
          
          {/* Title */}
          <div className="text-center">
            <h1 className="text-lg font-bold text-slate-800">
              {isToday(selectedDate) ? 'Today' : format(selectedDate, 'MMM d')}
            </h1>
            <p className="text-sm text-slate-500">{format(selectedDate, 'EEEE')}</p>
          </div>
          
          {/* Profile */}
          <Link to={createPageUrl('Profile')}>
            <Button variant="ghost" size="icon" className="rounded-xl relative">
              <User className="w-6 h-6 text-slate-700" />
              {notifications.length > 0 && (
                <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                  {notifications.length}
                </span>
              )}
            </Button>
          </Link>
        </div>
      </div>
      
      {/* Daily Summary */}
      {isToday(selectedDate) && totalToday > 0 && (
        <div className="px-4 pt-4">
          <div className="bg-emerald-500 text-white p-5 rounded-2xl shadow-lg shadow-emerald-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-emerald-100 text-sm">Today's Progress</p>
                <p className="text-2xl font-bold mt-1">
                  {takenCount} of {totalToday} medicines
                </p>
              </div>
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center">
                <span className="text-2xl font-bold">
                  {Math.round((takenCount / totalToday) * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Test Alarm Button - for demo purposes */}
      {groupedMedications.pending?.length > 0 && (
        <div className="px-4 pt-4">
          <Button
            onClick={() => setAlarmMedication(groupedMedications.pending[0])}
            variant="outline"
            className="w-full h-12 rounded-xl border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
          >
            <Volume2 className="w-5 h-5 mr-2" />
            Test Alarm (tap to trigger)
          </Button>
        </div>
      )}
      
      {/* Calendar Toggle */}
      <div className="px-4 pt-4">
        <Button
          variant="outline"
          onClick={() => setShowCalendar(!showCalendar)}
          className="w-full h-12 rounded-xl border-slate-200 justify-between"
        >
          <span className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-500" />
            {format(selectedDate, 'MMMM d, yyyy')}
          </span>
          <ChevronRight className={`w-5 h-5 transition-transform ${showCalendar ? 'rotate-90' : ''}`} />
        </Button>
        
        {showCalendar && (
          <div className="mt-4">
            <MiniCalendar
              selectedDate={selectedDate}
              onDateSelect={(date) => {
                setSelectedDate(date);
                setShowCalendar(false);
              }}
              currentMonth={currentMonth}
              onMonthChange={(delta) => setCurrentMonth(addMonths(currentMonth, delta))}
              medicationsMap={medicationsMap}
              weeklyMedicationDays={weeklyMedicationDays}
            />
          </div>
        )}
      </div>
      
      {/* Medications List */}
      <div className="px-4 pt-6 space-y-6">
        {/* Pending Medications */}
        {groupedMedications.pending?.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-500" />
              Upcoming
            </h3>
            <div className="space-y-3">
              {groupedMedications.pending.map(med => (
                <MedicationCard
                  key={med.id}
                  medication={med}
                  onClick={() => setAlarmMedication(med)}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Taken Medications */}
        {groupedMedications.taken?.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
              Taken
            </h3>
            <div className="space-y-3 opacity-60">
              {groupedMedications.taken.map(med => (
                <MedicationCard
                  key={med.id}
                  medication={med}
                  onClick={() => {
                    setEditMedication(med);
                    setShowAddModal(true);
                  }}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Missed Medications */}
        {groupedMedications.missed?.length > 0 && (
          <div>
            <h3 className="text-lg font-semibold text-slate-800 mb-3 flex items-center gap-2">
              <XCircle className="w-5 h-5 text-red-500" />
              Missed
            </h3>
            <div className="space-y-3">
              {groupedMedications.missed.map(med => (
                <MedicationCard
                  key={med.id}
                  medication={med}
                  onClick={() => setAlarmMedication(med)}
                />
              ))}
            </div>
          </div>
        )}
        
        {/* Empty State */}
        {todayMedications.length === 0 && (
          <div className="text-center py-16">
            <div className="w-24 h-24 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Pill className="w-12 h-12 text-slate-300" />
            </div>
            <h3 className="text-xl font-semibold text-slate-700 mb-2">No medications</h3>
            <p className="text-slate-500 mb-6">
              {isToday(selectedDate) 
                ? "Tap the + button to add your first medication"
                : "No medications scheduled for this day"}
            </p>
          </div>
        )}
      </div>
      
      {/* Add Button */}
      <Button
        onClick={() => {
          setEditMedication(null);
          setShowAddModal(true);
        }}
        className="fixed bottom-8 left-1/2 -translate-x-1/2 w-16 h-16 rounded-full bg-emerald-500 hover:bg-emerald-600 shadow-xl shadow-emerald-200 z-40"
        size="icon"
      >
        <Plus className="w-8 h-8" />
      </Button>
      
      {/* Emergency Button */}
      <EmergencyButton
        guardianMobile={profile?.guardian_mobile}
        guardianName={profile?.guardian_name}
        patientName={profile?.name}
        onSendAlert={handleEmergencyAlert}
      />
      
      {/* Add/Edit Medication Modal */}
      <AddMedicationModal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditMedication(null);
        }}
        onSave={saveMedication}
        editMedication={editMedication}
      />
      
      {/* Alarm Modal */}
      <AlarmModal
        isOpen={!!alarmMedication}
        onClose={() => setAlarmMedication(null)}
        medication={alarmMedication}
        onTaken={() => handleMedicationTaken(alarmMedication)}
        onMissed={() => handleMedicationMissed(alarmMedication)}
        language={profile?.language}
      />
    </div>
  );
}