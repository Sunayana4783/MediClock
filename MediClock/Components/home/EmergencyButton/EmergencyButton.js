import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { AlertTriangle, Phone, MapPin, Loader2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";

export default function EmergencyButton({ guardianMobile, guardianName, patientName, onSendAlert }) {
  const [showConfirm, setShowConfirm] = useState(false);
  const [sending, setSending] = useState(false);
  
  const handleEmergency = async () => {
    setSending(true);
    
    try {
      // Get location if available
      let location = null;
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
          });
          location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude
          };
        } catch (e) {
          console.log('Location not available');
        }
      }
      
      await onSendAlert?.(location);
      toast.success('Emergency alert sent to guardian!');
    } catch (error) {
      toast.error('Failed to send alert. Please call your guardian directly.');
    } finally {
      setSending(false);
      setShowConfirm(false);
    }
  };
  
  return (
    <>
      <Button
        onClick={() => setShowConfirm(true)}
        className="fixed bottom-24 right-4 w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 shadow-lg shadow-red-200 z-40"
        size="icon"
      >
        <AlertTriangle className="w-8 h-8 text-white" />
      </Button>
      
      <AlertDialog open={showConfirm} onOpenChange={setShowConfirm}>
        <AlertDialogContent className="rounded-3xl max-w-sm">
          <AlertDialogHeader className="text-center">
            <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-10 h-10 text-red-600" />
            </div>
            <AlertDialogTitle className="text-2xl">Send Emergency Alert?</AlertDialogTitle>
            <AlertDialogDescription className="text-base">
              This will immediately notify {guardianName || 'your guardian'} that you need help.
              {guardianMobile && (
                <span className="block mt-2 font-medium text-slate-700">
                  <Phone className="w-4 h-4 inline mr-1" />
                  {guardianMobile}
                </span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-2 sm:flex-col">
            <AlertDialogAction
              onClick={handleEmergency}
              disabled={sending}
              className="w-full h-14 bg-red-500 hover:bg-red-600 text-lg rounded-xl"
            >
              {sending ? (
                <Loader2 className="w-5 h-5 animate-spin mr-2" />
              ) : (
                <AlertTriangle className="w-5 h-5 mr-2" />
              )}
              {sending ? 'Sending...' : 'Yes, Send Alert'}
            </AlertDialogAction>
            <AlertDialogCancel className="w-full h-14 text-lg rounded-xl mt-0">
              Cancel
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}