
import React, { useState } from 'react';
import { InventoryItem, TransactionType, Supplier } from '../types';

interface Props {
  type: TransactionType;
  items: InventoryItem[];
  suppliers: Supplier[];
  onClose: () => void;
  onSubmit: (data: { productId: string; quantity: number; unitCost: number; sellingPrice?: number; supplierId?: string }) => void;
}

const StockModal: React.FC<Props> = ({ type, items, suppliers, onClose, onSubmit }) => {
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState(0);
  const [sellingPrice, setSellingPrice] = useState(0);
  const [supplierId, setSupplierId] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || quantity <= 0) return;

    onSubmit({
      productId,
      quantity,
      unitCost: price,
      sellingPrice: type === 'OUT' ? sellingPrice : undefined,
      supplierId: type === 'IN' ? supplierId : undefined
    });
  };

  const hasItems = items.length > 0;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white">
          <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${type === 'IN' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
              <i className={`fa-solid ${type === 'IN' ? 'fa-arrow-down' : 'fa-arrow-up'} text-xs`}></i>
            </div>
            {type === 'IN' ? 'Receive Stock' : 'Record Transaction'}
          </h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        {!hasItems ? (
          <div className="p-10 text-center">
            <div className="w-16 h-16 bg-slate-50 text-slate-300 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fa-solid fa-box-open text-2xl"></i>
            </div>
            <h3 className="font-bold text-slate-900 mb-2">Catalog is Empty</h3>
            <p className="text-sm text-slate-500 mb-6">You need to add a product to your catalog before you can record inventory movements.</p>
            <button
              onClick={onClose}
              className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold hover:bg-black transition-all"
            >
              Go to Inventory
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-8 space-y-5">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1.5">Product Selection <span className="text-red-500">*</span></label>
              <select
                value={productId}
                onChange={(e) => {
                  const id = e.target.value;
                  setProductId(id);
                  const item = items.find(i => i.id === id);
                  if (item) {
                    setPrice(item.unitCost);
                    setSellingPrice(item.sellingPrice);
                    setSupplierId(item.supplierId || '');
                  }
                }}
                className="w-full rounded-xl border border-slate-200 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50"
                required
              >
                <option value="">Select an item...</option>
                {items.map(item => (
                  <option key={item.id} value={item.id}>{item.name} ({item.totalStock} in stock)</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5 flex justify-between">
                  <span>Quantity <span className="text-red-500">*</span></span>
                </label>
                <div className="flex items-center gap-2 mb-2">
                  {/* Explicit Carton Toggle/Input if needed, or just smart input */}
                  {/* Let's double input: Cartons OR Pieces */}
                </div>
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      min="0"
                      className="w-full rounded-xl border border-slate-200 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50 font-bold"
                      placeholder="Pieces"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">PCS</span>
                  </div>
                  {/* Show Carton Input if product has pieces/carton set */}
                  {items.find(i => i.id === productId)?.piecesPerCarton ? (
                    <div className="relative">
                      <input
                        type="number"
                        onChange={(e) => {
                          const ctns = Number(e.target.value);
                          const item = items.find(i => i.id === productId);
                          if (item && item.piecesPerCarton) {
                            setQuantity(ctns * item.piecesPerCarton);
                          }
                        }}
                        min="0"
                        className="w-full rounded-xl border border-dashed border-blue-200 p-2 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-blue-50/30 font-bold text-sm"
                        placeholder="Or enter Cartons..."
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-blue-400 font-bold">CTNS</span>
                    </div>
                  ) : null}
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">
                  Unit {type === 'IN' ? 'Cost' : 'Price'}
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-[10px]">
                    {type === 'IN' ? 'RMB/NLe' : 'NLe'}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={type === 'IN' ? price : sellingPrice}
                    onChange={(e) => type === 'IN' ? setPrice(Number(e.target.value)) : setSellingPrice(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-200 pl-14 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50 font-bold"
                    required
                  />
                </div>
              </div>
            </div>

            {type === 'IN' && (
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1.5">Fulfillment Supplier (Optional)</label>
                <select
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 p-3.5 focus:ring-2 focus:ring-blue-500 transition-all outline-none bg-slate-50"
                >
                  <option value="">Select Supplier...</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="pt-4">
              <button
                type="submit"
                className={`w-full py-4 rounded-2xl font-black uppercase tracking-widest text-white transition-all transform active:scale-[0.98] shadow-xl ${type === 'IN' ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-200' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-200'
                  }`}
              >
                {type === 'IN' ? 'Receive Order' : 'Record Sale'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default StockModal;
