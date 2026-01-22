import { InventoryItem, Supplier, Transaction, CustomReport, AppSettings } from '../types';

export interface BackupData {
  version: string;
  timestamp: string;
  items: InventoryItem[];
  suppliers: Supplier[];
  transactions: Transaction[];
  reports: CustomReport[];
  settings: AppSettings;
}

export const exportAllData = (
  items: InventoryItem[],
  suppliers: Supplier[],
  transactions: Transaction[],
  reports: CustomReport[],
  settings: AppSettings
): string => {
  const backup: BackupData = {
    version: '1.0',
    timestamp: new Date().toISOString(),
    items,
    suppliers,
    transactions,
    reports,
    settings,
  };

  return JSON.stringify(backup, null, 2);
};

export const downloadBackup = (
  items: InventoryItem[],
  suppliers: Supplier[],
  transactions: Transaction[],
  reports: CustomReport[],
  settings: AppSettings
) => {
  const backupJson = exportAllData(items, suppliers, transactions, reports, settings);
  const blob = new Blob([backupJson], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.setAttribute('href', url);
  link.setAttribute('download', `smartstock_backup_${new Date().toISOString().split('T')[0]}.json`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const importBackup = async (file: File): Promise<BackupData> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const backup: BackupData = JSON.parse(content);
        
        // Validate backup structure
        if (!backup.items || !backup.suppliers || !backup.transactions || !backup.reports || !backup.settings) {
          throw new Error('Invalid backup file format');
        }
        
        resolve(backup);
      } catch (error) {
        reject(new Error('Failed to parse backup file. Please ensure it is a valid SmartStock backup file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read backup file'));
    reader.readAsText(file);
  });
};

export const saveBackupToLocalStorage = (
  items: InventoryItem[],
  suppliers: Supplier[],
  transactions: Transaction[],
  reports: CustomReport[],
  settings: AppSettings
) => {
  try {
    const backup = exportAllData(items, suppliers, transactions, reports, settings);
    localStorage.setItem('smartstock_backup', backup);
    localStorage.setItem('smartstock_backup_timestamp', new Date().toISOString());
    return true;
  } catch (error) {
    console.error('Failed to save backup to localStorage:', error);
    return false;
  }
};

export const loadBackupFromLocalStorage = (): BackupData | null => {
  try {
    const backupStr = localStorage.getItem('smartstock_backup');
    if (!backupStr) return null;
    
    const backup: BackupData = JSON.parse(backupStr);
    return backup;
  } catch (error) {
    console.error('Failed to load backup from localStorage:', error);
    return null;
  }
};
