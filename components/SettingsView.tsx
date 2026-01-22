
import React from 'react';
import { AppSettings, InventoryItem, Supplier, Transaction, CustomReport } from '../types';
import BackupRestore from './BackupRestore';

interface Props {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  items: InventoryItem[];
  suppliers: Supplier[];
  transactions: Transaction[];
  reports: CustomReport[];
  onDataRestored: () => void;
}

const SettingsView: React.FC<Props> = ({ settings, onUpdateSettings, items, suppliers, transactions, reports, onDataRestored }) => {
  const handleChange = (field: keyof AppSettings, value: any) => {
    onUpdateSettings({
      ...settings,
      [field]: value
    });
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 text-2xl shadow-sm">
            <i className="fa-brands fa-whatsapp"></i>
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900">Notifications & Alerts</h2>
            <p className="text-sm text-slate-500">Configure how you receive business updates</p>
          </div>
        </div>

        <div className="space-y-8">
          <div className="flex items-start justify-between p-5 bg-slate-50 rounded-xl border border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900 mb-1">WhatsApp Sale Alerts</h3>
              <p className="text-sm text-slate-500 max-w-md">
                Automatically generate a WhatsApp message to the business owner whenever a sale is recorded. 
                <span className="block mt-1 text-xs text-slate-400 italic">Note: This will open WhatsApp Web or App on the device used to record the sale.</span>
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input 
                type="checkbox" 
                checked={settings.enableWhatsAppAlerts}
                onChange={(e) => handleChange('enableWhatsAppAlerts', e.target.checked)}
                className="sr-only peer" 
              />
              <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-emerald-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
            </label>
          </div>

          {settings.enableWhatsAppAlerts && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-top-2">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Business Owner Name</label>
                <div className="relative">
                  <i className="fa-solid fa-user absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                  <input 
                    type="text" 
                    value={settings.ownerName}
                    onChange={(e) => handleChange('ownerName', e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all"
                    placeholder="e.g. Alhaji Kamara"
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">WhatsApp Number</label>
                <div className="relative">
                  <i className="fa-solid fa-phone absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                  <input 
                    type="tel" 
                    value={settings.ownerPhoneNumber}
                    onChange={(e) => handleChange('ownerPhoneNumber', e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 transition-all font-mono"
                    placeholder="e.g. 23276000000"
                  />
                </div>
                <p className="text-xs text-slate-400 mt-2 ml-1">
                  Format: Country code + Number (no spaces or +). Example: <span className="font-mono text-slate-600">23277123456</span>
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 flex items-start gap-4">
        <i className="fa-solid fa-circle-info text-blue-500 mt-1"></i>
        <div>
          <h4 className="text-sm font-bold text-blue-900">How it works</h4>
          <p className="text-sm text-blue-700 mt-1">
            When a staff member records a "Stock Out", a new browser tab will open with a pre-filled WhatsApp message containing the sales details. They simply need to click "Send" to notify you immediately.
          </p>
        </div>
      </div>

      <BackupRestore
        items={items}
        suppliers={suppliers}
        transactions={transactions}
        reports={reports}
        settings={settings}
        onDataRestored={onDataRestored}
      />
    </div>
  );
};

export default SettingsView;
