
import React, { useState } from 'react';

interface Props {
  count: number;
  initialValues?: { unitCost: number; sellingPrice: number; lowStockThreshold: number };
  onClose: () => void;
  onSubmit: (data: { unitCost?: number; sellingPrice?: number; lowStockThreshold?: number }) => void;
}

const BulkActionModal: React.FC<Props> = ({ count, initialValues, onClose, onSubmit }) => {
  const [updateUnitCost, setUpdateUnitCost] = useState(false);
  const [updatePrice, setUpdatePrice] = useState(false);
  const [updateThreshold, setUpdateThreshold] = useState(false);
  
  const [unitCost, setUnitCost] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [lowStockThreshold, setLowStockThreshold] = useState<number>(0);

  // Default value triggers
  const handleToggleUnitCost = (checked: boolean) => {
    setUpdateUnitCost(checked);
    if (checked && unitCost === 0) {
      setUnitCost(initialValues?.unitCost || 10.00);
    }
  };

  const handleTogglePrice = (checked: boolean) => {
    setUpdatePrice(checked);
    if (checked && sellingPrice === 0) {
      setSellingPrice(initialValues?.sellingPrice || 20.00);
    }
  };

  const handleToggleThreshold = (checked: boolean) => {
    setUpdateThreshold(checked);
    if (checked && lowStockThreshold === 0) {
      setLowStockThreshold(initialValues?.lowStockThreshold || 5);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateUnitCost && !updatePrice && !updateThreshold) return;

    onSubmit({
      unitCost: updateUnitCost ? unitCost : undefined,
      sellingPrice: updatePrice ? sellingPrice : undefined,
      lowStockThreshold: updateThreshold ? lowStockThreshold : undefined,
    });
  };

  const isAnySelected = updateUnitCost || updatePrice || updateThreshold;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/40 backdrop-blur-md p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white/80 backdrop-blur-sm sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
                <i className="fa-solid fa-wand-magic-sparkles text-xs"></i>
              </div>
              Bulk Edit Catalog
            </h2>
            <p className="text-xs text-slate-500 font-bold mt-1">Modifying {count} selected products</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6 max-h-[75vh] overflow-y-auto custom-scrollbar">
          <div className="space-y-4">
            {/* Unit Cost Section */}
            <div className={`p-5 rounded-2xl border-2 transition-all duration-500 ${
              updateUnitCost 
                ? 'border-blue-500 bg-blue-50/30' 
                : 'border-slate-100 bg-slate-50/50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div 
                    title={updateUnitCost ? "Update purchase cost from supplier" : "Enable to update Unit Cost"}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-500 ${updateUnitCost ? 'bg-blue-500 text-white' : 'bg-slate-200 text-slate-400'}`}
                  >
                    <i className="fa-solid fa-receipt text-xs"></i>
                  </div>
                  <label htmlFor="upUnitCost" className="text-sm font-black text-slate-700 cursor-pointer">Unit Cost</label>
                </div>
                <input 
                  type="checkbox" 
                  id="upUnitCost"
                  checked={updateUnitCost}
                  onChange={(e) => handleToggleUnitCost(e.target.checked)}
                  className="w-5 h-5 rounded-md border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer transition-all scale-110"
                />
              </div>
              
              <div className={`transition-all duration-500 ease-in-out origin-top overflow-hidden ${
                updateUnitCost ? 'opacity-100 max-h-20 translate-y-0 mt-4 scale-100' : 'opacity-0 max-h-0 -translate-y-2 pointer-events-none scale-95'
              }`}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-black text-[10px]">NLe</span>
                  <input 
                    type="number" 
                    step="0.01"
                    disabled={!updateUnitCost}
                    value={unitCost || ''}
                    onChange={(e) => setUnitCost(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 pl-11 p-3.5 outline-none focus:ring-2 focus:ring-blue-500 bg-white text-sm font-bold text-slate-900 transition-all"
                    placeholder="New purchase cost..."
                  />
                </div>
              </div>
            </div>

            {/* Selling Price Section */}
            <div className={`p-5 rounded-2xl border-2 transition-all duration-500 ${
              updatePrice 
                ? 'border-emerald-500 bg-emerald-50/30' 
                : 'border-slate-100 bg-slate-50/50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div 
                    title={updatePrice ? "Update retail price for customers" : "Enable to update Selling Price"}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-500 ${updatePrice ? 'bg-emerald-500 text-white' : 'bg-slate-200 text-slate-400'}`}
                  >
                    <i className="fa-solid fa-tags text-xs"></i>
                  </div>
                  <label htmlFor="upPrice" className="text-sm font-black text-slate-700 cursor-pointer">Selling Price</label>
                </div>
                <input 
                  type="checkbox" 
                  id="upPrice"
                  checked={updatePrice}
                  onChange={(e) => handleTogglePrice(e.target.checked)}
                  className="w-5 h-5 rounded-md border-slate-300 text-emerald-600 focus:ring-emerald-500 cursor-pointer transition-all scale-110"
                />
              </div>
              
              <div className={`transition-all duration-500 ease-in-out origin-top overflow-hidden ${
                updatePrice ? 'opacity-100 max-h-20 translate-y-0 mt-4 scale-100' : 'opacity-0 max-h-0 -translate-y-2 pointer-events-none scale-95'
              }`}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-black text-[10px]">NLe</span>
                  <input 
                    type="number" 
                    step="0.01"
                    disabled={!updatePrice}
                    value={sellingPrice || ''}
                    onChange={(e) => setSellingPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 pl-11 p-3.5 outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-sm font-bold text-slate-900 transition-all"
                    placeholder="New retail price..."
                  />
                </div>
              </div>
            </div>

            {/* Low Stock Threshold Section */}
            <div className={`p-5 rounded-2xl border-2 transition-all duration-500 ${
              updateThreshold 
                ? 'border-orange-500 bg-orange-50/30' 
                : 'border-slate-100 bg-slate-50/50'
            }`}>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-3">
                  <div 
                    title={updateThreshold ? "Update automatic low stock alert level" : "Enable to update Stock Limit"}
                    className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors duration-500 ${updateThreshold ? 'bg-orange-500 text-white' : 'bg-slate-200 text-slate-400'}`}
                  >
                    <i className="fa-solid fa-bell text-xs"></i>
                  </div>
                  <label htmlFor="upThreshold" className="text-sm font-black text-slate-700 cursor-pointer">Stock Limit</label>
                </div>
                <input 
                  type="checkbox" 
                  id="upThreshold"
                  checked={updateThreshold}
                  onChange={(e) => handleToggleThreshold(e.target.checked)}
                  className="w-5 h-5 rounded-md border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer transition-all scale-110"
                />
              </div>
              
              <div className={`transition-all duration-500 ease-in-out origin-top overflow-hidden ${
                updateThreshold ? 'opacity-100 max-h-20 translate-y-0 mt-4 scale-100' : 'opacity-0 max-h-0 -translate-y-2 pointer-events-none scale-95'
              }`}>
                <input 
                  type="number" 
                  disabled={!updateThreshold}
                  value={lowStockThreshold || ''}
                  onChange={(e) => setLowStockThreshold(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 p-3.5 outline-none focus:ring-2 focus:ring-orange-500 bg-white text-sm font-bold text-slate-900 transition-all"
                  placeholder="New alert threshold..."
                />
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100">
            <button 
              type="submit" 
              disabled={!isAnySelected}
              className="w-full py-5 rounded-2xl font-black text-xs uppercase tracking-[0.2em] text-white transition-all transform active:scale-[0.98] bg-slate-900 hover:bg-black disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed shadow-2xl shadow-slate-200"
            >
              {isAnySelected ? `Update ${count} Selected Items` : 'Enable a field to update'}
            </button>
            <p className="text-[10px] text-center text-slate-400 mt-4 font-bold uppercase tracking-wider">
              Only enabled fields will be changed
            </p>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BulkActionModal;
