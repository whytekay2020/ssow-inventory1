
import React, { useState, useMemo } from 'react';
import { Transaction, InventoryItem } from '../types';
import { generateSalesReportCSV } from '../utils/excelUtils';

interface Props {
  transactions: Transaction[];
  items: InventoryItem[];
}

// Helper to get local date string YYYY-MM-DD
const getLocalDateString = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const SalesReport: React.FC<Props> = ({ transactions, items }) => {
  // Default to first day of current month and today in local time
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    return getLocalDateString(new Date(date.getFullYear(), date.getMonth(), 1));
  });
  const [endDate, setEndDate] = useState(() => getLocalDateString(new Date()));

  const filteredTransactions = useMemo(() => {
    // Parse input strings manually to ensure local time is used
    const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
    const start = new Date(startYear, startMonth - 1, startDay, 0, 0, 0, 0);

    const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
    const end = new Date(endYear, endMonth - 1, endDay, 23, 59, 59, 999);

    return transactions.filter(t => {
        const tDate = new Date(t.date);
        return t.type === 'OUT' && tDate >= start && tDate <= end;
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [transactions, startDate, endDate]);

  const metrics = useMemo(() => {
      let totalRevenue = 0;
      let totalCost = 0;
      let totalUnits = 0;

      filteredTransactions.forEach(t => {
          const revenue = (t.sellingPrice || 0) * t.quantity;
          const cost = t.unitCost * t.quantity;
          totalRevenue += revenue;
          totalCost += cost;
          totalUnits += t.quantity;
      });

      const grossProfit = totalRevenue - totalCost;
      const margin = totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0;

      return { totalRevenue, totalCost, totalUnits, grossProfit, margin };
  }, [filteredTransactions]);

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
                <h3 className="text-lg font-bold text-slate-900">Sales Report Generator</h3>
                <p className="text-sm text-slate-500">Analyze sales performance over specific periods</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 bg-slate-50 p-2 rounded-xl border border-slate-100">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">From</span>
                    <input 
                        type="date" 
                        value={startDate} 
                        onChange={e => setStartDate(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm outline-none focus:border-blue-500 font-medium text-slate-700"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-500 uppercase">To</span>
                    <input 
                        type="date" 
                        value={endDate} 
                        onChange={e => setEndDate(e.target.value)}
                        className="bg-white border border-slate-200 rounded-lg px-2 py-1 text-sm outline-none focus:border-blue-500 font-medium text-slate-700"
                    />
                </div>
                <button 
                    onClick={() => generateSalesReportCSV(filteredTransactions, items, startDate, endDate)}
                    disabled={filteredTransactions.length === 0}
                    className="ml-2 px-3 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 shadow-sm shadow-emerald-200"
                >
                    <i className="fa-solid fa-file-csv"></i> Export CSV
                </button>
            </div>
        </div>

        {/* Metrics */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100">
                <div className="text-[10px] uppercase font-bold text-blue-500 tracking-wider">Revenue</div>
                <div className="text-xl font-black text-slate-900">NLe {metrics.totalRevenue.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
            </div>
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-100">
                <div className="text-[10px] uppercase font-bold text-indigo-500 tracking-wider">Units Sold</div>
                <div className="text-xl font-black text-slate-900">{metrics.totalUnits}</div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-100">
                <div className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">Gross Profit</div>
                <div className="text-xl font-black text-emerald-700">NLe {metrics.grossProfit.toLocaleString(undefined, {minimumFractionDigits: 2})}</div>
            </div>
            <div className="p-4 rounded-xl bg-orange-50 border border-orange-100">
                <div className="text-[10px] uppercase font-bold text-orange-500 tracking-wider">Margin</div>
                <div className="text-xl font-black text-orange-700">{metrics.margin.toFixed(1)}%</div>
            </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 max-h-[500px] overflow-y-auto">
            <table className="w-full text-left text-sm relative">
                <thead className="bg-slate-50 text-slate-500 font-semibold uppercase text-xs sticky top-0 z-10">
                    <tr>
                        <th className="px-4 py-3 bg-slate-50">Date</th>
                        <th className="px-4 py-3 bg-slate-50">Product</th>
                        <th className="px-4 py-3 text-right bg-slate-50">Qty</th>
                        <th className="px-4 py-3 text-right bg-slate-50">Unit Cost</th>
                        <th className="px-4 py-3 text-right bg-slate-50">Sold At</th>
                        <th className="px-4 py-3 text-right bg-slate-50">Total</th>
                        <th className="px-4 py-3 text-right bg-slate-50">Profit</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {filteredTransactions.length > 0 ? filteredTransactions.map(t => {
                        const item = items.find(i => i.id === t.productId);
                        const revenue = (t.sellingPrice || 0) * t.quantity;
                        const profit = revenue - (t.unitCost * t.quantity);
                        return (
                            <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                                <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{new Date(t.date).toLocaleDateString()} <span className="text-[10px] opacity-70">{new Date(t.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span></td>
                                <td className="px-4 py-3 font-bold text-slate-900">{item?.name || 'Unknown'}</td>
                                <td className="px-4 py-3 text-right text-slate-700 font-medium">{t.quantity}</td>
                                <td className="px-4 py-3 text-right text-slate-500">NLe {t.unitCost.toFixed(2)}</td>
                                <td className="px-4 py-3 text-right text-slate-700">NLe {t.sellingPrice?.toFixed(2)}</td>
                                <td className="px-4 py-3 text-right font-black text-slate-900">NLe {revenue.toFixed(2)}</td>
                                <td className={`px-4 py-3 text-right font-bold ${profit >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                    NLe {profit.toFixed(2)}
                                </td>
                            </tr>
                        )
                    }) : (
                        <tr>
                            <td colSpan={7} className="px-4 py-12 text-center text-slate-400 italic">
                                <i className="fa-regular fa-calendar-xmark text-2xl mb-2 block opacity-50"></i>
                                No sales records found for this period
                            </td>
                        </tr>
                    )}
                </tbody>
            </table>
        </div>
    </div>
  );
};

export default SalesReport;
