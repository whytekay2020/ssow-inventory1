
import { InventoryItem, Supplier, Transaction } from "../types";

export const exportToCSV = (items: InventoryItem[], suppliers: Supplier[]) => {
  const headers = [
    "ID", "Name", "SKU", "Category", "Current Stock", "Unit Cost (NLe)", 
    "Selling Price (NLe)", "Total Cost Value (NLe)", "Total Revenue Generated (NLe)", "Supplier", "Date Added"
  ];

  const rows = items.map(item => {
    const supplier = suppliers.find(s => s.id === item.supplierId);
    return [
      item.id,
      item.name,
      item.sku,
      item.category,
      item.totalStock,
      item.unitCost,
      item.sellingPrice,
      item.totalCost,
      item.totalRevenue,
      supplier?.name || "Unknown",
      item.dateAdded || "N/A"
    ];
  });

  const csvContent = [
    headers.join(","),
    ...rows.map(r => r.join(","))
  ].join("\n");

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `smartstock_report_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const exportCustomReportCSV = (headers: string[], rows: any[][], filename: string) => {
  const csvContent = [
    headers.join(","),
    ...rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(","))
  ].join("\n");

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", `${filename}_${new Date().toISOString().split('T')[0]}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const generateSalesReportCSV = (transactions: Transaction[], items: InventoryItem[], startDate: string, endDate: string) => {
    const headers = [
        "Date", "Transaction ID", "Product Name", "SKU", "Quantity", "Unit Cost (NLe)", "Selling Price (NLe)", "Total Revenue (NLe)", "Profit (NLe)"
    ];

    const rows = transactions.map(t => {
        const item = items.find(i => i.id === t.productId);
        const revenue = (t.sellingPrice || 0) * t.quantity;
        const profit = revenue - (t.unitCost * t.quantity);
        return [
            new Date(t.date).toLocaleString(),
            t.id,
            item?.name || "Unknown",
            item?.sku || "N/A",
            t.quantity,
            t.unitCost,
            t.sellingPrice || 0,
            revenue,
            profit
        ];
    });

    const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `sales_report_${startDate}_to_${endDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
};
