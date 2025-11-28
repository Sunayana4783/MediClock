import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Pill, Check, X, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'framer-motion';

// Create audio context for reliable alarm
const createAlarmSound = () => {
  try {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    const playBeep = () => {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800;
      oscillator.type = 'sine';
      
      gainNode.gain.setValueAtTime(0.5, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
    };
    
    return { playBeep, audioContext };
  } catch (e) {
    console.log('Audio context not available');
    return null;
  }
};

export default function AlarmModal({ 
  isOpen, 
  onClose, 
  medication, 
  onTaken, 
  onMissed,
  language = 'english'
}) {
  const [timeLeft, setTimeLeft] = useState(15);
  const [isMuted, setIsMuted] = useState(false);
  const alarmIntervalRef = useRef(null);
  const timerIntervalRef = useRef(null);
  const audioRef = useRef(null);
  const hasAutoMissedRef = useRef(false);
  
  const translations = {
    english: {
      timeToTake: "Time to take your medicine!",
      tablets: "tablets",
      yesTook: "YES, I TOOK IT",
      noDidNot: "NO, I DID NOT",
      sayYesNo: "Say 'Yes' or 'No' to respond",
      alarmEnding: "Alarm will end in"
    },
    hindi: {
      timeToTake: "दवाई लेने का समय!",
      tablets: "गोलियाँ",
      yesTook: "हाँ, मैंने ली",
      noDidNot: "नहीं, मैंने नहीं ली",
      sayYesNo: "'हाँ' या 'नहीं' बोलें",
      alarmEnding: "अलार्म समाप्त होगा"
    }
  };
  
  const t = translations[language] || translations.english;
  
  // Stop all sounds
  const stopAlarm = useCallback(() => {
    if (alarmIntervalRef.current) {
      clearInterval(alarmIntervalRef.current);
      alarmIntervalRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
  }, []);
  
  // Handle taken
  const handleTaken = useCallback(() => {
    stopAlarm();
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    onTaken?.();
  }, [stopAlarm, onTaken]);
  
  // Handle missed
  const handleMissed = useCallback(() => {
    stopAlarm();
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    onMissed?.();
  }, [stopAlarm, onMissed]);
  
  // Main alarm effect
  useEffect(() => {
    if (!isOpen) {
      setTimeLeft(15);
      hasAutoMissedRef.current = false;
      stopAlarm();
      return;
    }
    
    hasAutoMissedRef.current = false;
    
    // Try to play HTML5 audio first
    const playAlarmSound = () => {
      if (isMuted) return;
      
      // Create and play audio
      if (!audioRef.current) {
        audioRef.current = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
        audioRef.current.loop = true;
        audioRef.current.volume = 1.0;
      }
      
      audioRef.current.play().catch(() => {
        // Fallback to Web Audio API beeps
        const alarm = createAlarmSound();
        if (alarm) {
          alarmIntervalRef.current = setInterval(() => {
            if (!isMuted) {
              alarm.playBeep();
            }
          }, 600);
        }
      });
    };
    
    // Start alarm sound immediately
    playAlarmSound();
    
    // Countdown timer
    setTimeLeft(15);
    timerIntervalRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          // Time's up - mark as missed
          if (!hasAutoMissedRef.current) {
            hasAutoMissedRef.current = true;
            setTimeout(() => {
              handleMissed();
            }, 100);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    
    return () => {
      stopAlarm();
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
    };
  }, [isOpen, isMuted, stopAlarm, handleMissed]);
  
  // Voice recognition setup
  useEffect(() => {
    if (!isOpen) return;
    
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) return;
    
    let recognition;
    try {
      recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = language === 'hindi' ? 'hi-IN' : 'en-US';
      
      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        console.log('Voice heard:', transcript);
        
        if (transcript.includes('yes') || transcript.includes('हाँ') || transcript.includes('ha') || transcript.includes('haan')) {
          handleTaken();
        } else if (transcript.includes('no') || transcript.includes('नहीं') || transcript.includes('nahi')) {
          handleMissed();
        }
      };
      
      recognition.onerror = (e) => {
        console.log('Voice recognition error:', e.error);
      };
      
      recognition.start();
    } catch (e) {
      console.log('Voice recognition not available');
    }
    
    return () => {
      try {
        recognition?.stop();
      } catch (e) {}
    };
  }, [isOpen, language, handleTaken, handleMissed]);
  
  // Toggle mute
  const toggleMute = () => {
    setIsMuted(prev => {
      const newMuted = !prev;
      if (newMuted) {
        stopAlarm();
      } else if (isOpen && audioRef.current) {
        audioRef.current.play().catch(console.log);
      }
      return newMuted;
    });
  };
  
  if (!medication) return null;
  
  return (
    <Dialog open={isOpen} onOpenChange={() => {}}>
      <DialogContent 
        className="sm:max-w-md p-0 overflow-hidden rounded-3xl border-0 bg-gradient-to-b from-emerald-500 to-emerald-600"
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
      >
        <div className="p-8 text-center text-white">
          {/* Mute button */}
          <button
            onClick={toggleMute}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-5 h-5" />
            ) : (
              <Volume2 className="w-5 h-5 animate-pulse" />
            )}
          </button>
          
          {/* Pulsing pill icon */}
          <motion.div
            animate={{ scale: [1, 1.15, 1] }}
            transition={{ repeat: Infinity, duration: 0.8 }}
            className="w-24 h-24 mx-auto bg-white/20 rounded-full flex items-center justify-center mb-6"
          >
            <Pill className="w-12 h-12" />
          </motion.div>
          
          <h2 className="text-2xl font-bold mb-2">{t.timeToTake}</h2>
          
          <div className="bg-white/20 rounded-2xl p-4 mb-6">
            <h3 className="text-3xl font-bold mb-1">{medication.name}</h3>
            <p className="text-xl opacity-90">
              {medication.quantity} {t.tablets}
            </p>
            {medication.dosage && (
              <p className="text-lg opacity-80">{medication.dosage}</p>
            )}
          </div>
          
          {/* Timer */}
          <div className="mb-4">
            <div className="inline-flex items-center gap-2 bg-white/20 px-4 py-2 rounded-full">
              <span className="text-sm opacity-80">{t.alarmEnding}</span>
              <span className="text-2xl font-bold">{timeLeft}s</span>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="w-full h-2 bg-white/20 rounded-full mb-6 overflow-hidden">
            <motion.div 
              className="h-full bg-white rounded-full"
              initial={{ width: '100%' }}
              animate={{ width: `${(timeLeft / 15) * 100}%` }}
              transition={{ duration: 0.5 }}
            />
          </div>
          
          {/* Voice hint */}
          <p className="text-sm opacity-80 mb-6">{t.sayYesNo}</p>
          
          {/* Action buttons */}
          <div className="space-y-3">
            <Button
              onClick={handleTaken}
              className="w-full h-16 text-lg font-semibold bg-white text-emerald-600 hover:bg-emerald-50 rounded-2xl shadow-lg"
            >
              <Check className="w-6 h-6 mr-2" />
              {t.yesTook}
            </Button>
            
            <Button
              onClick={handleMissed}
              variant="outline"
              className="w-full h-16 text-lg font-semibold bg-transparent border-2 border-white text-white hover:bg-white/10 rounded-2xl"
            >
              <X className="w-6 h-6 mr-2" />
              {t.noDidNot}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}