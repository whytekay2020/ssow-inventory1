
import React, { useState } from 'react';
import { Supplier } from '../types';

interface Props {
  initialData?: Supplier;
  onClose: () => void;
  onSubmit: (supplier: Supplier) => void;
}

const COUNTRY_CODES = [
  { code: '+86', country: 'China', flag: '🇨🇳' },
  { code: '+1', country: 'USA/Canada', flag: '🇺🇸' },
  { code: '+44', country: 'UK', flag: '🇬🇧' },
  { code: '+232', country: 'Sierra Leone', flag: '🇸🇱' },
  { code: '+234', country: 'Nigeria', flag: '🇳🇬' },
  { code: '+233', country: 'Ghana', flag: '🇬🇭' },
  { code: '+254', country: 'Kenya', flag: '🇰🇪' },
  { code: '+27', country: 'South Africa', flag: '🇿🇦' },
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+81', country: 'Japan', flag: '🇯🇵' },
  { code: '+82', country: 'South Korea', flag: '🇰🇷' },
  { code: '+33', country: 'France', flag: '🇫🇷' },
  { code: '+49', country: 'Germany', flag: '🇩🇪' },
  { code: '+39', country: 'Italy', flag: '🇮🇹' },
  { code: '+34', country: 'Spain', flag: '🇪🇸' },
  { code: '+61', country: 'Australia', flag: '🇦🇺' },
  { code: '+55', country: 'Brazil', flag: '🇧🇷' },
];

const SupplierModal: React.FC<Props> = ({ initialData, onClose, onSubmit }) => {
  // Parse existing phone to extract country code
  const parsePhoneNumber = (phone: string) => {
    if (!phone) return { prefix: '+86', number: '' };
    
    // Try to find matching country code
    const matched = COUNTRY_CODES.find(cc => phone.startsWith(cc.code));
    if (matched) {
      return { prefix: matched.code, number: phone.replace(matched.code, '').trim() };
    }
    
    // Default to China if no match
    return { prefix: '+86', number: phone.replace(/^\+?\d{1,4}\s?/, '') };
  };

  const initialPhone = parsePhoneNumber(initialData?.phone || '');
  
  const [countryCode, setCountryCode] = useState(initialPhone.prefix);
  const [phoneNumber, setPhoneNumber] = useState(initialPhone.number);
  
  const [formData, setFormData] = useState<Supplier>({
    id: initialData?.id || '',
    name: initialData?.name || '',
    email: initialData?.email || '',
    phone: initialData?.phone || '',
    contactPerson: initialData?.contactPerson || '',
    address: initialData?.address || '',
    performanceRating: initialData?.performanceRating || 5.0,
    averageDeliveryDays: initialData?.averageDeliveryDays || 1
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Combine country code with phone number
    const fullPhone = `${countryCode} ${phoneNumber.trim()}`;
    onSubmit({
      ...formData,
      phone: fullPhone
    });
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl animate-in fade-in zoom-in duration-300 flex flex-col my-auto">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white rounded-t-3xl flex-shrink-0">
          <div>
            <h2 className="text-xl font-black text-slate-900">{initialData ? 'Edit Supplier' : 'Add New Supplier'}</h2>
            <p className="text-xs text-slate-500">Manage partner details and metrics</p>
          </div>
          <button 
            onClick={onClose} 
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-all"
          >
            <i className="fa-solid fa-xmark text-lg"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Company Name</label>
            <input 
              type="text" 
              value={formData.name}
              onChange={e => setFormData(p => ({ ...p, name: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              placeholder="e.g. Global Logistics Corp"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Contact Person</label>
              <input 
                type="text" 
                value={formData.contactPerson}
                onChange={e => setFormData(p => ({ ...p, contactPerson: e.target.value }))}
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
                placeholder="Manager Name"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-1">Phone Number</label>
              <div className="flex gap-2">
                <select
                  value={countryCode}
                  onChange={e => setCountryCode(e.target.value)}
                  className="w-28 rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white text-sm font-medium flex-shrink-0"
                >
                  {COUNTRY_CODES.map(cc => (
                    <option key={cc.code} value={cc.code}>
                      {cc.flag} {cc.code}
                    </option>
                  ))}
                </select>
                <input 
                  type="tel" 
                  value={phoneNumber}
                  onChange={e => setPhoneNumber(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
                  placeholder="Phone number..."
                  required
                />
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Full number: {countryCode} {phoneNumber || '...'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Email Address</label>
            <input 
              type="email" 
              value={formData.email}
              onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              placeholder="orders@supplier.com"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1">Physical Address</label>
            <input 
              type="text" 
              value={formData.address}
              onChange={e => setFormData(p => ({ ...p, address: e.target.value }))}
              className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:ring-2 focus:ring-blue-500 bg-slate-50 focus:bg-white"
              placeholder="Street address, City"
              required
            />
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-400 tracking-widest">Performance Metrics</h3>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Performance Rating</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="range" 
                    min="1" max="5" step="0.1"
                    value={formData.performanceRating}
                    onChange={e => setFormData(p => ({ ...p, performanceRating: Number(e.target.value) }))}
                    className="w-full accent-blue-600"
                  />
                  <span className="text-sm font-bold text-blue-600 w-8">{formData.performanceRating}</span>
                </div>
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Avg. Delivery (Days)</label>
                <input 
                  type="number" 
                  min="0"
                  value={formData.averageDeliveryDays}
                  onChange={e => setFormData(p => ({ ...p, averageDeliveryDays: Number(e.target.value) }))}
                  className="w-full rounded-lg border border-slate-200 p-2 outline-none focus:ring-2 focus:ring-blue-500 bg-white text-center font-bold"
                  required
                />
              </div>
            </div>
          </div>

          <div className="pt-4 pb-2 flex-shrink-0">
            <button 
              type="submit" 
              className="w-full py-4 rounded-xl bg-slate-900 text-white font-black uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-[0.98]"
            >
              {initialData ? 'Update Supplier' : 'Register Supplier'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SupplierModal;
