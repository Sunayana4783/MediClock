import React, { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { Link, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  ChevronLeft, User, Mail, Phone, Calendar, 
  Globe, LogOut, Save, Loader2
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

export default function Profile() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    guardian_name: '',
    guardian_mobile: '',
    language: 'english',
    breakfast_time: '08:00',
    lunch_time: '13:00',
    dinner_time: '20:00'
  });
  
  useEffect(() => {
    const loadData = async () => {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
      
      const profiles = await base44.entities.UserProfile.filter({ user_id: currentUser.email });
      if (profiles.length > 0) {
        const p = profiles[0];
        setProfile(p);
        setFormData({
          name: p.name || '',
          age: p.age || '',
          gender: p.gender || '',
          guardian_name: p.guardian_name || '',
          guardian_mobile: p.guardian_mobile || '',
          language: p.language || 'english',
          breakfast_time: p.breakfast_time || '08:00',
          lunch_time: p.lunch_time || '13:00',
          dinner_time: p.dinner_time || '20:00'
        });
      }
      setLoading(false);
    };
    loadData();
  }, []);
  
  const handleSave = async () => {
    setSaving(true);
    try {
      await base44.entities.UserProfile.update(profile.id, {
        ...formData,
        age: formData.age ? parseInt(formData.age) : null
      });
      toast.success('Profile updated successfully!');
    } catch (error) {
      toast.error('Failed to update profile');
    } finally {
      setSaving(false);
    }
  };
  
  const handleLogout = () => {
    base44.auth.logout();
  };
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-8 h-8 animate-spin text-emerald-500" />
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-slate-50 pb-8">
      {/* Header */}
      <div className="bg-emerald-500 text-white p-6 pt-12 pb-24 rounded-b-[40px]">
        <div className="flex items-center gap-4 mb-8">
          <Link to={createPageUrl('Home')}>
            <Button variant="ghost" size="icon" className="text-white hover:bg-white/20 rounded-xl">
              <ChevronLeft className="w-6 h-6" />
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">My Account</h1>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 bg-white/20 rounded-2xl flex items-center justify-center">
            <User className="w-10 h-10" />
          </div>
          <div>
            <h2 className="text-xl font-semibold">{formData.name || 'User'}</h2>
            <p className="text-emerald-100 flex items-center gap-2 mt-1">
              <Mail className="w-4 h-4" />
              {user?.email}
            </p>
          </div>
        </div>
      </div>
      
      {/* Form */}
      <div className="px-4 -mt-16">
        <div className="bg-white rounded-3xl shadow-xl p-6 space-y-6">
          <div className="space-y-2">
            <Label className="text-base font-medium">Full Name</Label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="h-14 pl-12 text-lg rounded-xl border-slate-200"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-base font-medium">Age</Label>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <Input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData(prev => ({ ...prev, age: e.target.value }))}
                  className="h-14 pl-12 text-lg rounded-xl border-slate-200"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-base font-medium">Gender</Label>
              <Select
                value={formData.gender}
                onValueChange={(value) => setFormData(prev => ({ ...prev, gender: value }))}
              >
                <SelectTrigger className="h-14 text-lg rounded-xl border-slate-200">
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
          
          <div className="space-y-2">
            <Label className="text-base font-medium">Guardian's Name</Label>
            <Input
              value={formData.guardian_name}
              onChange={(e) => setFormData(prev => ({ ...prev, guardian_name: e.target.value }))}
              className="h-14 text-lg rounded-xl border-slate-200"
            />
          </div>
          
          <div className="space-y-2">
            <Label className="text-base font-medium">Guardian's Mobile</Label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                type="tel"
                value={formData.guardian_mobile}
                onChange={(e) => setFormData(prev => ({ ...prev, guardian_mobile: e.target.value }))}
                className="h-14 pl-12 text-lg rounded-xl border-slate-200"
              />
            </div>
          </div>
          
          <div className="space-y-2">
            <Label className="text-base font-medium flex items-center gap-2">
              <Globe className="w-4 h-4" />
              Preferred Language
            </Label>
            <Select
              value={formData.language}
              onValueChange={(value) => setFormData(prev => ({ ...prev, language: value }))}
            >
              <SelectTrigger className="h-14 text-lg rounded-xl border-slate-200">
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
          
          {/* Meal Times */}
          <div className="pt-4 border-t border-slate-100">
            <Label className="text-base font-medium mb-4 block">Meal Times</Label>
            <div className="space-y-3">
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
          
          {/* Save Button */}
          <Button
            onClick={handleSave}
            disabled={saving}
            className="w-full h-14 text-lg font-semibold bg-emerald-500 hover:bg-emerald-600 rounded-xl"
          >
            {saving ? (
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
            ) : (
              <Save className="w-5 h-5 mr-2" />
            )}
            Save Changes
          </Button>
          
          {/* Sign Out */}
          <Button
            variant="outline"
            onClick={handleLogout}
            className="w-full h-14 text-lg font-semibold text-red-500 border-red-200 hover:bg-red-50 rounded-xl"
          >
            <LogOut className="w-5 h-5 mr-2" />
            Sign Out
          </Button>
        </div>
      </div>
    </div>
  );
}