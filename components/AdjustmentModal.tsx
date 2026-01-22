
import React, { useState } from 'react';
import { InventoryItem } from '../types';

interface Props {
  item: InventoryItem;
  onClose: () => void;
  onSubmit: (data: { quantity: number; type: 'increase' | 'decrease'; reason: string }) => void;
}

const AdjustmentModal: React.FC<Props> = ({ item, onClose, onSubmit }) => {
  const [adjustmentType, setAdjustmentType] = useState<'increase' | 'decrease'>('decrease');
  const [quantity, setQuantity] = useState(1);
  const [reason, setReason] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (quantity <= 0 || !reason.trim()) return;
    onSubmit({ quantity, type: adjustmentType, reason });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-orange-100 text-orange-600 flex items-center justify-center">
              <i className="fa-solid fa-scale-balanced text-xs"></i>
            </div>
            Adjust Stock
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Product</div>
            <div className="font-bold text-slate-900 text-lg">{item.name}</div>
            <div className="text-sm text-slate-500">Current Stock: <span className="font-mono font-bold text-slate-800">{item.totalStock}</span></div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-3">Adjustment Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setAdjustmentType('increase')}
                className={`p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                  adjustmentType === 'increase' 
                    ? 'border-blue-500 bg-blue-50 text-blue-700' 
                    : 'border-slate-100 text-slate-500 hover:border-slate-200'
                }`}
              >
                <i className="fa-solid fa-plus"></i> Increase
              </button>
              <button
                type="button"
                onClick={() => setAdjustmentType('decrease')}
                className={`p-3 rounded-xl border-2 font-bold text-sm flex items-center justify-center gap-2 transition-all ${
                  adjustmentType === 'decrease' 
                    ? 'border-orange-500 bg-orange-50 text-orange-700' 
                    : 'border-slate-100 text-slate-500 hover:border-slate-200'
                }`}
              >
                <i className="fa-solid fa-minus"></i> Decrease
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Quantity</label>
            <input 
              type="number" 
              value={quantity} 
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
              min="1"
              className="w-full rounded-xl border border-slate-200 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50 font-bold"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">Reason / Note <span className="text-red-500">*</span></label>
            <textarea 
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Damaged in transit, Inventory count correction, Theft..."
              className="w-full rounded-xl border border-slate-200 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50 text-sm h-24 resize-none"
              required
            />
          </div>

          <div className="pt-2">
            <button 
              type="submit" 
              className="w-full py-4 rounded-2xl bg-slate-900 text-white font-black uppercase tracking-widest hover:bg-black transition-all transform active:scale-[0.98] shadow-xl"
            >
              Confirm Adjustment
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdjustmentModal;
