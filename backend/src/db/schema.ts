export const createTables = (db: any) => {
  // Suppliers table
  db.run(`
    CREATE TABLE IF NOT EXISTS suppliers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      contactPerson TEXT,
      address TEXT,
      performanceRating REAL DEFAULT 0,
      averageDeliveryDays INTEGER DEFAULT 0,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Inventory items table
  db.run(`
    CREATE TABLE IF NOT EXISTS inventory_items (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      sku TEXT UNIQUE NOT NULL,
      description TEXT,
      image TEXT,
      category TEXT NOT NULL,
      unitCost REAL NOT NULL,
      sellingPrice REAL NOT NULL,
      lowStockThreshold INTEGER DEFAULT 5,
      supplierId TEXT,
      totalStock INTEGER DEFAULT 0,
      totalRevenue REAL DEFAULT 0,
      totalCost REAL DEFAULT 0,
      cartons INTEGER DEFAULT 0,
      piecesPerCarton INTEGER DEFAULT 0,
      cbm REAL DEFAULT 0,
      costInNls REAL DEFAULT 0,
      cartonPrice REAL DEFAULT 0,
      dateAdded TEXT DEFAULT CURRENT_TIMESTAMP,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (supplierId) REFERENCES suppliers(id)
    )
  `);

  // Migration: Add columns if they don't exist (for existing databases)
  const columnsToAdd = [
    { name: 'cartons', type: 'INTEGER DEFAULT 0' },
    { name: 'piecesPerCarton', type: 'INTEGER DEFAULT 0' },
    { name: 'cbm', type: 'REAL DEFAULT 0' },
    { name: 'costInNls', type: 'REAL DEFAULT 0' },
    { name: 'cartonPrice', type: 'REAL DEFAULT 0' }
  ];

  columnsToAdd.forEach(col => {
    db.run(`ALTER TABLE inventory_items ADD COLUMN ${col.name} ${col.type}`, (err: any) => {
      // Ignore error if column already exists
      if (err && !err.message.includes('duplicate column')) {
        // console.error(\`Error adding column \${col.name}: \`, err); 
      }
    });
  });

  // Migration for transactions
  db.run(`ALTER TABLE transactions ADD COLUMN cartonQuantity REAL DEFAULT 0`, (err: any) => {
    if (err && !err.message.includes('duplicate column')) {
      // ignore
    }
  });

  // Transactions table
  db.run(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      productId TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('IN', 'OUT', 'ADJUSTMENT')),
      quantity INTEGER NOT NULL,
      cartonQuantity REAL DEFAULT 0,
      unitCost REAL NOT NULL,
      sellingPrice REAL,
      date TEXT NOT NULL,
      supplierId TEXT,
      reason TEXT,
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (productId) REFERENCES inventory_items(id),
      FOREIGN KEY (supplierId) REFERENCES suppliers(id)
    )
  `);

  // Custom reports table
  db.run(`
    CREATE TABLE IF NOT EXISTS custom_reports (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      baseType TEXT NOT NULL CHECK(baseType IN ('INVENTORY', 'SALES')),
      columns TEXT NOT NULL,
      filters TEXT,
      sortBy TEXT,
      sortOrder TEXT CHECK(sortOrder IN ('asc', 'desc')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // App settings table
  db.run(`
    CREATE TABLE IF NOT EXISTS app_settings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ownerName TEXT,
      ownerPhoneNumber TEXT,
      enableWhatsAppAlerts INTEGER DEFAULT 0,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Insert default settings if none exist
  db.run(`
    INSERT OR IGNORE INTO app_settings (id, ownerName, ownerPhoneNumber, enableWhatsAppAlerts)
    VALUES (1, '', '', 0)
  `);
};
