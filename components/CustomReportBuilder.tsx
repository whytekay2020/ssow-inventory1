
import React, { useState, useMemo } from 'react';
import { InventoryItem, Transaction, Supplier, CustomReport, ReportBaseType } from '../types';
import { exportCustomReportCSV } from '../utils/excelUtils';

interface Props {
  items: InventoryItem[];
  transactions: Transaction[];
  suppliers: Supplier[];
  savedReports: CustomReport[];
  onSaveReport: (report: CustomReport) => void;
  onDeleteReport: (id: string) => void;
}

const INVENTORY_COLUMNS = [
  { id: 'name', label: 'Product Name' },
  { id: 'sku', label: 'SKU' },
  { id: 'category', label: 'Category' },
  { id: 'totalStock', label: 'Current Stock' },
  { id: 'unitCost', label: 'Unit Cost' },
  { id: 'sellingPrice', label: 'Selling Price' },
  { id: 'supplierName', label: 'Supplier' },
  { id: 'totalValue', label: 'Asset Value' },
  { id: 'dateAdded', label: 'Date Added' }
];

const SALES_COLUMNS = [
  { id: 'date', label: 'Sale Date' },
  { id: 'productName', label: 'Product' },
  { id: 'sku', label: 'SKU' },
  { id: 'quantity', label: 'Quantity' },
  { id: 'unitCost', label: 'Unit Cost' },
  { id: 'sellingPrice', label: 'Sold At' },
  { id: 'totalRevenue', label: 'Total Revenue' },
  { id: 'profit', label: 'Gross Profit' },
  { id: 'supplierName', label: 'Supplier' }
];

