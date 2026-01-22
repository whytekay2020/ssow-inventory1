-- Suppliers table
CREATE TABLE IF NOT EXISTS suppliers (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT NOT NULL,
  "contactPerson" TEXT,
  "address" TEXT,
  "performanceRating" REAL DEFAULT 0,
  "averageDeliveryDays" INTEGER DEFAULT 0,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Inventory items table
CREATE TABLE IF NOT EXISTS inventory_items (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "sku" TEXT UNIQUE NOT NULL,
  "description" TEXT,
  "image" TEXT,
  "category" TEXT NOT NULL,
  "unitCost" REAL NOT NULL,
  "sellingPrice" REAL NOT NULL,
  "lowStockThreshold" INTEGER DEFAULT 5,
  "supplierId" TEXT REFERENCES suppliers("id"),
  "totalStock" INTEGER DEFAULT 0,
  "totalRevenue" REAL DEFAULT 0,
  "totalCost" REAL DEFAULT 0,
  "cartons" INTEGER DEFAULT 0,
  "piecesPerCarton" INTEGER DEFAULT 0,
  "cbm" REAL DEFAULT 0,
  "costInNls" REAL DEFAULT 0,
  "cartonPrice" REAL DEFAULT 0,
  "dateAdded" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
  "id" TEXT PRIMARY KEY,
  "productId" TEXT NOT NULL REFERENCES inventory_items("id"),
  "type" TEXT NOT NULL CHECK("type" IN ('IN', 'OUT', 'ADJUSTMENT')),
  "quantity" INTEGER NOT NULL,
  "cartonQuantity" REAL DEFAULT 0,
  "unitCost" REAL NOT NULL,
  "sellingPrice" REAL,
  "date" TIMESTAMPTZ NOT NULL,
  "supplierId" TEXT REFERENCES suppliers("id"),
  "reason" TEXT,
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Custom reports table
CREATE TABLE IF NOT EXISTS custom_reports (
  "id" TEXT PRIMARY KEY,
  "name" TEXT NOT NULL,
  "baseType" TEXT NOT NULL CHECK("baseType" IN ('INVENTORY', 'SALES')),
  "columns" TEXT NOT NULL,
  "filters" TEXT,
  "sortBy" TEXT,
  "sortOrder" TEXT CHECK("sortOrder" IN ('asc', 'desc')),
  "createdAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- App settings table
CREATE TABLE IF NOT EXISTS app_settings (
  "id" SERIAL PRIMARY KEY,
  "ownerName" TEXT,
  "ownerPhoneNumber" TEXT,
  "enableWhatsAppAlerts" BOOLEAN DEFAULT FALSE,
  "updatedAt" TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Insert default settings if none exist
INSERT INTO app_settings ("id", "ownerName", "ownerPhoneNumber", "enableWhatsAppAlerts")
VALUES (1, '', '', FALSE)
ON CONFLICT ("id") DO NOTHING;
