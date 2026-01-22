
import React from 'react';
import { InventoryItem, Supplier } from '../types';

interface Props {
  items: InventoryItem[];
  suppliers: Supplier[];
  onSelectItem: (item: InventoryItem) => void;
  onAdjustStock: (item: InventoryItem) => void;
  selectedIds: string[];
  onToggleSelect: (id: string) => void;
  onToggleSelectAll: () => void;
}

const InventoryTable: React.FC<Props> = ({
  items,
  suppliers,
  onSelectItem,
  onAdjustStock,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll
}) => {
  const allSelected = items.length > 0 && selectedIds.length === items.length;

  return (
    <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-slate-200">
      <table className="w-full text-left border-collapse">
        <thead className="bg-[#D3544B] text-white border-b border-slate-200">
          <tr>
            <th className="px-3 py-3 w-10">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={onToggleSelectAll}
                className="w-4 h-4 rounded border-white text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
            </th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider">NO</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider">Image</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider">Items NO</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-center">CTNS</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-center">PCS</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-center">total pcs</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-right">RMB</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-center">CBM</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-right">Cost in NLS</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-right">CTN PRICE</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-right">Sales Price</th>
            <th className="px-3 py-3 text-xs font-bold uppercase tracking-wider text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 font-medium text-slate-800">
          {items.map((item, index) => {
            const isLow = item.totalStock <= item.lowStockThreshold;
            const isSelected = selectedIds.includes(item.id);

            return (
              <tr
                key={item.id}
                className={`transition-all hover:bg-slate-50 ${isSelected ? 'bg-blue-50' : ''}`}
              >
                <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => onToggleSelect(item.id)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                  />
                </td>
                <td className="px-3 py-3 text-sm text-center">{index + 1}</td>
                <td className="px-3 py-3 text-center" onClick={(e) => e.stopPropagation()}>
                  <div className="w-10 h-10 rounded bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden mx-auto">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <i className="fa-regular fa-image text-slate-300"></i>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-sm">
                  <div className="flex flex-col">
                    <span className="font-bold">{item.name}</span>
                    <span className="text-[10px] text-slate-500">{item.sku}</span>
                  </div>
                </td>
                <td className="px-3 py-3 text-sm text-center font-bold">{item.cartons || 0}</td>
                <td className="px-3 py-3 text-sm text-center">{item.piecesPerCarton || 0}</td>
                <td className="px-3 py-3 text-sm text-center bg-orange-50 font-bold text-orange-700">
                  {item.totalStock}
                </td>
                <td className="px-3 py-3 text-sm text-right">{item.unitCost?.toFixed(2)}</td>
                <td className="px-3 py-3 text-sm text-center">{item.cbm?.toFixed(3)}</td>
                <td className="px-3 py-3 text-sm text-right">{item.costInNls?.toFixed(2)}</td>
                <td className="px-3 py-3 text-sm text-right">{item.cartonPrice?.toFixed(2)}</td>
                <td className="px-3 py-3 text-sm text-right font-bold text-emerald-600">{item.sellingPrice?.toFixed(2)}</td>
                <td className="px-3 py-3 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      onClick={() => onAdjustStock(item)}
                      className="p-1.5 text-slate-400 hover:text-orange-600 hover:bg-orange-50 rounded transition-all"
                      title="Stock In/Out"
                    >
                      <i className="fa-solid fa-arrow-right-arrow-left"></i>
                    </button>
                    <button
                      onClick={() => onSelectItem(item)}
                      className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded transition-all"
                      title="Edit Product"
                    >
                      <i className="fa-solid fa-pen"></i>
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
          {items.length === 0 && (
            <tr>
              <td colSpan={13} className="px-6 py-12 text-center text-slate-400">
                <i className="fa-solid fa-inbox text-4xl mb-3 block"></i>
                No items found. Start by adding some stock.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
};

export default InventoryTable;
