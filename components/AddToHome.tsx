import React, { useState, useEffect } from 'react';
import { X, Share, Smartphone } from 'lucide-react';

const AddToHome: React.FC = () => {
  const [show, setShow] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    // Check if running in standalone mode (already installed)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone;
    
    // Check if it's an iOS device
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
    setIsIOS(ios);

    // Show prompt if not installed and hasn't been dismissed recently
    const dismissed = localStorage.getItem('addToHomeDismissed');
    if (!isStandalone && !dismissed) {
      // Show after a short delay
      const timer = setTimeout(() => setShow(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('addToHomeDismissed', 'true');
  };

  if (!show) return null;

  return (
    <div className="relative bg-orange-100 border-b border-orange-200 print:hidden animate-in slide-in-from-top duration-500">
      <div className="max-w-3xl mx-auto p-3 flex items-start gap-3">
        <div className="bg-white p-2 rounded-xl text-orange-500 shadow-sm shrink-0">
          <Smartphone size={20} />
        </div>
        <div className="flex-1 pt-0.5">
          <h3 className="font-bold text-slate-800 text-sm">Add to Home Screen | 加至主畫面</h3>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            {isIOS 
              ? <span>點擊 <Share className="inline w-3 h-3 mx-0.5" /> 然後選擇 <b>「加入主畫面」</b> 以便下次使用！</span>
              : <span>點擊選單 <span className="font-bold">⋮</span> 然後選擇 <b>「安裝應用程式」</b> 以便離線使用。</span>
            }
          </p>
        </div>
        <button 
          onClick={handleDismiss} 
          className="text-slate-400 hover:text-slate-600 p-1 shrink-0"
          aria-label="Dismiss"
        >
          <X size={18} />
        </button>
      </div>
    </div>
  );
};

export default AddToHome;