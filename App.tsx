
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { InventoryItem, Transaction, Supplier, AIAnalysisResult, AppSettings, CustomReport } from './types';
import InventoryTable from './components/InventoryTable';
import StockModal from './components/StockModal';
import AddProductModal from './components/AddProductModal';
import SupplierModal from './components/SupplierModal';
import AIInsights from './components/AIInsights';
import BulkActionModal from './components/BulkActionModal';
import SettingsView from './components/SettingsView';
import SalesReport from './components/SalesReport';
import AdjustmentModal from './components/AdjustmentModal';
import CustomReportBuilder from './components/CustomReportBuilder';
import BackupRestore from './components/BackupRestore';
import SmartImportModal from './components/SmartImportModal';
import { analyzeInventory } from './services/geminiService';
import { exportToCSV } from './utils/excelUtils';
import { inventoryApi, suppliersApi, transactionsApi, reportsApi, settingsApi } from './services/api';

const DEFAULT_SUPPLIERS: Supplier[] = [
  {
    id: 'sup-1',
    name: 'Global Logistics Corp',
    email: 'sales@global-logistics.com',
    phone: '+232 76 000001',
    contactPerson: 'James Conteh',
    address: '15 Wilkinson Road, Freetown',
    performanceRating: 4.8,
    averageDeliveryDays: 3
  },
  {
    id: 'sup-2',
    name: 'Precision Parts Ltd',
    email: 'orders@precision-parts.net',
    phone: '+232 77 000002',
    contactPerson: 'Sarah Bangura',
    address: '32 Siaka Stevens Street, Freetown',
    performanceRating: 4.2,
    averageDeliveryDays: 5
  },
];

const CATEGORIES = [
  "Electronics",
  "Electrical Components",
  "Solar Energy Systems",
  "Power Backup & UPS",
  "Lighting Solutions",
  "Cables & Wiring",
  "Testing Equipment",
  "Other"
];

const DEFAULT_SETTINGS: AppSettings = {
  ownerName: '',
  ownerPhoneNumber: '',
  enableWhatsAppAlerts: false
};

type View = 'dashboard' | 'inventory' | 'suppliers' | 'analytics' | 'reports' | 'settings';

