import React from 'react';
import { ChequeState } from '../types';
import { numberToChineseFinancial, numberToEnglish } from '../utils/converter';

interface Props {
  data: ChequeState;
}

const ChequePreview: React.FC<Props> = ({ data }) => {
  const { payee, amount, date, isCrossed, isBearer, language } = data;
  
  const numAmount = parseFloat(amount) || 0;
  const amountInWords = language === 'ZH' 
    ? numberToChineseFinancial(numAmount) 
    : numberToEnglish(numAmount);

  // Format Date DD-MM-YYYY
  const dateObj = date ? new Date(date) : new Date();
  const day = dateObj.getDate().toString().padStart(2, '0');
  const month = (dateObj.getMonth() + 1).toString().padStart(2, '0');
  const year = dateObj.getFullYear().toString();

  // Thousand separator for digits
  const formattedAmount = numAmount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  // Style for handwriting - using Red as requested
  const handwritingClass = "text-red-700 font-medium font-cute tracking-wide";
  // Cross lines - Red, slightly transparent to look like ink
  const crossLineClass = "bg-red-700 opacity-90";

  return (
    <div className="w-full max-w-3xl mx-auto my-6">
      {/* Cheque Container - Aspect Ratio approx 2.1:1 */}
      <div 
        id="cheque-preview-container"
        className="relative bg-white border-2 border-slate-200 shadow-lg rounded-sm overflow-hidden" 
        style={{ aspectRatio: '210/100', minHeight: '320px' }}
      >
        
        {/* Background Pattern (Subtle) */}
        <div className="absolute inset-0 opacity-10 pointer-events-none" 
             style={{ 
               backgroundImage: 'radial-gradient(#4f46e5 0.5px, transparent 0.5px), radial-gradient(#4f46e5 0.5px, #ffffff 0.5px)',
               backgroundSize: '20px 20px',
               backgroundPosition: '0 0, 10px 10px'
             }}>
        </div>

        {/* Bank Logo Area (Generic) */}
        <div className="absolute top-4 left-6 text-xl font-bold text-slate-400 italic font-serif pointer-events-none">
          HK Check Master Bank
        </div>
        <div className="absolute top-10 left-6 text-xs text-slate-400 pointer-events-none">
          Central Branch, Hong Kong
        </div>

        {/* Crossing Lines - Top Left Corner */}
        {/* Standard HK style: Two parallel lines slanting from bottom-left to top-right (//) */}
        {isCrossed && (
          <div className="absolute top-0 left-0 w-24 h-24 pointer-events-none z-10 overflow-hidden">
             <div className={`absolute top-6 -left-6 w-32 h-1.5 ${crossLineClass} transform -rotate-45 origin-center`}></div>
             <div className={`absolute top-10 -left-6 w-32 h-1.5 ${crossLineClass} transform -rotate-45 origin-center`}></div>
          </div>
        )}

        {/* Date Section */}
        <div className="absolute top-4 right-4 flex flex-col items-end">
          <div className="flex space-x-1 items-end">
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-slate-500 mb-0.5">日 DD</span>
              <div className={`border border-slate-300 w-8 h-7 flex items-center justify-center bg-slate-50 text-lg ${handwritingClass}`}>{day}</div>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-slate-500 mb-0.5">月 MM</span>
              <div className={`border border-slate-300 w-8 h-7 flex items-center justify-center bg-slate-50 text-lg ${handwritingClass}`}>{month}</div>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] text-slate-500 mb-0.5">年 YYYY</span>
              <div className={`border border-slate-300 w-16 h-7 flex items-center justify-center bg-slate-50 text-lg ${handwritingClass}`}>{year}</div>
            </div>
          </div>
        </div>

        {/* Payee Line */}
        <div className="absolute top-28 left-6 right-16 flex items-end">
          <span className="text-sm text-slate-600 mr-2 whitespace-nowrap mb-1">祈付 Pay</span>
          <div className="flex-grow border-b border-slate-400 relative">
             <span className={`absolute bottom-1 left-4 text-2xl w-full truncate ${handwritingClass}`}>
                {payee}
             </span>
          </div>
          <div className="ml-2 flex flex-col items-center justify-end">
             <span className={`text-[10px] text-slate-500 relative ${!isBearer ? 'text-slate-300' : ''}`}>
               或持票人
               {!isBearer && <div className={`absolute inset-0 top-1/2 h-0.5 ${crossLineClass} -translate-y-1/2`}></div>}
             </span>
             <span className={`text-[10px] text-slate-500 relative ${!isBearer ? 'text-slate-300' : ''}`}>
               Or Bearer
               {!isBearer && <div className={`absolute inset-0 top-1/2 h-0.5 ${crossLineClass} -translate-y-1/2`}></div>}
             </span>
          </div>
        </div>

        {/* Amount in Words */}
        <div className="absolute top-44 left-6 right-6 flex items-start">
           <span className="text-sm text-slate-600 mr-2 whitespace-nowrap mt-2">港幣 HK Dollars</span>
           <div className="flex-grow border-b border-slate-400 bg-slate-50/20 min-h-[3rem] px-4 py-1 relative">
              <p className={`text-xl leading-8 break-words ${handwritingClass}`}>
                {amountInWords}
              </p>
           </div>
        </div>

        {/* Numeric Amount Box */}
        <div className="absolute top-56 right-6 w-48 h-10 border-2 border-slate-300 bg-slate-50/50 flex items-center">
           <div className="w-10 h-full border-r border-slate-300 flex items-center justify-center text-slate-500 font-bold">
             HK$
           </div>
           <div className={`flex-grow px-2 text-right text-2xl font-bold tracking-wide ${handwritingClass}`}>
             {formattedAmount === "0.00" ? "" : formattedAmount}
           </div>
        </div>

        {/* Signature Line */}
        <div className="absolute bottom-8 right-6 w-64 border-b border-slate-400">
           {/* Placeholder for signature */}
        </div>

        {/* Cheque Footer (MICR) */}
        <div className="absolute bottom-2 left-0 w-full text-center font-mono text-slate-600 tracking-widest text-lg opacity-60 pointer-events-none">
           <span>123456</span> &nbsp; <span>003</span> &nbsp; <span>12345678</span> &nbsp; <span>01</span>
        </div>

      </div>
      
      <p className="text-center text-xs text-slate-400 mt-2">
        *此預覽僅供核對內容，不可直接作為銀行票據使用。<br/>
        *Preview for reference only. Not a valid legal instrument.
      </p>
    </div>
  );
};

export default ChequePreview;