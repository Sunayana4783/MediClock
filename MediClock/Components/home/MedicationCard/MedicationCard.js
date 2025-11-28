import React from 'react';
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Pill, Clock, AlertTriangle, Camera } from 'lucide-react';
import { format } from 'date-fns';

export default function MedicationCard({ medication, onClick }) {
  const isWeekly = medication.frequency === 'weekly';
  const isCritical = medication.is_critical;
  
  return (
    <Card 
      onClick={() => onClick?.(medication)}
      className={`p-5 cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border-l-4 ${
        isCritical ? 'border-l-red-500 bg-red-50/30' : 
        isWeekly ? 'border-l-purple-500 bg-purple-50/30' : 
        'border-l-emerald-500 bg-white'
      }`}
    >
      <div className="flex items-start gap-4">
        {/* Medicine Photo or Icon */}
        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0 ${
          isCritical ? 'bg-red-100' : isWeekly ? 'bg-purple-100' : 'bg-emerald-100'
        }`}>
          {medication.photo_url ? (
            <img 
              src={medication.photo_url} 
              alt={medication.name}
              className="w-full h-full object-cover rounded-2xl"
            />
          ) : (
            <Pill className={`w-8 h-8 ${
              isCritical ? 'text-red-600' : isWeekly ? 'text-purple-600' : 'text-emerald-600'
            }`} />
          )}
        </div>
        
        {/* Medicine Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-lg font-semibold text-slate-800 truncate">
              {medication.name}
            </h3>
            <div className="flex gap-1 flex-shrink-0">
              {isCritical && (
                <Badge className="bg-red-100 text-red-700 text-xs">
                  <AlertTriangle className="w-3 h-3 mr-1" />
                  Critical
                </Badge>
              )}
              {isWeekly && (
                <Badge className="bg-purple-100 text-purple-700 text-xs">
                  Weekly
                </Badge>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-2 mt-2 text-slate-600">
            <Clock className="w-4 h-4" />
            <span className="text-base font-medium">{medication.time}</span>
          </div>
          
          <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
            <span className="bg-slate-100 px-3 py-1 rounded-full">
              {medication.quantity} tablet{medication.quantity > 1 ? 's' : ''}
            </span>
            {medication.dosage && (
              <span className="bg-slate-100 px-3 py-1 rounded-full">
                {medication.dosage}
              </span>
            )}
          </div>
          
          {medication.tablets_available !== undefined && medication.tablets_available <= 10 && (
            <div className="mt-3 flex items-center gap-2 text-amber-600 bg-amber-50 px-3 py-2 rounded-lg">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-sm font-medium">
                Only {medication.tablets_available} tablets left
              </span>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}