import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  History, 
  Save, 
  RotateCcw, 
  PenTool, 
  Trash2,
  Camera,
  Loader2,
  Sparkles,
  Wand2,
  X,
  ScanLine
} from 'lucide-react';
import { GoogleGenAI, Type } from "@google/genai";
import html2canvas from 'html2canvas';

import { ChequeState, ChequeRecord } from './types';
import ChequePreview from './components/ChequePreview';
import AddToHome from './components/AddToHome';

// Helper to get formatted date string YYYY-MM-DD
const getTodayDate = () => new Date().toISOString().split('T')[0];

// Helper to compress image before uploading to AI
const compressImage = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const MAX_WIDTH = 1024; // Resize to max 1024px width for speed
        
        let width = img.width;
        let height = img.height;

        if (width > MAX_WIDTH) {
          height = Math.round((height * MAX_WIDTH) / width);
          width = MAX_WIDTH;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          // Compress to JPEG at 0.6 quality
          resolve(canvas.toDataURL('image/jpeg', 0.6));
        } else {
          resolve(event.target?.result as string); // Fallback
        }
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
};

const App: React.FC = () => {
  // State
  const [form, setForm] = useState<ChequeState>({
    payee: '',
    amount: '',
    date: getTodayDate(),
    isCrossed: true, // Always Crossed
    isBearer: false, // Always Not Bearer
    language: 'ZH',
    payeeZH: '',
    payeeEN: ''
  });

  const [history, setHistory] = useState<ChequeRecord[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [showGuide, setShowGuide] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load History and Guide State on Mount
  useEffect(() => {
    const saved = localStorage.getItem('cheque_history');
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (e) {
        console.error("Failed to load history", e);
      }
    } else {
      // Mock Data for first time users
      const mockHistory: ChequeRecord[] = [
        {
          id: 'mock-1',
          payee: 'The Hong Kong Electric Co., Ltd.',
          payeeZH: '香港電燈有限公司',
          payeeEN: 'The Hong Kong Electric Co., Ltd.',
          amount: 1250.50,
          date: getTodayDate(),
          currency: 'HKD'
        },
        {
          id: 'mock-2',
          payee: 'ABC Primary School',
          payeeZH: 'ABC 小學',
          payeeEN: 'ABC Primary School',
          amount: 450.00,
          date: getTodayDate(),
          currency: 'HKD'
        },
        {
          id: 'mock-3',
          payee: 'Good Management Ltd',
          payeeZH: '好管理有限公司',
          payeeEN: 'Good Management Ltd',
          amount: 3888.00,
          date: getTodayDate(),
          currency: 'HKD'
        }
      ];
      setHistory(mockHistory);
      // Explicitly save mock data so it persists until user deletes it
      localStorage.setItem('cheque_history', JSON.stringify(mockHistory));
    }

    if (localStorage.getItem('guide_dismissed')) {
      setShowGuide(false);
    }
  }, []);

  // Handlers
  const handleDismissGuide = () => {
    setShowGuide(false);
    localStorage.setItem('guide_dismissed', 'true');
  };

  const handleChange = (field: keyof ChequeState, value: any) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handleLanguageChange = (newLang: 'ZH' | 'EN') => {
    setForm(prev => {
      // 1. Save current input to the specific language slot before switching
      const updated = { ...prev };
      if (prev.language === 'ZH') {
        updated.payeeZH = prev.payee;
      } else {
        updated.payeeEN = prev.payee;
      }
      
      // 2. Switch language
      updated.language = newLang;
      
      // 3. Load new language value if available
      // If the target language slot has a value, use it. 
      // Otherwise, keep the current payee name displayed (better than clearing it).
      if (newLang === 'ZH' && updated.payeeZH) {
        updated.payee = updated.payeeZH;
      } else if (newLang === 'EN' && updated.payeeEN) {
        updated.payee = updated.payeeEN;
      }
      
      return updated;
    });
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Only allow numbers and one decimal point
    const val = e.target.value;
    if (/^\d*\.?\d{0,2}$/.test(val)) {
        handleChange('amount', val);
    }
  };

  const generateImage = async () => {
    const element = document.getElementById('cheque-preview-container');
    if (!element) return;
    
    try {
      const canvas = await html2canvas(element, { 
        scale: 2, 
        useCORS: true,
        backgroundColor: '#ffffff'
      });
      
      const data = canvas.toDataURL('image/jpeg', 0.9);
      const link = document.createElement('a');
      link.href = data;
      link.download = `cheque-${form.payee || 'draft'}-${Date.now()}.jpg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Screenshot failed", err);
    }
  };

  const saveRecordAndDownload = useCallback(async () => {
    if (!form.payee || !form.amount) {
        alert("Please enter Payee and Amount first. 請先輸入收款人和金額。");
        return;
    }

    // 1. Save to History
    const newRecord: ChequeRecord = {
      id: Date.now().toString(),
      payee: form.payee,
      amount: parseFloat(form.amount),
      date: getTodayDate(),
      currency: 'HKD',
      // Save bilingual info if available
      payeeZH: form.payeeZH,
      payeeEN: form.payeeEN
    };

    const updatedHistory = [newRecord, ...history].slice(0, 20); 
    setHistory(updatedHistory);
    localStorage.setItem('cheque_history', JSON.stringify(updatedHistory));

    // 2. Download Image
    await generateImage();

  }, [form, history]);

  const loadRecord = (record: ChequeRecord) => {
    setForm(prev => ({
      ...prev,
      payee: record.payee,
      // Restore bilingual info if available
      payeeZH: record.payeeZH || '',
      payeeEN: record.payeeEN || '',
      amount: record.amount.toString(),
      date: getTodayDate()
    }));
    setShowHistory(false);
  };

  const deleteRecord = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = history.filter(h => h.id !== id);
    setHistory(updated);
    localStorage.setItem('cheque_history', JSON.stringify(updated));
  };

  const resetForm = () => {
    setForm({
      payee: '',
      amount: '',
      date: getTodayDate(),
      isCrossed: true,
      isBearer: false,
      language: 'ZH',
      payeeZH: '',
      payeeEN: ''
    });
  };

  // AI Scan Logic
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsScanning(true);
    try {
      // Compress image first to speed up transmission
      const compressedBase64 = await compressImage(file);
      const base64Content = compressedBase64.split(',')[1];
      const mimeType = 'image/jpeg'; 

      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: {
          parts: [
            { inlineData: { mimeType: mimeType, data: base64Content } },
            { text: `Identify the 'Payable to' / 'Payee' name and the total 'Amount' from this document.
                     Look for both Chinese and English names for the payee if available.
                     Return JSON with keys: 
                     - "payee_zh" (string, Chinese name if found, else empty)
                     - "payee_en" (string, English name if found, else empty)
                     - "amount" (number)` }
          ]
        },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
             type: Type.OBJECT,
             properties: {
               payee_zh: { type: Type.STRING },
               payee_en: { type: Type.STRING },
               amount: { type: Type.NUMBER }
             }
          }
        }
      });

      const text = response.text;
      if (text) {
        const data = JSON.parse(text);
        
        setForm(prev => {
          const newState = { ...prev };
          if (data.amount) newState.amount = data.amount.toString();
          
          // Store both names
          newState.payeeZH = data.payee_zh || '';
          newState.payeeEN = data.payee_en || '';
          
          // Determine which to display based on current language
          // If current lang is ZH, prefer ZH name. If ZH missing, fallback to EN.
          // If current lang is EN, prefer EN name. If EN missing, fallback to ZH.
          if (prev.language === 'ZH') {
             newState.payee = newState.payeeZH || newState.payeeEN || '';
          } else {
             newState.payee = newState.payeeEN || newState.payeeZH || '';
          }
          
          return newState;
        });
      }
      setIsScanning(false);
    } catch (err) {
      console.error("AI Scan Error", err);
      alert("AI Scan failed. Please try again.");
      setIsScanning(false);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen pb-10 font-cute">
      <AddToHome />

      {/* Header */}
      <header className="bg-white sticky top-0 z-30 shadow-sm border-b border-orange-100">
        <div className="max-w-3xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-red-600 text-white p-2 rounded-xl shadow-red-200">
              <PenTool size={20} />
            </div>
            <h1 className="text-xl font-bold text-slate-800 tracking-tight">
              開票啦 <span className="text-red-600">OPEN CHECK</span>
            </h1>
          </div>
          
          <div className="flex items-center gap-2">
            {/* AI Camera Button */}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="p-2 bg-orange-100 text-orange-600 rounded-full hover:bg-orange-200 transition-colors flex items-center gap-1 px-3"
              disabled={isScanning}
            >
               {isScanning ? <Loader2 size={20} className="animate-spin" /> : <Camera size={20} />}
               <span className="text-xs font-bold hidden sm:inline">Scan Bill</span>
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              className="hidden" 
              accept="image/*" 
              capture="environment"
              onChange={handleFileUpload} 
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-3xl mx-auto px-4 pt-6">

        {/* Quick Guide for New Users */}
        {showGuide && (
          <div className="bg-white rounded-2xl border border-orange-200 shadow-md p-4 mb-6 relative overflow-hidden animate-in fade-in duration-500">
            <button 
              onClick={handleDismissGuide}
              className="absolute top-2 right-2 text-slate-300 hover:text-slate-500 p-1"
            >
              <X size={16} />
            </button>
            
            <h2 className="font-bold text-slate-800 mb-4 text-sm flex items-center gap-2">
              <Sparkles size={16} className="text-orange-400 fill-orange-400"/> 
              Quick Start / 新手教學
            </h2>
            
            <div className="grid grid-cols-3 gap-3">
              {/* Step 1 */}
              <div className="flex flex-col items-center text-center">
                <div className="w-10 h-10 bg-orange-50 rounded-full flex items-center justify-center text-orange-500 mb-2">
                  <ScanLine size={20} />
                </div>
                <div className="text-xs font-bold text-slate-700">1. Scan Bill</div>
                <div className="text-[10px] text-slate-400">拍下帳單自動識別</div>
              </div>

              {/* Step 2 */}
              <div className="flex flex-col items-center text-center">
                 <div className="w-10 h-10 bg-purple-50 rounded-full flex items-center justify-center text-purple-500 mb-2">
                  <Wand2 size={20} />
                </div>
                <div className="text-xs font-bold text-slate-700">2. AI Auto-Fill</div>
                <div className="text-[10px] text-slate-400">AI 自動填寫支票</div>
              </div>

              {/* Step 3 */}
              <div className="flex flex-col items-center text-center">
                 <div className="w-10 h-10 bg-green-50 rounded-full flex items-center justify-center text-green-500 mb-2">
                  <PenTool size={20} />
                </div>
                <div className="text-xs font-bold text-slate-700">3. Copy It</div>
                <div className="text-[10px] text-slate-400">照抄預覽即可</div>
              </div>
            </div>
          </div>
        )}
        
        {/* Check Book History Dropdown */}
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 mb-6 overflow-hidden">
          <div 
             className="px-4 py-3 bg-orange-50/50 flex justify-between items-center cursor-pointer"
             onClick={() => setShowHistory(!showHistory)}
          >
            <div className="flex items-center gap-2 text-slate-600">
              <History size={18} />
              <span className="font-bold text-sm">Check Book History 支票記錄</span>
            </div>
            <span className="text-xs bg-orange-200 text-orange-800 px-2 py-0.5 rounded-full font-bold">{history.length}</span>
          </div>

          {/* Collapsible Content */}
          {(showHistory || history.length > 0) && (
            <div className={`transition-all duration-300 ${showHistory ? 'max-h-96 overflow-y-auto' : 'max-h-24 overflow-hidden'}`}>
               {history.length === 0 ? (
                  <p className="text-center text-slate-400 py-4 text-sm">No records yet. 暫無記錄。</p>
               ) : (
                  <div className="divide-y divide-orange-50">
                    {history.map((rec, idx) => (
                       <div key={rec.id} className="p-3 flex justify-between items-center hover:bg-orange-50 transition-colors">
                          <div className="flex-1 min-w-0" onClick={() => loadRecord(rec)}>
                             <div className="font-bold text-slate-800 truncate">{rec.payee}</div>
                             <div className="text-xs text-slate-500 flex gap-2">
                               <span>HK${rec.amount.toLocaleString()}</span>
                               <span className="text-slate-300">•</span>
                               <span>{rec.date}</span>
                             </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => loadRecord(rec)}
                              className="text-xs bg-indigo-50 text-indigo-600 px-2 py-1.5 rounded-lg font-bold hover:bg-indigo-100 whitespace-nowrap"
                            >
                              Reuse Merchant
                            </button>
                            {showHistory && (
                              <button onClick={(e) => deleteRecord(rec.id, e)} className="text-slate-300 hover:text-red-400 p-1">
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                       </div>
                    ))}
                  </div>
               )}
            </div>
          )}
          
          {/* Show "See more" if collapsed and has history */}
          {!showHistory && history.length > 1 && (
             <div 
               onClick={() => setShowHistory(true)}
               className="text-center py-2 text-xs text-slate-400 hover:text-orange-500 cursor-pointer border-t border-orange-50"
             >
               View all {history.length} records
             </div>
          )}
        </div>

        {/* Input Form */}
        <div className="bg-white rounded-3xl shadow-xl shadow-orange-100/50 p-6 space-y-6 border border-white relative overflow-hidden">
          {/* Decoration */}
          <div className="absolute top-0 right-0 w-20 h-20 bg-orange-100 rounded-bl-full -mr-10 -mt-10 opacity-50 pointer-events-none"></div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 ml-1 uppercase tracking-wider">Amount (HKD) 金額</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-slate-300">$</span>
              <input
                type="text"
                inputMode="decimal"
                value={form.amount}
                onChange={handleAmountChange}
                placeholder="0.00"
                className="w-full pl-10 pr-4 py-4 text-3xl font-bold text-slate-800 bg-slate-50 border-2 border-transparent focus:border-red-400 focus:bg-white rounded-2xl outline-none transition-all placeholder:text-slate-200"
              />
            </div>
          </div>

          {/* Payee Input */}
          <div>
            <label className="block text-xs font-bold text-slate-400 mb-1 ml-1 uppercase tracking-wider">Payee Name 祈付</label>
            <input
              type="text"
              value={form.payee}
              onChange={(e) => handleChange('payee', e.target.value)}
              placeholder="e.g. ABC Primary School"
              className="w-full px-4 py-3 text-lg font-medium text-slate-800 bg-slate-50 border-2 border-transparent focus:border-red-400 focus:bg-white rounded-2xl outline-none transition-all"
            />
          </div>

          {/* Language Switcher */}
          <div className="flex flex-col gap-4">
             <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex bg-slate-100 rounded-xl p-1">
                  <button 
                    onClick={() => handleLanguageChange('ZH')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${form.language === 'ZH' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-400'}`}
                  >
                    中文
                  </button>
                  <button 
                    onClick={() => handleLanguageChange('EN')}
                    className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${form.language === 'EN' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-400'}`}
                  >
                    ENG
                  </button>
                </div>
                {/* Note: Checkboxes for Crossed/Bearer removed as requested */}
             </div>
          </div>
        </div>

        {/* Live Preview Header */}
        <div className="mt-8 mb-2 px-2 flex justify-between items-end">
          <h3 className="text-lg font-bold text-slate-400">PREVIEW 預覽</h3>
          <div className="text-xs text-slate-300 font-medium">
            {getTodayDate()}
          </div>
        </div>

        {/* The Cheque Component */}
        <ChequePreview data={form} />

        {/* Action Bar */}
        <div className="sticky bottom-6 z-20 mt-8">
          <div className="bg-slate-900/95 backdrop-blur-md text-white p-2 rounded-[2rem] shadow-2xl flex items-center justify-between max-w-xs mx-auto border border-white/10">
            
            <button 
              onClick={resetForm}
              className="p-4 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
              aria-label="Reset"
            >
              <RotateCcw size={20} />
            </button>

            <div className="h-8 w-px bg-white/20"></div>

            <button 
              onClick={saveRecordAndDownload}
              className="flex items-center justify-center gap-2 px-6 py-2 group w-full"
            >
              <Save size={20} className="text-orange-400 group-active:scale-90 transition-transform" />
              <div className="flex flex-col items-start leading-none">
                <span className="font-bold text-sm">Save & DL</span>
                <span className="text-[10px] text-slate-400">儲存及下載</span>
              </div>
            </button>

          </div>
        </div>

        <div className="h-8"></div>
      </main>
    </div>
  );
};

export default App;