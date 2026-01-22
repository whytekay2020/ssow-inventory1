
import React from 'react';
import { AIAnalysisResult } from '../types';

interface Props {
  analysis: AIAnalysisResult | null;
  loading: boolean;
  onRefresh: () => void;
}

const AIInsights: React.FC<Props> = ({ analysis, loading, onRefresh }) => {
  const handleNotifySupplier = (rec: { 
    productName: string, 
    supplierEmail: string, 
    message: string, 
    suggestedOrderQty: number 
  }) => {
    const subject = encodeURIComponent(`Urgent: Stock Replenishment Request - ${rec.productName}`);
    const body = encodeURIComponent(
      `Hello,\n\nOur system indicates that stock for "${rec.productName}" has reached its limit.\n\n` +
      `AI Analysis: ${rec.message}\n` +
      `Suggested Order Quantity: ${rec.suggestedOrderQty} units\n\n` +
      `Please process this restock request at your earliest convenience.\n\n` +
      `Best regards,\nInventory Management System`
    );
    
    window.location.href = `mailto:${rec.supplierEmail}?subject=${subject}&body=${body}`;
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
            <i className="fa-solid fa-wand-magic-sparkles text-xl"></i>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">AI Inventory Insights</h2>
            <p className="text-xs text-slate-500">Intelligent stock prediction & alerts</p>
          </div>
        </div>
        <button 
          onClick={onRefresh}
          disabled={loading}
          className="px-3 py-1.5 bg-indigo-50 text-indigo-600 text-xs font-bold rounded-lg hover:bg-indigo-100 transition-all flex items-center gap-2"
          title="Re-analyze Inventory"
        >
          <i className={`fa-solid fa-arrows-rotate ${loading ? 'animate-spin' : ''}`}></i>
          <span>Re-analyze</span>
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-12 text-slate-400">
          <div className="relative w-12 h-12 mb-4">
             <div className="absolute inset-0 rounded-full border-4 border-slate-100 border-t-indigo-500 animate-spin"></div>
          </div>
          <p className="text-sm font-medium">Analyzing stock levels...</p>
        </div>
      ) : analysis ? (
        <div className="space-y-6">
          {analysis.criticalAlerts.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-red-600 flex items-center gap-2">
                <i className="fa-solid fa-triangle-exclamation"></i>
                Critical Alerts
              </h3>
              {analysis.criticalAlerts.map((alert, i) => (
                <div key={i} className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
                  {alert}
                </div>
              ))}
            </div>
          )}

          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-slate-700">Replenishment Recommendations</h3>
            <div className="grid gap-3">
              {analysis.recommendations.map((rec, i) => (
                <div key={i} className="p-4 bg-slate-50 rounded-xl border border-slate-200 hover:border-indigo-300 transition-colors group">
                  <div className="flex items-start justify-between mb-2">
                    <span className="font-bold text-slate-900">{rec.productName}</span>
                    <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full font-bold">
                      Order +{rec.suggestedOrderQty}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mb-3 italic">"{rec.message}"</p>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="flex items-center gap-1">
                      <i className="fa-solid fa-envelope"></i>
                      {rec.supplierEmail}
                    </span>
                    <button 
                      onClick={() => handleNotifySupplier(rec)}
                      className="text-indigo-600 font-bold hover:text-indigo-800 transition-colors flex items-center gap-1 group/btn"
                    >
                      <span>Notify Supplier</span>
                      <i className="fa-solid fa-paper-plane text-[10px] group-hover/btn:translate-x-1 group-hover/btn:-translate-y-1 transition-transform"></i>
                    </button>
                  </div>
                </div>
              ))}
              {analysis.recommendations.length === 0 && (
                <p className="text-sm text-slate-400 italic">No low stock items detected.</p>
              )}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 leading-relaxed">
              <span className="font-bold text-slate-700 uppercase block mb-1">Executive Summary</span>
              {analysis.summary}
            </p>
          </div>
        </div>
      ) : (
        <div className="text-center py-8">
          <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-3">
             <i className="fa-solid fa-microchip text-2xl"></i>
          </div>
          <p className="text-sm text-slate-500 mb-4">AI analysis has not been run yet.</p>
          <button 
            onClick={onRefresh}
            className="px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded-lg hover:bg-indigo-700 transition-colors shadow-md shadow-indigo-200"
          >
            Start Analysis
          </button>
        </div>
      )}
    </div>
  );
};

export default AIInsights;