const App: React.FC = () => {
  // Navigation State
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [analyticsTab, setAnalyticsTab] = useState<'overview' | 'reports'>('overview');

  // State initialization
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savedReports, setSavedReports] = useState<CustomReport[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [isInitialLoadDone, setIsInitialLoadDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<'IN' | 'OUT' | 'ADD_PRODUCT' | 'BULK' | 'ADD_SUPPLIER' | 'ADJUST' | null>(null);
  const [isSmartImportOpen, setIsSmartImportOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [adjustingItem, setAdjustingItem] = useState<InventoryItem | null>(null);
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  // Filtering State
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('');

  // Load data from backend API on mount, with localStorage fallback
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // Try to load from backend first
        let itemsData = [], suppliersData = [], transactionsData = [], reportsData = [], settingsData = DEFAULT_SETTINGS;
        let backendSuccess = false;

        let lastError: any = null;

        try {
          [itemsData, suppliersData, transactionsData, reportsData, settingsData] =
            await Promise.all([
              inventoryApi.getAll(),
              suppliersApi.getAll(),
              transactionsApi.getAll(),
              reportsApi.getAll(),
              settingsApi.get(),
            ]);
          backendSuccess = true;
        } catch (apiErr: any) {
          console.warn('Backend connection failed:', apiErr);
          lastError = apiErr;
        }

        // If backend request was successful (even if data is empty), use it
        if (backendSuccess) {
          setItems(itemsData || []);
          setSuppliers(suppliersData?.length > 0 ? suppliersData : DEFAULT_SUPPLIERS);
          setTransactions(transactionsData || []);
          setSavedReports(reportsData || []);
          setSettings(settingsData || DEFAULT_SETTINGS);
        } else {
          // Fallback to localStorage ONLY if backend request failed
          try {
            const savedItems = localStorage.getItem('inventory_items');
            const savedSuppliers = localStorage.getItem('inventory_suppliers');
            const savedTransactions = localStorage.getItem('inventory_transactions');
            const savedReports = localStorage.getItem('inventory_custom_reports');
            const savedSettings = localStorage.getItem('app_settings');

            setItems(savedItems ? JSON.parse(savedItems) : []);
            setSuppliers(savedSuppliers ? JSON.parse(savedSuppliers) : DEFAULT_SUPPLIERS);
            setTransactions(savedTransactions ? JSON.parse(savedTransactions) : []);
            setSavedReports(savedReports ? JSON.parse(savedReports) : []);
            setSettings(savedSettings ? JSON.parse(savedSettings) : DEFAULT_SETTINGS);

            const status = lastError?.status ? ` [Status ${lastError.status}]` : '';
            const msg = lastError?.message || lastError?.toString() || 'Unknown error';
            setError(`[v1.2] Backend unavailable:${status} ${msg} - Using local storage.`);
            console.error('FRONTEND_LOAD_ERROR:', lastError);
          } catch (localErr) {
            // If localStorage also fails, use defaults
            setItems([]);
            setSuppliers(DEFAULT_SUPPLIERS);
            setTransactions([]);
            setSavedReports([]);
            setSettings(DEFAULT_SETTINGS);
            setError('Unable to load data. Starting with empty inventory.');
          }
        }
      } catch (err: any) {
        console.error('Failed to load data:', err);
        // Try localStorage fallback
        try {
          const savedItems = localStorage.getItem('inventory_items');
          const savedSuppliers = localStorage.getItem('inventory_suppliers');
          const savedTransactions = localStorage.getItem('inventory_transactions');
          const savedReports = localStorage.getItem('inventory_custom_reports');
          const savedSettings = localStorage.getItem('app_settings');

          setItems(savedItems ? JSON.parse(savedItems) : []);
          setSuppliers(savedSuppliers ? JSON.parse(savedSuppliers) : DEFAULT_SUPPLIERS);
          setTransactions(savedTransactions ? JSON.parse(savedTransactions) : []);
          setSavedReports(savedReports ? JSON.parse(savedReports) : []);
          setSettings(savedSettings ? JSON.parse(savedSettings) : DEFAULT_SETTINGS);

          setError('Backend unavailable - using local storage. Start backend server for full functionality.');
        } catch (localErr) {
          setItems([]);
          setSuppliers(DEFAULT_SUPPLIERS);
          setTransactions([]);
          setSavedReports([]);
          setSettings(DEFAULT_SETTINGS);
          setError('Unable to load data. Starting with empty inventory.');
        }
      } finally {
        setLoading(false);
        setIsInitialLoadDone(true);
      }
    };

    loadData();
  }, []);

  const runAnalysis = useCallback(async () => {
    if (items.length === 0) return;
    setIsAnalyzing(true);
    const result = await analyzeInventory(items, suppliers);
    setAiAnalysis(result);
    setIsAnalyzing(false);
  }, [items, suppliers]);

  // Sync to localStorage as backup (works even without backend)
  useEffect(() => {
    if (!isInitialLoadDone) return;

    try {
      localStorage.setItem('inventory_items', JSON.stringify(items));
      localStorage.setItem('inventory_transactions', JSON.stringify(transactions));
      localStorage.setItem('inventory_suppliers', JSON.stringify(suppliers));
      localStorage.setItem('inventory_custom_reports', JSON.stringify(savedReports));
      localStorage.setItem('app_settings', JSON.stringify(settings));

      // Create automatic backup every 10 minutes (throttled)
      const backupKey = 'last_backup_timestamp';
      const lastBackup = localStorage.getItem(backupKey);
      const now = Date.now();
      const backupInterval = 10 * 60 * 1000; // 10 minutes

      if (!lastBackup || (now - parseInt(lastBackup)) > backupInterval) {
        try {
          // Save comprehensive backup to localStorage
          const backup = {
            version: '1.0',
            timestamp: new Date().toISOString(),
            items,
            suppliers,
            transactions,
            reports: savedReports,
            settings,
          };
          localStorage.setItem('smartstock_backup', JSON.stringify(backup));
          localStorage.setItem(backupKey, now.toString());
        } catch (e) {
          console.warn('Auto-backup failed:', e);
        }
      }
    } catch (e: any) {
      console.error('localStorage sync failed:', e);
    }
  }, [items, transactions, suppliers, savedReports, settings, isInitialLoadDone]);

  // Function to reload data after restore
  const handleDataRestored = async () => {
    try {
      setLoading(true);
      const [itemsData, suppliersData, transactionsData, reportsData, settingsData] = await Promise.all([
        inventoryApi.getAll().catch(() => []),
        suppliersApi.getAll().catch(() => []),
        transactionsApi.getAll().catch(() => []),
        reportsApi.getAll().catch(() => []),
        settingsApi.get().catch(() => DEFAULT_SETTINGS),
      ]);

      setItems(itemsData);
      setSuppliers(suppliersData.length > 0 ? suppliersData : DEFAULT_SUPPLIERS);
      setTransactions(transactionsData);
      setSavedReports(reportsData);
      setSettings(settingsData || DEFAULT_SETTINGS);
    } catch (err: any) {
      console.error('Failed to reload data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initial analysis
  useEffect(() => {
    if (items.length > 0 && !aiAnalysis) {
      runAnalysis();
    }
  }, [items.length, aiAnalysis, runAnalysis]);

  // Filtered items logic
  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.sku.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = categoryFilter === '' || item.category === categoryFilter;
      const matchesSupplier = supplierFilter === '' || item.supplierId === supplierFilter;

      return matchesSearch && matchesCategory && matchesSupplier;
    });
  }, [items, searchQuery, categoryFilter, supplierFilter]);

  const handleToggleSelect = (id: string) => {
    setSelectedItemIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAll = () => {
    setSelectedItemIds(prev =>
      prev.length === filteredItems.length ? [] : filteredItems.map(i => i.id)
    );
  };

  const handleAddProduct = async (
    product: Omit<InventoryItem, 'totalStock' | 'totalRevenue' | 'totalCost'> & { initialStock?: number }
  ) => {
    const stock = product.initialStock || 0;
    const costValue = stock * product.unitCost;

    const newItem: InventoryItem = {
      ...product,
      totalStock: stock,
      totalRevenue: 0,
      totalCost: costValue,
      dateAdded: product.dateAdded || new Date().toISOString().split('T')[0],
    };

    try {
      await inventoryApi.create(newItem);
    } catch (err: any) {
      console.warn('Backend save failed, using localStorage:', err);
    }

    // Update state regardless of backend success
    setItems(prev => {
      const updated = [...prev, newItem];
      try {
        localStorage.setItem('inventory_items', JSON.stringify(updated));
      } catch (e) {
        console.error('localStorage save failed:', e);
      }
      return updated;
    });

    if (stock > 0) {
      const initialTransaction: Transaction = {
        id: crypto.randomUUID(),
        productId: newItem.id,
        type: 'IN',
        quantity: stock,
        unitCost: product.unitCost,
        date: new Date().toISOString(),
        supplierId: product.supplierId,
      };

      try {
        await transactionsApi.create(initialTransaction);
      } catch (err: any) {
        console.warn('Backend transaction save failed, using localStorage:', err);
      }

      setTransactions(prev => {
        const updated = [...prev, initialTransaction];
        try {
          localStorage.setItem('inventory_transactions', JSON.stringify(updated));
        } catch (e) {
          console.error('localStorage save failed:', e);
        }
        return updated;
      });
    }

    setActiveModal(null);
  };

  const handleUpdateProduct = async (updatedProduct: any) => {
    try {
      await inventoryApi.update(updatedProduct.id, updatedProduct);
      setItems(prev =>
        prev.map(item => {
          if (item.id === updatedProduct.id) {
            return {
              ...item,
              ...updatedProduct,
              totalStock: item.totalStock,
              totalRevenue: item.totalRevenue,
              totalCost: item.totalCost,
            };
          }
          return item;
        }),
      );
      setActiveModal(null);
      setEditingItem(null);
    } catch (err: any) {
      console.error('Failed to update product:', err);
      alert(`Failed to update product: ${err.message || 'Unknown error'}`);
    }
  };

  const handleEditItem = (item: InventoryItem) => {
    setEditingItem(item);
    setActiveModal('ADD_PRODUCT');
  };

  const handleAdjustItemStock = (item: InventoryItem) => {
    setAdjustingItem(item);
    setActiveModal('ADJUST');
  };

  const handleSaveSupplier = async (supplier: Supplier) => {
    try {
      if (editingSupplier) {
        await suppliersApi.update(supplier.id, supplier);
      } else {
        await suppliersApi.create(supplier);
      }
    } catch (err: any) {
      console.warn('Backend save failed, using localStorage:', err);
    }

    // Update state regardless of backend success
    if (editingSupplier) {
      setSuppliers(prev => {
        const updated = prev.map(s => (s.id === supplier.id ? supplier : s));
        try {
          localStorage.setItem('inventory_suppliers', JSON.stringify(updated));
        } catch (e) {
          console.error('localStorage save failed:', e);
        }
        return updated;
      });
    } else {
      setSuppliers(prev => {
        const updated = [...prev, supplier];
        try {
          localStorage.setItem('inventory_suppliers', JSON.stringify(updated));
        } catch (e) {
          console.error('localStorage save failed:', e);
        }
        return updated;
      });
    }

    setActiveModal(null);
    setEditingSupplier(null);
  };

  const handleEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setActiveModal('ADD_SUPPLIER');
  };

  const handleSaveReport = async (report: CustomReport) => {
    try {
      await reportsApi.create(report);
      setSavedReports(prev => {
        const exists = prev.find(r => r.id === report.id);
        if (exists) {
          return prev.map(r => (r.id === report.id ? report : r));
        }
        return [...prev, report];
      });
    } catch (err: any) {
      console.error('Failed to save report:', err);
      alert(`Failed to save report: ${err.message || 'Unknown error'}`);
    }
  };

  const handleDeleteReport = async (id: string) => {
    if (!confirm("Are you sure you want to delete this report template?")) return;

    try {
      await reportsApi.delete(id);
      setSavedReports(prev => prev.filter(r => r.id !== id));
    } catch (err: any) {
      console.error('Failed to delete report:', err);
      alert(`Failed to delete report: ${err.message || 'Unknown error'}`);
    }
  };

  const handleStockAdjustment = async (data: { quantity: number; type: 'increase' | 'decrease'; reason: string }) => {
    if (!adjustingItem) return;

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      productId: adjustingItem.id,
      type: 'ADJUSTMENT',
      quantity: data.quantity,
      unitCost: adjustingItem.unitCost,
      date: new Date().toISOString(),
      reason: `${data.type === 'increase' ? '+' : '-'}${data.quantity}: ${data.reason}`,
    };

    try {
      await transactionsApi.create(newTransaction);
      setTransactions(prev => [...prev, newTransaction]);

      setItems(prev =>
        prev.map(item => {
          if (item.id === adjustingItem.id) {
            const isIncrease = data.type === 'increase';
            const newStock = isIncrease
              ? item.totalStock + data.quantity
              : Math.max(0, item.totalStock - data.quantity);
            const newCost = isIncrease
              ? item.totalCost + item.unitCost * data.quantity
              : item.totalCost - item.unitCost * data.quantity;

            return {
              ...item,
              totalStock: newStock,
              totalCost: Math.max(0, newCost),
            };
          }
          return item;
        }),
      );

      setActiveModal(null);
      setAdjustingItem(null);
    } catch (err: any) {
      console.error('Failed to adjust stock:', err);
      alert(`Failed to adjust stock: ${err.message || 'Unknown error'}`);
    }
  };

  const handleTransaction = async (data: {
    productId: string;
    quantity: number;
    unitCost: number;
    sellingPrice?: number;
    supplierId?: string;
  }) => {
    const isOut = data.sellingPrice !== undefined;

    const newTransaction: Transaction = {
      id: crypto.randomUUID(),
      productId: data.productId,
      type: isOut ? 'OUT' : 'IN',
      quantity: data.quantity,
      unitCost: data.unitCost,
      sellingPrice: data.sellingPrice,
      date: new Date().toISOString(),
      supplierId: data.supplierId,
    };

    try {
      await transactionsApi.create(newTransaction);
      setTransactions(prev => [...prev, newTransaction]);

      const currentItem = items.find(i => i.id === data.productId);
      if (currentItem && isOut && settings.enableWhatsAppAlerts && settings.ownerPhoneNumber) {
        const totalSale = ((data.sellingPrice || 0) * data.quantity).toFixed(2);
        const newStock = currentItem.totalStock - data.quantity;

        const message =
          `*🔔 New Sale Alert - SmartStock AI* \n\n` +
          `📦 *Product:* ${currentItem.name}\n` +
          `🔢 *Quantity Sold:* ${data.quantity}\n` +
          `💰 *Unit Price:* NLe ${(data.sellingPrice || 0).toFixed(2)}\n` +
          `💵 *Total Value:* NLe ${totalSale}\n` +
          `📊 *Remaining Stock:* ${newStock}\n\n` +
          `_Recorded at ${new Date().toLocaleTimeString()}_`;

        const phone = settings.ownerPhoneNumber.replace(/[^0-9]/g, '');
        const url = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
        window.open(url, '_blank');
      }

      setItems(prev =>
        prev.map(item => {
          if (item.id === data.productId) {
            const newStock = isOut
              ? item.totalStock - data.quantity
              : item.totalStock + data.quantity;
            const newRevenue = isOut
              ? item.totalRevenue + (data.sellingPrice || 0) * data.quantity
              : item.totalRevenue;
            const newCost = !isOut
              ? item.totalCost + data.unitCost * data.quantity
              : item.totalCost;

            return {
              ...item,
              totalStock: Math.max(0, newStock),
              totalRevenue: newRevenue,
              totalCost: newCost,
              unitCost: !isOut ? data.unitCost : item.unitCost,
              sellingPrice: isOut
                ? data.sellingPrice || item.sellingPrice
                : item.sellingPrice,
            };
          }
          return item;
        }),
      );

      setActiveModal(null);
    } catch (err: any) {
      console.error('Failed to record transaction:', err);
      alert(`Failed to record transaction: ${err.message || 'Unknown error'}`);
    }
  };

  const handleBulkUpdate = async (data: {
    unitCost?: number;
    sellingPrice?: number;
    lowStockThreshold?: number;
  }) => {
    try {
      const updatePromises = selectedItemIds.map(itemId => {
        const item = items.find(i => i.id === itemId);
        if (!item) return Promise.resolve();

        const updated = {
          ...item,
          ...(data.unitCost !== undefined && { unitCost: data.unitCost }),
          ...(data.sellingPrice !== undefined && { sellingPrice: data.sellingPrice }),
          ...(data.lowStockThreshold !== undefined && {
            lowStockThreshold: data.lowStockThreshold,
          }),
        };

        return inventoryApi.update(itemId, updated);
      });

      await Promise.all(updatePromises);

      setItems(prev =>
        prev.map(item => {
          if (selectedItemIds.includes(item.id)) {
            return {
              ...item,
              ...(data.unitCost !== undefined && { unitCost: data.unitCost }),
              ...(data.sellingPrice !== undefined && { sellingPrice: data.sellingPrice }),
              ...(data.lowStockThreshold !== undefined && {
                lowStockThreshold: data.lowStockThreshold,
              }),
            };
          }
          return item;
        }),
      );

      setSelectedItemIds([]);
      setActiveModal(null);
    } catch (err: any) {
      console.error('Failed to update items:', err);
      alert(`Failed to update items: ${err.message || 'Unknown error'}`);
    }
  };

  const firstSelectedItem = useMemo(() => {
    if (selectedItemIds.length === 0) return null;
    return items.find(item => item.id === selectedItemIds[0]) || null;
  }, [selectedItemIds, items]);

  const totalInventoryValue = items.reduce((sum, i) => sum + (i.totalStock * i.unitCost), 0);
  const totalRevenue = items.reduce((sum, i) => sum + i.totalRevenue, 0);
  const totalLifetimeCost = items.reduce((sum, i) => sum + i.totalCost, 0);
  const totalUnits = items.reduce((sum, i) => sum + i.totalStock, 0);
  const lowStockCount = items.filter(i => i.totalStock <= i.lowStockThreshold).length;

  const NavItem = ({ view, icon, label }: { view: View; icon: string; label: string }) => (
    <button
      onClick={() => setCurrentView(view)}
      className={`w-full text-left p-3 rounded-lg font-medium flex items-center gap-3 transition-all ${currentView === view ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/20' : 'text-slate-400 hover:bg-white/5 hover:text-white'
        }`}
    >
      <i className={`fa-solid ${icon} w-5`}></i> {label}
    </button>
  );

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading inventory data...</p>
          <p className="text-slate-400 text-sm mt-2">Connecting to backend server</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50">
      {error && (
        <div className="fixed top-0 left-0 right-0 bg-yellow-50 border-b border-yellow-200 p-3 z-50">
          <div className="max-w-7xl mx-auto flex items-center justify-between">
            <div className="flex items-center gap-2">
              <i className="fa-solid fa-triangle-exclamation text-yellow-600"></i>
              <p className="text-yellow-800 text-sm font-medium">
                {error}
                <button
                  onClick={() => alert(`Detailed Error:\n${error}\n\nPlease check browser console (F12) for more details.`)}
                  className="ml-2 underline text-[10px] font-bold"
                >
                  Show Info
                </button>
              </p>
            </div>
            <button
              onClick={() => setError(null)}
              className="text-yellow-600 hover:text-yellow-800"
            >
              <i className="fa-solid fa-times"></i>
            </button>
          </div>
        </div>
      )}
      <aside className="hidden md:flex w-64 bg-slate-900 text-white p-6 flex-col sticky top-0 h-screen z-50">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center">
            <i className="fa-solid fa-layer-group text-xl"></i>
          </div>
          <h1 className="text-xl font-bold tracking-tight">SmartStock <span className="text-blue-500">AI</span></h1>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem view="dashboard" icon="fa-house" label="Dashboard" />
          <NavItem view="inventory" icon="fa-box" label="Inventory" />
          <NavItem view="suppliers" icon="fa-truck-fast" label="Suppliers" />
          <NavItem view="analytics" icon="fa-chart-line" label="Analytics" />
          <NavItem view="reports" icon="fa-file-invoice" label="Custom Reports" />
          <NavItem view="settings" icon="fa-gear" label="Settings" />
        </nav>

        <div className="pt-6 border-t border-white/10 mt-6 space-y-4">
          <button
            onClick={() => exportToCSV(items, suppliers)}
            className="w-full p-3 rounded-lg bg-emerald-600/20 text-emerald-400 border border-emerald-600/30 hover:bg-emerald-600/30 transition-all font-bold flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-file-excel"></i> Export Excel
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 md:p-8 max-w-7xl mx-auto w-full space-y-8 pb-24 md:pb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-black text-slate-900 capitalize">{currentView === 'reports' ? 'Report Builder' : currentView}</h1>
            <p className="text-slate-500 text-sm">Real-time inventory overview & control</p>
          </div>
          <div className="flex items-center gap-3">
            <button onClick={() => setActiveModal('IN')} className="px-4 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-all text-sm shadow-md">
              <i className="fa-solid fa-plus mr-2"></i> Stock In
            </button>
            <button onClick={() => setActiveModal('OUT')} className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold hover:bg-emerald-700 transition-all text-sm shadow-md">
              <i className="fa-solid fa-minus mr-2"></i> Stock Out
            </button>
          </div>
        </div>

        {currentView === 'dashboard' && (
          <div className="space-y-8 animate-in fade-in duration-500">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 ring-2 ring-blue-500/10">
                <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Asset Value</div>
                <div className="text-2xl font-black text-slate-900">NLe {totalInventoryValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1"><i className="fa-solid fa-circle-info"></i> Total current stock @ cost</div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Revenue</div>
                <div className="text-2xl font-black text-emerald-600">NLe {totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1"><i className="fa-solid fa-arrow-trend-up"></i> All-time sales revenue</div>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                <div className="text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Stock Units</div>
                <div className="text-2xl font-black text-slate-900">{totalUnits.toLocaleString()}</div>
                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1"><i className="fa-solid fa-boxes-stacked"></i> Items across all categories</div>
              </div>
              <div className={`p-6 rounded-2xl shadow-sm border transition-all ${lowStockCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-slate-200'}`}>
                <div className={`text-[10px] font-bold uppercase tracking-widest mb-1 ${lowStockCount > 0 ? 'text-red-500' : 'text-slate-500'}`}>Stock Alerts</div>
                <div className={`text-2xl font-black ${lowStockCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>{lowStockCount}</div>
                <div className={`mt-2 text-xs ${lowStockCount > 0 ? 'text-red-400 font-medium' : 'text-slate-400'}`}>Items below threshold</div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
              <div className="xl:col-span-2 space-y-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-bold text-slate-900">Recent Catalog Additions</h3>
                  <button onClick={() => setCurrentView('inventory')} className="text-sm font-bold text-blue-600 hover:text-blue-800">Manage Catalog</button>
                </div>
                <InventoryTable
                  items={items.slice(0, 5)}
                  suppliers={suppliers}
                  selectedIds={[]}
                  onToggleSelect={() => { }}
                  onToggleSelectAll={() => { }}
                  onSelectItem={handleEditItem}
                  onAdjustStock={handleAdjustItemStock}
                />
              </div>
              <div className="xl:col-span-1">
                <AIInsights analysis={aiAnalysis} loading={isAnalyzing} onRefresh={runAnalysis} />
              </div>
            </div>
          </div>
        )}

        {currentView === 'inventory' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-500">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4 md:space-y-0 md:flex items-center gap-4">
              <div className="flex-1 relative">
                <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"></i>
                <input
                  type="text"
                  placeholder="Search by product name or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Categories</option>
                  {CATEGORIES.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <select
                  value={supplierFilter}
                  onChange={(e) => setSupplierFilter(e.target.value)}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Suppliers</option>
                  {suppliers.map(sup => (
                    <option key={sup.id} value={sup.id}>{sup.name}</option>
                  ))}
                </select>
                <button
                  onClick={() => exportToCSV(filteredItems, suppliers)}
                  className="px-4 py-2 bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-sm font-bold hover:bg-emerald-200 transition-colors flex items-center gap-2"
                >
                  <i className="fa-solid fa-download"></i> Export
                </button>
                <button
                  onClick={() => setIsSmartImportOpen(true)}
                  className="px-4 py-2 bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg text-sm font-bold hover:bg-indigo-200 transition-colors flex items-center gap-2"
                >
                  <i className="fa-solid fa-wand-magic-sparkles"></i> Smart Import
                </button>
                <button
                  onClick={() => { setEditingItem(null); setActiveModal('ADD_PRODUCT'); }}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-black transition-colors"
                >
                  New Product
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-500 uppercase tracking-widest">{filteredItems.length} Products Found</h2>
              {selectedItemIds.length > 0 && (
                <button onClick={() => setActiveModal('BULK')} className="px-3 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full animate-bounce">
                  Bulk Actions ({selectedItemIds.length})
                </button>
              )}
            </div>

            <InventoryTable
              items={filteredItems}
              suppliers={suppliers}
              selectedIds={selectedItemIds}
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              onSelectItem={handleEditItem}
              onAdjustStock={handleAdjustItemStock}
            />
          </div>
        )}

        {currentView === 'suppliers' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
              <div>
                <h2 className="text-lg font-black text-slate-900">Partner Network</h2>
                <p className="text-xs text-slate-500">Manage supplier relationships and performance</p>
              </div>
              <button
                onClick={() => { setEditingSupplier(null); setActiveModal('ADD_SUPPLIER'); }}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-bold hover:bg-black transition-colors shadow-lg"
              >
                <i className="fa-solid fa-user-plus mr-2"></i> Add Supplier
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {suppliers.map(sup => {
                const supplierItems = items.filter(i => i.supplierId === sup.id);
                const totalStockValue = supplierItems.reduce((sum, i) => sum + (i.totalStock * i.unitCost), 0);
                const recentTransactions = transactions
                  .filter(t => t.supplierId === sup.id && t.type === 'IN')
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .slice(0, 3);

                return (
                  <div key={sup.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden group shadow-sm hover:shadow-md transition-all flex flex-col h-full">
                    <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-white border border-slate-100 flex items-center justify-center text-slate-700 text-xl font-black shadow-sm">
                          {sup.name.charAt(0)}
                        </div>
                        <div>
                          <h3 className="font-bold text-slate-900 leading-tight">{sup.name}</h3>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500 font-bold uppercase mt-1">
                            <span className="text-yellow-500 flex items-center gap-1">
                              <i className="fa-solid fa-star"></i> {sup.performanceRating}
                            </span>
                            <span>•</span>
                            <span>{sup.averageDeliveryDays} Day Delivery</span>
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={() => handleEditSupplier(sup)}
                        className="w-8 h-8 rounded-full hover:bg-white hover:shadow-md text-slate-400 hover:text-blue-600 transition-all flex items-center justify-center"
                      >
                        <i className="fa-solid fa-pen"></i>
                      </button>
                    </div>

                    <div className="p-6 flex-1 space-y-6">
                      <div className="space-y-2 text-sm">
                        <div className="flex items-center gap-3 text-slate-600">
                          <i className="fa-solid fa-user text-slate-400 w-4"></i> {sup.contactPerson || 'N/A'}
                        </div>
                        <div className="flex items-center gap-3 text-slate-600">
                          <i className="fa-solid fa-envelope text-slate-400 w-4"></i> {sup.email}
                        </div>
                        <div className="flex items-center gap-3 text-slate-600">
                          <i className="fa-solid fa-location-dot text-slate-400 w-4"></i> {sup.address || 'No address on file'}
                        </div>
                      </div>

                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
                        <div className="flex justify-between items-end">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Stock Held</span>
                          <span className="text-xs font-black text-blue-600 bg-blue-100 px-2 py-0.5 rounded-md">{supplierItems.length} Products</span>
                        </div>
                        <div>
                          <div className="text-xl font-black text-slate-900">NLe {totalStockValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
                          <p className="text-[10px] text-slate-400">Total value of inventory from this supplier</p>
                        </div>
                      </div>

                      <div>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3">Recent Orders</h4>
                        <div className="space-y-2">
                          {recentTransactions.length > 0 ? recentTransactions.map(t => {
                            const product = items.find(i => i.id === t.productId);
                            return (
                              <div key={t.id} className="flex items-center justify-between text-xs p-2 hover:bg-slate-50 rounded-lg transition-colors border border-transparent hover:border-slate-100">
                                <div className="flex flex-col">
                                  <span className="font-bold text-slate-700">{product?.name || 'Unknown Item'}</span>
                                  <span className="text-[10px] text-slate-400">{new Date(t.date).toLocaleDateString()}</span>
                                </div>
                                <span className="font-mono font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded">
                                  +{t.quantity}
                                </span>
                              </div>
                            );
                          }) : (
                            <div className="text-xs text-slate-400 italic text-center py-2">No recent order history found</div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {currentView === 'analytics' && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex space-x-1 bg-slate-200/50 p-1 rounded-xl w-fit">
              <button
                onClick={() => setAnalyticsTab('overview')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${analyticsTab === 'overview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Overview
              </button>
              <button
                onClick={() => setAnalyticsTab('reports')}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${analyticsTab === 'reports' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                Sales Reports
              </button>
            </div>

            {analyticsTab === 'overview' ? (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">Financial Performance</h3>
                  <div className="space-y-6">
                    <div>
                      <div className="flex justify-between mb-2">
                        <span className="text-sm font-medium text-slate-600">Profit Margin</span>
                        <span className="text-sm font-bold text-emerald-600">
                          {totalRevenue > 0 ? (((totalRevenue - totalLifetimeCost) / totalRevenue) * 100).toFixed(1) : 0}%
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                        <div className="bg-emerald-500 h-full" style={{ width: `${Math.max(0, Math.min(100, (totalRevenue - totalLifetimeCost) / totalRevenue * 100))}%` }}></div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-4">
                      <div className="p-4 bg-slate-50 rounded-xl">
                        <div className="text-[10px] font-bold text-slate-500 uppercase mb-1">Total Purchases</div>
                        <div className="text-lg font-black text-slate-900">NLe {totalLifetimeCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                      </div>
                      <div className="p-4 bg-emerald-50 rounded-xl">
                        <div className="text-[10px] font-bold text-emerald-500 uppercase mb-1">Gross Profit</div>
                        <div className="text-lg font-black text-emerald-600">NLe {(totalRevenue - totalLifetimeCost).toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">Category Distribution</h3>
                  <div className="space-y-4">
                    {CATEGORIES.map(cat => {
                      const count = items.filter(i => i.category === cat).length;
                      const percentage = items.length > 0 ? (count / items.length) * 100 : 0;
                      if (count === 0) return null;
                      return (
                        <div key={cat} className="flex items-center gap-4">
                          <div className="flex-1">
                            <div className="flex justify-between mb-1">
                              <span className="text-xs font-bold text-slate-700">{cat}</span>
                              <span className="text-xs text-slate-400">{count} items</span>
                            </div>
                            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
                              <div className="bg-blue-500 h-full" style={{ width: `${percentage}%` }}></div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <SalesReport transactions={transactions} items={items} />
            )}
          </div>
        )}

        {currentView === 'reports' && (
          <CustomReportBuilder
            items={items}
            transactions={transactions}
            suppliers={suppliers}
            savedReports={savedReports}
            onSaveReport={handleSaveReport}
            onDeleteReport={handleDeleteReport}
          />
        )}

        {currentView === 'settings' && (
          <SettingsView
            settings={settings}
            items={items}
            suppliers={suppliers}
            transactions={transactions}
            reports={savedReports}
            onUpdateSettings={async (newSettings) => {
              try {
                const saved = await settingsApi.update(newSettings);
                setSettings(saved);
              } catch (err: any) {
                console.error('Failed to save settings:', err);
                alert(`Failed to save settings: ${err.message || 'Unknown error'}`);
              }
            }}
            onDataRestored={handleDataRestored}
          />
        )}
      </main>

      {activeModal === 'ADD_PRODUCT' && (
        <AddProductModal
          suppliers={suppliers}
          initialData={editingItem || undefined}
          onClose={() => { setActiveModal(null); setEditingItem(null); }}
          onAdd={editingItem ? handleUpdateProduct : handleAddProduct}
        />
      )}
      {activeModal === 'ADD_SUPPLIER' && (
        <SupplierModal
          initialData={editingSupplier || undefined}
          onClose={() => { setActiveModal(null); setEditingSupplier(null); }}
          onSubmit={handleSaveSupplier}
        />
      )}
      {(activeModal === 'IN' || activeModal === 'OUT') && (
        <StockModal
          type={activeModal}
          items={items}
          suppliers={suppliers}
          onClose={() => setActiveModal(null)}
          onSubmit={handleTransaction}
        />
      )}
      {activeModal === 'BULK' && (
        <BulkActionModal
          count={selectedItemIds.length}
          initialValues={firstSelectedItem ? {
            unitCost: firstSelectedItem.unitCost,
            sellingPrice: firstSelectedItem.sellingPrice,
            lowStockThreshold: firstSelectedItem.lowStockThreshold
          } : undefined}
          onClose={() => setActiveModal(null)}
          onSubmit={handleBulkUpdate}
        />
      )}
      {activeModal === 'ADJUST' && adjustingItem && (
        <AdjustmentModal
          item={adjustingItem}
          onClose={() => { setActiveModal(null); setAdjustingItem(null); }}
          onSubmit={handleStockAdjustment}
        />
      )}

      {isSmartImportOpen && (
        <SmartImportModal
          onClose={() => setIsSmartImportOpen(false)}
          onImportSuccess={handleDataRestored}
        />
      )}

      <footer className="md:hidden fixed bottom-0 inset-x-0 bg-slate-900 border-t border-white/10 p-2 flex justify-around items-center z-40">
        <button onClick={() => setCurrentView('dashboard')} className={`flex flex-col items-center gap-1 ${currentView === 'dashboard' ? 'text-blue-400' : 'text-slate-500'}`}>
          <i className="fa-solid fa-house"></i>
          <span className="text-[10px] font-bold">Home</span>
        </button>
        <button onClick={() => setCurrentView('inventory')} className={`flex flex-col items-center gap-1 ${currentView === 'inventory' ? 'text-blue-400' : 'text-slate-500'}`}>
          <i className="fa-solid fa-box"></i>
          <span className="text-[10px] font-bold">Stock</span>
        </button>
        <button onClick={() => setCurrentView('reports')} className={`flex flex-col items-center gap-1 ${currentView === 'reports' ? 'text-blue-400' : 'text-slate-500'}`}>
          <i className="fa-solid fa-file-invoice"></i>
          <span className="text-[10px] font-bold">Reports</span>
        </button>
        <button onClick={() => setCurrentView('settings')} className={`flex flex-col items-center gap-1 ${currentView === 'settings' ? 'text-blue-400' : 'text-slate-500'}`}>
          <i className="fa-solid fa-gear"></i>
          <span className="text-[10px] font-bold">Settings</span>
        </button>
      </footer>
    </div>
  );
};

export default App;