const CustomReportBuilder: React.FC<Props> = ({ 
  items, transactions, suppliers, savedReports, onSaveReport, onDeleteReport 
}) => {
  const [activeReport, setActiveReport] = useState<CustomReport | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  
  // Builder State
  const [reportName, setReportName] = useState('');
  const [baseType, setBaseType] = useState<ReportBaseType>('INVENTORY');
  const [selectedColumns, setSelectedColumns] = useState<string[]>(['name', 'totalStock', 'unitCost']);
  const [filters, setFilters] = useState<CustomReport['filters']>({});
  const [sortBy, setSortBy] = useState<string>('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const startNewReport = () => {
    setActiveReport(null);
    setReportName('');
    setBaseType('INVENTORY');
    setSelectedColumns(['name', 'totalStock', 'unitCost']);
    setFilters({});
    setIsEditing(true);
  };

  const loadReport = (report: CustomReport) => {
    setActiveReport(report);
    setReportName(report.name);
    setBaseType(report.baseType);
    setSelectedColumns(report.columns);
    setFilters(report.filters);
    setSortBy(report.sortBy || '');
    setSortOrder(report.sortOrder || 'desc');
    setIsEditing(true);
  };

  const currentColumns = baseType === 'INVENTORY' ? INVENTORY_COLUMNS : SALES_COLUMNS;

  const reportData = useMemo(() => {
    let data: any[] = [];

    if (baseType === 'INVENTORY') {
      data = items.map(item => {
        const supplier = suppliers.find(s => s.id === item.supplierId);
        return {
          ...item,
          supplierName: supplier?.name || 'N/A',
          totalValue: item.totalStock * item.unitCost
        };
      });
    } else {
      data = transactions
        .filter(t => t.type === 'OUT')
        .map(t => {
          const item = items.find(i => i.id === t.productId);
          const supplier = suppliers.find(s => s.id === item?.supplierId);
          const revenue = (t.sellingPrice || 0) * t.quantity;
          const profit = revenue - (t.unitCost * t.quantity);
          return {
            ...t,
            productName: item?.name || 'Deleted Product',
            sku: item?.sku || 'N/A',
            category: item?.category || 'N/A',
            totalRevenue: revenue,
            profit,
            supplierName: supplier?.name || 'N/A'
          };
        });
    }

    // Apply Filters
    if (filters.category) {
      data = data.filter(d => d.category === filters.category);
    }
    if (filters.supplierId) {
      data = data.filter(d => d.supplierId === filters.supplierId || d.supplierName === suppliers.find(s => s.id === filters.supplierId)?.name);
    }
    if (filters.startDate) {
      data = data.filter(d => new Date(d.date || d.dateAdded) >= new Date(filters.startDate!));
    }
    if (filters.endDate) {
      data = data.filter(d => new Date(d.date || d.dateAdded) <= new Date(filters.endDate!));
    }

    // Sort
    if (sortBy) {
      data.sort((a, b) => {
        const valA = a[sortBy];
        const valB = b[sortBy];
        if (typeof valA === 'number' && typeof valB === 'number') {
          return sortOrder === 'asc' ? valA - valB : valB - valA;
        }
        return sortOrder === 'asc' 
          ? String(valA).localeCompare(String(valB)) 
          : String(valB).localeCompare(String(valA));
      });
    }

    return data;
  }, [baseType, items, transactions, suppliers, filters, sortBy, sortOrder]);

  const handleSave = () => {
    if (!reportName) {
      alert("Please give your report a name.");
      return;
    }
    const report: CustomReport = {
      id: activeReport?.id || crypto.randomUUID(),
      name: reportName,
      baseType,
      columns: selectedColumns,
      filters,
      sortBy,
      sortOrder,
      createdAt: activeReport?.createdAt || new Date().toISOString()
    };
    onSaveReport(report);
    setIsEditing(false);
  };

  const handleExport = () => {
    const headers = selectedColumns.map(colId => currentColumns.find(c => c.id === colId)?.label || colId);
    const rows = reportData.map(row => selectedColumns.map(colId => {
      const val = row[colId];
      if (typeof val === 'number' && (colId.includes('Price') || colId.includes('Cost') || colId.includes('Revenue') || colId.includes('Profit') || colId.includes('Value'))) {
        return `NLe ${val.toFixed(2)}`;
      }
      return val;
    }));
    exportCustomReportCSV(headers, rows, reportName.replace(/\s+/g, '_').toLowerCase() || 'custom_report');
  };

  const toggleColumn = (colId: string) => {
    setSelectedColumns(prev => 
      prev.includes(colId) ? prev.filter(c => c !== colId) : [...prev, colId]
    );
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {!isEditing ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <div>
              <h2 className="text-xl font-black text-slate-900">Custom Reports</h2>
              <p className="text-sm text-slate-500">Access and build tailored business intelligence reports</p>
            </div>
            <button 
              onClick={startNewReport}
              className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all flex items-center gap-2 shadow-lg shadow-indigo-200"
            >
              <i className="fa-solid fa-plus"></i> Create New Report
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedReports.map(report => (
              <div key={report.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all">
                    <i className={`fa-solid ${report.baseType === 'INVENTORY' ? 'fa-boxes-stacked' : 'fa-chart-pie'}`}></i>
                  </div>
                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => loadReport(report)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg" title="Edit">
                      <i className="fa-solid fa-pen-to-square"></i>
                    </button>
                    <button onClick={() => onDeleteReport(report.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg" title="Delete">
                      <i className="fa-solid fa-trash-can"></i>
                    </button>
                  </div>
                </div>
                <h3 className="font-bold text-slate-900 mb-1">{report.name}</h3>
                <p className="text-xs text-slate-400 mb-4">Based on {report.baseType.toLowerCase()} • {report.columns.length} columns</p>
                <button 
                  onClick={() => loadReport(report)}
                  className="w-full py-2.5 bg-slate-50 text-slate-700 rounded-xl font-bold hover:bg-slate-100 transition-all text-sm"
                >
                  View Report
                </button>
              </div>
            ))}
            {savedReports.length === 0 && (
              <div className="md:col-span-2 lg:col-span-3 py-20 bg-slate-50/50 border-2 border-dashed border-slate-200 rounded-3xl text-center">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm text-slate-300">
                   <i className="fa-solid fa-file-invoice text-2xl"></i>
                </div>
                <h3 className="text-lg font-bold text-slate-900">No Custom Reports</h3>
                <p className="text-sm text-slate-500 mb-6">Build your first tailored inventory or sales insight report</p>
                <button onClick={startNewReport} className="px-6 py-2 bg-slate-900 text-white rounded-lg font-bold hover:bg-black transition-all">
                  Get Started
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
          {/* Editor Sidebar */}
          <div className="lg:col-span-1 space-y-6 sticky top-8">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
              <div className="flex items-center justify-between">
                <h3 className="font-black text-slate-900 uppercase tracking-widest text-xs">Report Designer</h3>
                <button onClick={() => setIsEditing(false)} className="text-slate-400 hover:text-slate-600">
                  <i className="fa-solid fa-xmark"></i>
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Report Name</label>
                  <input 
                    type="text" 
                    value={reportName}
                    onChange={e => setReportName(e.target.value)}
                    placeholder="Enter name..."
                    className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Base Data Source</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button 
                      onClick={() => { setBaseType('INVENTORY'); setSelectedColumns(['name', 'totalStock', 'unitCost']); }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${baseType === 'INVENTORY' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}
                    >
                      Inventory
                    </button>
                    <button 
                      onClick={() => { setBaseType('SALES'); setSelectedColumns(['date', 'productName', 'quantity', 'profit']); }}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${baseType === 'SALES' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-slate-50 text-slate-500 border-slate-100 hover:border-slate-300'}`}
                    >
                      Sales
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-2">Visible Columns</label>
                  <div className="space-y-1 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                    {currentColumns.map(col => (
                      <label key={col.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 cursor-pointer text-sm">
                        <input 
                          type="checkbox" 
                          checked={selectedColumns.includes(col.id)}
                          onChange={() => toggleColumn(col.id)}
                          className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                        />
                        <span className={selectedColumns.includes(col.id) ? 'font-bold text-slate-900' : 'text-slate-500'}>
                          {col.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100">
                  <h4 className="text-[10px] font-black uppercase text-slate-400 mb-3">Filters</h4>
                  <div className="space-y-3">
                    <select 
                      value={filters.category || ''}
                      onChange={e => setFilters(p => ({ ...p, category: e.target.value || undefined }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">All Categories</option>
                      {[...new Set(items.map(i => i.category))].map(cat => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                    <select 
                      value={filters.supplierId || ''}
                      onChange={e => setFilters(p => ({ ...p, supplierId: e.target.value || undefined }))}
                      className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                      <option value="">All Suppliers</option>
                      {suppliers.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                    <div className="grid grid-cols-2 gap-2">
                      <input 
                        type="date" 
                        value={filters.startDate || ''}
                        onChange={e => setFilters(p => ({ ...p, startDate: e.target.value || undefined }))}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] outline-none"
                      />
                      <input 
                        type="date" 
                        value={filters.endDate || ''}
                        onChange={e => setFilters(p => ({ ...p, endDate: e.target.value || undefined }))}
                        className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-[10px] outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 space-y-3">
                <button 
                  onClick={handleSave}
                  className="w-full py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-md active:scale-[0.98]"
                >
                  Save Configuration
                </button>
                <button 
                  onClick={handleExport}
                  className="w-full py-3 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-md active:scale-[0.98] flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-file-excel"></i> Export CSV
                </button>
              </div>
            </div>
          </div>

          {/* Preview Panel */}
          <div className="lg:col-span-3 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[600px] flex flex-col">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900">Report Preview</h3>
                  <p className="text-xs text-slate-400">Showing {reportData.length} records based on configuration</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold text-slate-400 uppercase">Sort By:</span>
                  <select 
                    value={sortBy}
                    onChange={e => setSortBy(e.target.value)}
                    className="p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs outline-none font-medium"
                  >
                    <option value="">No Sorting</option>
                    {currentColumns.map(col => (
                      <option key={col.id} value={col.id}>{col.label}</option>
                    ))}
                  </select>
                  <button 
                    onClick={() => setSortOrder(p => p === 'asc' ? 'desc' : 'asc')}
                    className="p-2 w-8 h-8 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 hover:bg-slate-100 transition-all"
                  >
                    <i className={`fa-solid fa-arrow-${sortOrder === 'asc' ? 'up' : 'down'}-wide-short text-xs`}></i>
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-widest sticky top-0 z-10">
                    <tr>
                      {selectedColumns.map(colId => (
                        <th key={colId} className="px-6 py-4 border-b border-slate-100">
                          {currentColumns.find(c => c.id === colId)?.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {reportData.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        {selectedColumns.map(colId => {
                          const val = row[colId];
                          const isCurrency = colId.includes('Price') || colId.includes('Cost') || colId.includes('Revenue') || colId.includes('Profit') || colId.includes('Value');
                          
                          return (
                            <td key={colId} className={`px-6 py-4 ${isCurrency ? 'font-bold text-slate-900' : 'text-slate-600'}`}>
                              {isCurrency && typeof val === 'number' ? `NLe ${val.toLocaleString(undefined, { minimumFractionDigits: 2 })}` : (val || '-')}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                    {reportData.length === 0 && (
                      <tr>
                        <td colSpan={selectedColumns.length} className="px-6 py-20 text-center text-slate-400 italic">
                          No data matches your current filter criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
                 <div className="text-xs text-slate-400">
                   Report generated locally based on application state.
                 </div>
                 {baseType === 'SALES' && (
                   <div className="text-xs font-bold text-indigo-600">
                     Total Profit: NLe {reportData.reduce((sum, d) => sum + (d.profit || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                   </div>
                 )}
                 {baseType === 'INVENTORY' && (
                   <div className="text-xs font-bold text-indigo-600">
                     Total Asset Value: NLe {reportData.reduce((sum, d) => sum + (d.totalValue || 0), 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                   </div>
                 )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomReportBuilder;
