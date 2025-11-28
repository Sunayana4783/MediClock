import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Home, Clock, Bell, User } from 'lucide-react';
import { cn } from "@/lib/utils";
import { Toaster } from "@/components/ui/sonner";

const navItems = [
  { name: 'Home', icon: Home, page: 'Home' },
  { name: 'History', icon: Clock, page: 'History' },
  { name: 'Alerts', icon: Bell, page: 'Notifications' },
  { name: 'Profile', icon: User, page: 'Profile' }
];

export default function Layout({ children, currentPageName }) {
  const hideNav = ['Onboarding'].includes(currentPageName);
  
  return (
    <div className="min-h-screen bg-slate-50">
      <style>{`
        :root {
          --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        * {
          -webkit-tap-highlight-color: transparent;
        }
        
        body {
          font-family: var(--font-sans);
          -webkit-font-smoothing: antialiased;
        }
        
        /* Elder-friendly touch targets */
        button, a, input, select {
          min-height: 44px;
        }
        
        /* Smooth scrolling */
        html {
          scroll-behavior: smooth;
        }
        
        /* Hide scrollbar but keep functionality */
        ::-webkit-scrollbar {
          width: 0;
          height: 0;
        }
      `}</style>
      
      <Toaster position="top-center" richColors />
      
      <main className={cn(!hideNav && "pb-20")}>
        {children}
      </main>
      
      {/* Bottom Navigation */}
      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 z-50 safe-area-inset-bottom">
          <div className="flex items-center justify-around h-20 max-w-md mx-auto px-4">
            {navItems.map(item => {
              const isActive = currentPageName === item.page;
              const Icon = item.icon;
              
              return (
                <Link
                  key={item.name}
                  to={createPageUrl(item.page)}
                  className={cn(
                    "flex flex-col items-center justify-center w-16 h-16 rounded-2xl transition-all",
                    isActive 
                      ? "bg-emerald-50 text-emerald-600" 
                      : "text-slate-400 hover:text-slate-600"
                  )}
                >
                  <Icon className={cn("w-6 h-6 mb-1", isActive && "text-emerald-500")} />
                  <span className={cn(
                    "text-xs font-medium",
                    isActive && "text-emerald-600"
                  )}>
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}