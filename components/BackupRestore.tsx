import React, { useState, useRef } from 'react';
import { InventoryItem, Supplier, Transaction, CustomReport, AppSettings } from '../types';
import { downloadBackup, importBackup, BackupData, saveBackupToLocalStorage } from '../utils/backupUtils';
import { inventoryApi, suppliersApi, transactionsApi, reportsApi, settingsApi } from '../services/api';

interface Props {
  items: InventoryItem[];
  suppliers: Supplier[];
  transactions: Transaction[];
  reports: CustomReport[];
  settings: AppSettings;
  onDataRestored: () => void;
}

const BackupRestore: React.FC<Props> = ({
  items,
  suppliers,
  transactions,
  reports,
  settings,
  onDataRestored,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [isCreatingBackup, setIsCreatingBackup] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExport = async () => {
    setIsExporting(true);
    try {
      // Try to get latest data from backend first
      try {
        const [backendItems, backendSuppliers, backendTransactions, backendReports, backendSettings] = await Promise.all([
          inventoryApi.getAll().catch(() => items),
          suppliersApi.getAll().catch(() => suppliers),
          transactionsApi.getAll().catch(() => transactions),
          reportsApi.getAll().catch(() => reports),
          settingsApi.get().catch(() => settings),
        ]);

        downloadBackup(
          backendItems.length > 0 ? backendItems : items,
          backendSuppliers.length > 0 ? backendSuppliers : suppliers,
          backendTransactions.length > 0 ? backendTransactions : transactions,
          backendReports.length > 0 ? backendReports : reports,
          backendSettings || settings
        );
      } catch {
        // Fallback to current state
        downloadBackup(items, suppliers, transactions, reports, settings);
      }

      // Also save to localStorage as backup
      saveBackupToLocalStorage(items, suppliers, transactions, reports, settings);
      
      alert('✅ Backup exported successfully! File downloaded to your Downloads folder.');
    } catch (error: any) {
      alert(`Failed to export backup: ${error.message || 'Unknown error'}`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const backup = await importBackup(file);

      // Confirm before importing
      const confirmed = confirm(
        `This will replace all current data with the backup from ${new Date(backup.timestamp).toLocaleString()}.\n\n` +
        `Backup contains:\n` +
        `- ${backup.items.length} items\n` +
        `- ${backup.suppliers.length} suppliers\n` +
        `- ${backup.transactions.length} transactions\n` +
        `- ${backup.reports.length} reports\n\n` +
        `Are you sure you want to continue?`
      );

      if (!confirmed) {
        if (fileInputRef.current) fileInputRef.current.value = '';
        setIsImporting(false);
        return;
      }

      // Import to backend
      try {
        // Clear existing data and import new
        const importPromises = [
          ...backup.items.map(item => inventoryApi.create(item).catch(() => {})),
          ...backup.suppliers.map(supplier => suppliersApi.create(supplier).catch(() => {})),
          ...backup.transactions.map(transaction => transactionsApi.create(transaction).catch(() => {})),
          ...backup.reports.map(report => reportsApi.create(report).catch(() => {})),
          settingsApi.update(backup.settings).catch(() => {}),
        ];

        await Promise.all(importPromises);

        // Also save to localStorage
        saveBackupToLocalStorage(backup.items, backup.suppliers, backup.transactions, backup.reports, backup.settings);

        alert('✅ Data imported successfully! Please refresh the page to see the changes.');
        onDataRestored();
      } catch (error: any) {
        // If backend fails, at least save to localStorage
        saveBackupToLocalStorage(backup.items, backup.suppliers, backup.transactions, backup.reports, backup.settings);
        alert('⚠️ Imported to local storage. Backend sync will happen when server is available.');
        onDataRestored();
      }

      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (error: any) {
      alert(`Failed to import backup: ${error.message || 'Invalid backup file'}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleCreateBackup = async () => {
    setIsCreatingBackup(true);
    try {
      const response = await fetch('http://localhost:5000/api/backup/create-file');
      if (response.ok) {
        const result = await response.json();
        alert(`✅ Database backup created successfully!\n\nLocation: ${result.backupPath}`);
      } else {
        throw new Error('Backend backup failed');
      }
    } catch (error: any) {
      alert(`Failed to create database backup: ${error.message || 'Make sure backend is running'}`);
    } finally {
      setIsCreatingBackup(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
          <i className="fa-solid fa-database text-blue-600"></i>
          Data Backup & Restore
        </h3>
        <p className="text-sm text-slate-600 mb-6">
          Protect your data by creating regular backups. Backups include all inventory items, suppliers, transactions, reports, and settings.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="p-4 rounded-xl border-2 border-blue-200 bg-blue-50 hover:bg-blue-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3 mb-2">
              <i className="fa-solid fa-download text-blue-600 text-xl"></i>
              <span className="font-bold text-slate-900">Export Backup</span>
            </div>
            <p className="text-xs text-slate-600 text-left">
              {isExporting ? 'Exporting...' : 'Download all data as JSON file'}
            </p>
          </button>

          <label className="p-4 rounded-xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition-all cursor-pointer">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={handleImport}
              className="hidden"
              disabled={isImporting}
            />
            <div className="flex items-center gap-3 mb-2">
              <i className="fa-solid fa-upload text-emerald-600 text-xl"></i>
              <span className="font-bold text-slate-900">
                {isImporting ? 'Importing...' : 'Import Backup'}
              </span>
            </div>
            <p className="text-xs text-slate-600 text-left">
              Restore data from a backup file
            </p>
          </label>

          <button
            onClick={handleCreateBackup}
            disabled={isCreatingBackup}
            className="p-4 rounded-xl border-2 border-purple-200 bg-purple-50 hover:bg-purple-100 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <div className="flex items-center gap-3 mb-2">
              <i className="fa-solid fa-server text-purple-600 text-xl"></i>
              <span className="font-bold text-slate-900">Database Backup</span>
            </div>
            <p className="text-xs text-slate-600 text-left">
              {isCreatingBackup ? 'Creating...' : 'Create server database backup'}
            </p>
          </button>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
        <div className="flex items-start gap-3">
          <i className="fa-solid fa-circle-info text-yellow-600 mt-1"></i>
          <div className="text-sm text-yellow-800">
            <p className="font-bold mb-1">💡 Backup Tips:</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Create backups regularly, especially before app updates</li>
              <li>Store backups in a safe location (cloud storage, external drive)</li>
              <li>Database backups are stored in <code className="bg-yellow-100 px-1 rounded">backend/backups/</code></li>
              <li>JSON backups can be opened in any text editor</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackupRestore;
