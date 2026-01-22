
export type TransactionType = 'IN' | 'OUT' | 'ADJUSTMENT';

export interface Transaction {
  id: string;
  productId: string;
  type: TransactionType;
  quantity: number;
  cartonQuantity?: number;
  unitCost: number;
  sellingPrice?: number;
  date: string;
  supplierId?: string;
  reason?: string; // For manual adjustments
}

export interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  contactPerson: string;
  address: string;
  performanceRating: number; // 0-5 scale
  averageDeliveryDays: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  description: string;
  image?: string;
  category: string;
  unitCost: number;
  sellingPrice: number;
  lowStockThreshold: number;
  supplierId?: string; // Optional
  totalStock: number;
  totalRevenue: number;
  totalCost: number;
  cartons?: number;
  piecesPerCarton?: number;
  cbm?: number;
  costInNls?: number;
  cartonPrice?: number;
  dateAdded: string;
}

export interface AIAnalysisResult {
  criticalAlerts: string[];
  recommendations: Array<{
    productId: string;
    productName: string;
    message: string;
    supplierEmail: string;
    suggestedOrderQty: number;
  }>;
  summary: string;
}

export interface AppSettings {
  ownerName: string;
  ownerPhoneNumber: string;
  enableWhatsAppAlerts: boolean;
}

export type ReportBaseType = 'INVENTORY' | 'SALES';

export interface CustomReport {
  id: string;
  name: string;
  baseType: ReportBaseType;
  columns: string[];
  filters: {
    category?: string;
    supplierId?: string;
    startDate?: string;
    endDate?: string;
  };
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  createdAt: string;
}
