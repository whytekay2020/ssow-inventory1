import React, { useState, useEffect } from 'react';
import { Supplier, InventoryItem } from '../types';
import { generateProductImage } from '../services/geminiService';
import { compressImage } from '../utils/imageUtils';

interface Props {
  suppliers: Supplier[];
  initialData?: InventoryItem;
  onClose: () => void;
  onAdd: (product: Omit<InventoryItem, 'totalRevenue' | 'totalCost'>) => void;
}

const CATEGORIES = [
  "Electronics", "Electrical Components", "Solar Energy Systems", "Power Backup & UPS",
  "Lighting Solutions", "Cables & Wiring", "Testing Equipment", "Fans", "Other"
];

const AddProductModal: React.FC<Props> = ({ suppliers, initialData, onClose, onAdd }) => {
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [formData, setFormData] = useState({
    name: initialData?.name || '',
    sku: initialData?.sku || '',
    description: initialData?.description || '',
    category: initialData?.category || '',
    ctns: initialData?.ctns || 0,
    pcsPerCtn: initialData?.piecesPerCarton || 0, // Mapped from piecesPerCarton
    totalStock: initialData?.totalStock || 0,
    rmb: initialData?.unitCost || 0, // Using unitCost as RMB base? Or different? User code had rmb separatly. 
    // Let's stick to user's provided structure but ensure mapping to InventoryItem matches.
    // InventoryItem has: unitCost, sellingPrice, costInNls, cartonPrice.
    // User form has: rmb, cbm, unitCost(Cost in NLS), ctnPrice, sellingPrice.
    // We'll keep the form data as User designed, but ensure we map correctly on submit.
    cbm: initialData?.cbm || 0,
    unitCost: initialData?.costInNls || 0, // User label "Cost (NLS)" -> unitCost in form -> costInNls in Item?
    // Wait, InventoryItem has 'unitCost'. User form 'unitCost' field is labelled 'Cost (NLS)'.
    // In App.tsx logic: unitCost is used for value calculation.
    ctnPrice: initialData?.cartonPrice || 0,
    sellingPrice: initialData?.sellingPrice || 0,
    lowStockThreshold: initialData?.lowStockThreshold || 5,
    supplierId: initialData?.supplierId || '',
    image: initialData?.image || '',
    dateAdded: initialData?.dateAdded || new Date().toISOString().split('T')[0]
  });

  // Calculate totals automatically
  useEffect(() => {
    if (formData.ctns > 0 && formData.pcsPerCtn > 0) {
      setFormData(p => ({ ...p, totalStock: p.ctns * p.pcsPerCtn }));
    }
  }, [formData.ctns, formData.pcsPerCtn]);

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        if (event.target?.result) {
          try {
            const compressed = await compressImage(event.target.result as string);
            setFormData(prev => ({ ...prev, image: compressed }));
          } catch (e) {
            console.error("Compression failed", e);
            setFormData(prev => ({ ...prev, image: event.target!.result as string }));
          }
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateAIImage = async () => {
    if (!formData.name) {
      alert("Please enter a product name first so the AI knows what to generate.");
      return;
    }
    setIsGeneratingImage(true);
    try {
      const imageUrl = await generateProductImage(formData.name, formData.description);
      if (imageUrl) {
        const compressed = await compressImage(imageUrl);
        setFormData(prev => ({ ...prev, image: compressed }));
      }
    } catch (e) {
      console.error(e);
      alert("AI Image generation failed. Please try again or upload manually.");
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Construct the InventoryItem compatible object
    // Mapping form fields to InventoryItem fields consistently
    // User form: 
    // - ctns -> cartons
    // - pcsPerCtn -> piecesPerCarton
    // - unitCost ("Cost (NLS)") -> costInNls AND unitCost (assuming NLS is the main unit cost)
    // - ctnPrice -> cartonPrice
    // - rmb -> maybe just stored or ignored if not in InventoryItem type? 
    // InventoryItem type (from Step 50): has cartons, piecesPerCarton, cbm, costInNls, cartonPrice.
    // It also has unitCost.

    // We will assume "Cost (NLS)" (formData.unitCost) is the main `unitCost` for the system.

    const productPayload = {
      ...formData,
      id: initialData?.id || crypto.randomUUID(),
      cartons: formData.ctns,
      piecesPerCarton: formData.pcsPerCtn,
      unitCost: formData.unitCost, // Using Cost in NLS as the main unit cost
      costInNls: formData.unitCost,
      cartonPrice: formData.ctnPrice,
      // Pass totalStock as initialStock for App.tsx to create the transaction
      initialStock: formData.totalStock,
    };

    onAdd(productPayload as any);
  };

  return (
    <div className="fixed inset-0 z-[60] flex justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto items-start pt-10 pb-20">
      <div className="bg-white w-full max-w-4xl rounded-3xl shadow-2xl animate-in fade-in slide-in-from-top-10 duration-500 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white/90 backdrop-blur-md z-20">
          <div>
            <h2 className="text-2xl font-black text-slate-900">{initialData ? 'Edit Product' : 'New Product Entry'}</h2>
            <p className="text-xs text-slate-500">Inventory detailing following the master stock format</p>
          </div>
          <button onClick={onClose} className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="md:col-span-2 space-y-6">
              <div>
                <label className="block text-xs font-black uppercase text-slate-400 mb-2 tracking-widest">Items NO (Product Name)</label>
                <input
                  type="text"
                  value={formData.name}
                  required
                  onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 p-4 bg-slate-50 text-lg font-bold outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black uppercase text-slate-400 mb-2 tracking-widest">SKU</label>
                  <input type="text" value={formData.sku} onChange={e => setFormData(p => ({ ...p, sku: e.target.value }))} className="w-full rounded-xl border border-slate-200 p-3 bg-slate-50 font-mono text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase text-slate-400 mb-2 tracking-widest">Category</label>
                  <select value={formData.category} required onChange={e => setFormData(p => ({ ...p, category: e.target.value }))} className="w-full rounded-xl border border-slate-200 p-3 bg-slate-50 text-sm font-bold">
                    <option value="">Select...</option>
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-black uppercase text-slate-400 mb-2 tracking-widest">Description (Optional)</label>
                <textarea
                  value={formData.description}
                  onChange={e => setFormData(p => ({ ...p, description: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 p-4 bg-slate-50 text-sm h-24 resize-none outline-none focus:ring-2 focus:ring-blue-500 transition-all"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-black uppercase text-slate-400 tracking-widest">Product Photo</label>
              </div>

              <div className="relative border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center bg-slate-50 h-56 overflow-hidden transition-colors hover:border-slate-300">
                {formData.image ? (
                  <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-4">
                    <i className="fa-solid fa-camera text-slate-200 text-4xl mb-3"></i>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Drag here or click to upload</p>
                  </div>
                )}
                <input type="file" accept="image/*" onChange={handleImageChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleGenerateAIImage}
                  disabled={isGeneratingImage}
                  className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-xl text-xs font-black uppercase tracking-widest shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:bg-slate-300 transition-all transform active:scale-95"
                >
                  {isGeneratingImage ? (
                    <i className="fa-solid fa-spinner animate-spin"></i>
                  ) : (
                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                  )}
                  {isGeneratingImage ? 'Generating...' : 'AI Magic'}
                </button>
                {formData.image && (
                  <button
                    type="button"
                    onClick={() => setFormData(p => ({ ...p, image: '' }))}
                    className="w-12 flex items-center justify-center bg-red-50 text-red-500 rounded-xl hover:bg-red-100 transition-colors"
                  >
                    <i className="fa-solid fa-trash-can"></i>
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">CTNS</label>
              <input type="number" value={formData.ctns || ''} onChange={e => setFormData(p => ({ ...p, ctns: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">PCS</label>
              <input type="number" value={formData.pcsPerCtn || ''} onChange={e => setFormData(p => ({ ...p, pcsPerCtn: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-blue-50 rounded-xl border border-blue-100">
              <label className="block text-[10px] font-black uppercase text-blue-400 mb-1">Total PCS</label>
              <input type="number" value={formData.totalStock || ''} readOnly className="w-full bg-transparent outline-none font-black text-blue-700" />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">RMB</label>
              <input type="number" step="0.1" value={formData.rmb || ''} onChange={e => setFormData(p => ({ ...p, rmb: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">CBM</label>
              <input type="number" step="0.001" value={formData.cbm || ''} onChange={e => setFormData(p => ({ ...p, cbm: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Cost (NLS)</label>
              <input type="number" value={formData.unitCost || ''} onChange={e => setFormData(p => ({ ...p, unitCost: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
              <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">CTN PRICE</label>
              <input type="number" value={formData.ctnPrice || ''} onChange={e => setFormData(p => ({ ...p, ctnPrice: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-bold" />
            </div>
            <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
              <label className="block text-[10px] font-black uppercase text-emerald-400 mb-1">Sales Price</label>
              <input type="number" value={formData.sellingPrice || ''} onChange={e => setFormData(p => ({ ...p, sellingPrice: Number(e.target.value) }))} className="w-full bg-transparent outline-none font-black text-emerald-700" />
            </div>
          </div>

          <div className="flex gap-4 pt-6 border-t border-slate-100">
            <button type="button" onClick={onClose} className="flex-1 py-4 text-slate-500 font-bold hover:bg-slate-50 rounded-2xl transition-all">Discard</button>
            <button type="submit" className="flex-[2] py-4 bg-slate-900 text-white font-black uppercase tracking-widest hover:bg-black rounded-2xl shadow-xl transition-all transform active:scale-[0.98]">
              {initialData ? 'Update Product' : 'Add to Inventory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddProductModal;
