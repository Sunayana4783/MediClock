import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Heart, User, Users, Phone, Clock, Globe, 
  ChevronRight, ChevronLeft, Loader2, Pill
} from 'lucide-react';
import { toast } from "sonner";

const languages = [
  { value: 'english', label: 'English' },
  { value: 'hindi', label: 'हिन्दी (Hindi)' },
  { value: 'tamil', label: 'தமிழ் (Tamil)' },
  { value: 'telugu', label: 'తెలుగు (Telugu)' },
  { value: 'kannada', label: 'ಕನ್ನಡ (Kannada)' },
  { value: 'malayalam', label: 'മലയാളം (Malayalam)' },
  { value: 'bengali', label: 'বাংলা (Bengali)' },
  { value: 'marathi', label: 'मराठी (Marathi)' },
  { value: 'gujarati', label: 'ગુજરાતી (Gujarati)' }
];

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  
  const [formData, setFormData] = useState({
    role: '',
    name: '',
    age: '',
    gender: '',
    guardian_mobile: '',
    guardian_name: '',
    language: 'english',
    breakfast_time: '08:00',
    lunch_time: '13:00',
    dinner_time: '20:00'
  });
  
  useEffect(() => {
    const loadUser = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      // Check if this user already has a profile - if yes, redirect to home
      const existingProfiles = await base44.entities.UserProfile.filter({ user_id: currentUser.email });
      if (existingProfiles.length > 0) {
        navigate(createPageUrl('Home'));
        return;
      }
      
      if (currentUser?.full_name) {
        setFormData(prev => ({ ...prev, name: currentUser.full_name }));
      }
    };
    loadUser();
  }, [navigate]);
  
  const handleNext = () => {
    if (step === 1 && !formData.role) {
      toast.error('Please select your role');
      return;
    }
    if (step === 2) {
      if (!formData.name.trim()) {
        toast.error('Please enter your name');
        return;
      }
      if (formData.role === 'patient' && !formData.guardian_mobile) {
        toast.error("Please enter your guardian's mobile number");
        return;
      }
    }
    setStep(step + 1);
  };
  
  const handleBack = () => {
    setStep(step - 1);
  };
  
  const handleComplete = async () => {
    setSaving(true);
    try {
      await base44.entities.UserProfile.create({
        ...formData,
        user_id: user?.email,
        age: formData.age ? parseInt(formData.age) : null,
        onboarding_complete: true
      });
      
      toast.success('Profile created successfully!');
      navigate(createPageUrl('Home'));
    } catch (error) {
      toast.error('Failed to save profile');
    } finally {
      setSaving(false);
    }
  };
  
  const stepVariants = {
    initial: { opacity: 0, x: 20 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -20 }
  };
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50 flex flex-col">
      {/* Header */}
      <div className="p-6 pt-12 text-center">
        <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
          <Pill className="w-10 h-10 text-emerald-600" />
        </div>
        <h1 className="text-3xl font-bold text-slate-800">MediRemind</h1>
        <p className="text-slate-500 mt-2">Your health companion</p>
      </div>
      
      {/* Progress */}
      <div className="px-8 py-4">
        <div className="flex items-center justify-center gap-2">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-2 rounded-full transition-all ${
                s === step ? 'w-8 bg-emerald-500' :
                s < step ? 'w-8 bg-emerald-300' :
                'w-8 bg-slate-200'
              }`}
            />
          ))}
        </div>
      </div>
      
      {/* Content */}
      <div className="flex-1 px-6 py-8">
        <AnimatePresence mode="wait">
          {/* Step 1: Role Selection */}
          {step === 1 && (
            <motion.div
              key="step1"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="max-w-md mx-auto"
            >
              <h2 className="text-2xl font-bold text-slate-800 mb-2 text-center">
                Welcome! Who are you?
              </h2>
              <p className="text-slate-500 text-center mb-8">
                This helps us personalize your experience
              </p>
              
              <RadioGroup
                value={formData.role}
                onValueChange={(value) => setFormData(prev => ({ ...prev, role: value }))}
                className="space-y-4"
              >
                <label className={`flex items-center gap-4 p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                  formData.role === 'patient' 
                    ? 'border-emerald-500 bg-emerald-50' 
                    : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <RadioGroupItem value="patient" className="sr-only" />
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    formData.role === 'patient' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <User className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">I am the Patient</h3>
                    <p className="text-sm text-slate-500">I'll be taking the medications</p>
                  </div>
                </label>
                
                <label className={`flex items-center gap-4 p-5 rounded-2xl border-2 cursor-pointer transition-all ${
                  formData.role === 'guardian' 
                    ? 'border-emerald-500 bg-emerald-50' 
                    : 'border-slate-200 hover:border-slate-300'
                }`}>
                  <RadioGroupItem value="guardian" className="sr-only" />
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${
                    formData.role === 'guardian' ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-500'
                  }`}>
                    <Users className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-slate-800">I am a Guardian/Caretaker</h3>
                    <p className="text-sm text-slate-500">I'll manage medications for someone</p>
                  </div>
                </label>
              </RadioGroup>
            </motion.div>
          )}
          
          {/* Step 2: Personal Details */}
          {step === 2 && (
            <motion.div
              key="step2"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="max-w-md mx-auto space-y-6"
            >
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">
                  {formData.role === 'patient' ? 'Your Details' : 'Patient Details'}
                </h2>
                <p className="text-slate-500">Help us know you better</p>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-base">Full Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter full name"
                    className="h-14 text-lg rounded-xl"
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-base">Age</Label>
                    <Input
                      type="number"
                      value={formData.age}
                      onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                      placeholder="Age"
                      className="h-14 text-lg rounded-xl"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-base">Gender</Label>
                    <Select
                      value={formData.gender}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, gender: value }))}
                    >
                      <SelectTrigger className="h-14 text-lg rounded-xl">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                {formData.role === 'patient' && (
                  <>
                    <div className="space-y-2">
                      <Label className="text-base">Guardian's Name</Label>
                      <Input
                        value={formData.guardian_name}
                        onChange={(e) => setFormData(prev => ({ ...prev, guardian_name: e.target.value }))}
                        placeholder="Enter guardian's name"
                        className="h-14 text-lg rounded-xl"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-base">Guardian's Mobile *</Label>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                        <Input
                          type="tel"
                          value={formData.guardian_mobile}
                          onChange={(e) => setFormData(prev => ({ ...prev, guardian_mobile: e.target.value }))}
                          placeholder="+91 98765 43210"
                          className="h-14 text-lg rounded-xl pl-12"
                        />
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}
          
          {/* Step 3: Preferences */}
          {step === 3 && (
            <motion.div
              key="step3"
              variants={stepVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="max-w-md mx-auto space-y-6"
            >
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold text-slate-800 mb-2">
                  Preferences
                </h2>
                <p className="text-slate-500">Set your language and meal times</p>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-base flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Preferred Language
                  </Label>
                  <Select
                    value={formData.language}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, language: value }))}
                  >
                    <SelectTrigger className="h-14 text-lg rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {languages.map(lang => (
                        <SelectItem key={lang.value} value={lang.value}>
                          {lang.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="pt-4 border-t border-slate-100">
                  <Label className="text-base flex items-center gap-2 mb-4">
                    <Clock className="w-4 h-4" />
                    Usual Meal Times
                  </Label>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl">
                      <span className="font-medium text-slate-700">Breakfast</span>
                      <Input
                        type="time"
                        value={formData.breakfast_time}
                        onChange={(e) => setFormData(prev => ({ ...prev, breakfast_time: e.target.value }))}
                        className="w-32 h-10 rounded-lg"
                      />
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl">
                      <span className="font-medium text-slate-700">Lunch</span>
                      <Input
                        type="time"
                        value={formData.lunch_time}
                        onChange={(e) => setFormData(prev => ({ ...prev, lunch_time: e.target.value }))}
                        className="w-32 h-10 rounded-lg"
                      />
                    </div>
                    <div className="flex items-center justify-between bg-slate-50 p-4 rounded-xl">
                      <span className="font-medium text-slate-700">Dinner</span>
                      <Input
                        type="time"
                        value={formData.dinner_time}
                        onChange={(e) => setFormData(prev => ({ ...prev, dinner_time: e.target.value }))}
                        className="w-32 h-10 rounded-lg"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {/* Navigation Buttons */}
      <div className="p-6 pb-8 flex gap-4">
        {step > 1 && (
          <Button
            variant="outline"
            onClick={handleBack}
            className="h-14 px-6 rounded-xl text-lg"
          >
            <ChevronLeft className="w-5 h-5 mr-1" />
            Back
          </Button>
        )}
        
        {step < 3 ? (
          <Button
            onClick={handleNext}
            className="flex-1 h-14 rounded-xl text-lg bg-emerald-500 hover:bg-emerald-600"
          >
            Continue
            <ChevronRight className="w-5 h-5 ml-1" />
          </Button>
        ) : (
          <Button
            onClick={handleComplete}
            disabled={saving}
            className="flex-1 h-14 rounded-xl text-lg bg-emerald-500 hover:bg-emerald-600"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Heart className="w-5 h-5 mr-2" />
            )}
            {saving ? 'Setting up...' : "Let's Start!"}
          </Button>
        )}
      </div>
    </div>
  );
}