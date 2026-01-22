import React, { useState, useRef, useEffect } from 'react';
import { read, utils } from 'xlsx';
import * as pdfjsLib from 'pdfjs-dist';
import { extractProductData } from '../services/geminiService';
import { inventoryApi } from '../services/api';
import { InventoryItem } from '../types';

import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

// Initialize PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

interface Props {
    onClose: () => void;
    onImportSuccess: () => void;
}

type ImportMode = 'EXCEL' | 'AI';

const SmartImportModal: React.FC<Props> = ({ onClose, onImportSuccess }) => {
    const [mode, setMode] = useState<ImportMode>('EXCEL');
    const [isProcessing, setIsProcessing] = useState(false);
    const [parsedItems, setParsedItems] = useState<Partial<InventoryItem>[]>([]);
    const [previewImage, setPreviewImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsProcessing(true);
        setParsedItems([]);
        setPreviewImage(null);

        try {
            if (mode === 'EXCEL') {
                await processExcel(file);
            } else {
                await processAIFile(file);
            }
        } catch (error: any) {
            alert(`Error processing file: ${error.message}`);
        } finally {
            setIsProcessing(false);
            // Reset input so same file can be selected again if needed
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const processExcel = async (file: File) => {
        const data = await file.arrayBuffer();
        const workbook = read(data);
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const jsonData = utils.sheet_to_json(worksheet);

        // Map Excel columns to InventoryItem
        const mappedItems = jsonData.map((row: any) => ({
            name: row['Name'] || row['Product Name'] || row['Item'] || '',
            sku: row['SKU'] || row['Code'] || `GEN-${Math.random().toString(36).substr(2, 6).toUpperCase()}`,
            category: row['Category'] || 'Uncategorized',
            description: row['Description'] || '',
            unitCost: Number(row['Cost'] || row['Unit Cost'] || 0),
            sellingPrice: Number(row['Price'] || row['Selling Price'] || 0),
            totalStock: Number(row['Stock'] || row['Quantity'] || 0),
            supplierId: '', // Default empty
            cartons: Number(row['Cartons'] || 0),
            piecesPerCarton: Number(row['Pieces/Carton'] || 0),
        }));

        setParsedItems(mappedItems);
    };

    const processAIFile = async (file: File) => {
        let base64Image = '';

        if (file.type === 'application/pdf') {
            // Convert first page of PDF to image
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            const page = await pdf.getPage(1);
            const viewport = page.getViewport({ scale: 1.5 });
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d');
            canvas.height = viewport.height;
            canvas.width = viewport.width;

            if (context) {
                await page.render({ canvasContext: context, viewport }).promise;
                base64Image = canvas.toDataURL('image/jpeg');
            }
        } else {
            // Prepare image for AI
            base64Image = await new Promise((resolve) => {
                const reader = new FileReader();
                reader.onload = (e) => resolve(e.target?.result as string);
                reader.readAsDataURL(file);
            });
        }

        setPreviewImage(base64Image);

        // Call Gemini Service
        const aiResults = await extractProductData(base64Image);
        if (aiResults) {
            setParsedItems(aiResults);
        }
    };

    const handleImport = async () => {
        setIsProcessing(true);
        try {
            let successCount = 0;
            for (const item of parsedItems) {
                try {
                    await inventoryApi.create({
                        ...item,
                        id: crypto.randomUUID(),
                        dateAdded: new Date().toISOString(),
                        lowStockThreshold: 5
                    });
                    successCount++;
                } catch (err) {
                    console.error("Failed to import string", item, err);
                }
            }
            alert(`Successfully imported ${successCount} products!`);
            onImportSuccess();
            onClose();
        } catch (error) {
            alert('Import failed. Please checking console for details.');
        } finally {
            setIsProcessing(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
            <div className="bg-white w-full max-w-4xl h-[80vh] rounded-3xl shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-300">

                {/* Header */}
                <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-white flex-shrink-0">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 flex items-center gap-2">
                            <i className="fa-solid fa-robot text-indigo-600"></i> Smart Import
                        </h2>
                        <p className="text-sm text-slate-500">Bulk add products from files or images</p>
                    </div>
                    <button onClick={onClose} className="w-10 h-10 rounded-full hover:bg-slate-100 text-slate-400 transition-colors">
                        <i className="fa-solid fa-xmark text-xl"></i>
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex flex-col md:flex-row">

                    {/* Sidebar / Controls */}
                    <div className="w-full md:w-80 bg-slate-50 border-r border-slate-100 p-6 flex flex-col gap-6 overflow-y-auto">

                        {/* Mode Switcher */}
                        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
                            <button
                                onClick={() => setMode('EXCEL')}
                                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${mode === 'EXCEL' ? 'bg-emerald-100 text-emerald-700' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                Excel / CSV
                            </button>
                            <button
                                onClick={() => setMode('AI')}
                                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${mode === 'AI' ? 'bg-indigo-100 text-indigo-700' : 'text-slate-500 hover:text-slate-700'}`}
                            >
                                AI / Image
                            </button>
                        </div>

                        {/* Upload Area */}
                        <div
                            className={`border-2 border-dashed rounded-2xl h-40 flex flex-col items-center justify-center cursor-pointer transition-all hover:border-blue-400 hover:bg-blue-50 ${isProcessing ? 'opacity-50 pointer-events-none' : 'border-slate-300'}`}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept={mode === 'EXCEL' ? ".xlsx, .xls, .csv" : ".jpg, .png, .jpeg, .pdf"}
                                onChange={handleFileChange}
                                className="hidden"
                            />

                            {isProcessing ? (
                                <div className="flex flex-col items-center">
                                    <i className="fa-solid fa-circle-notch animate-spin text-2xl text-blue-500 mb-2"></i>
                                    <span className="text-xs font-bold text-blue-600">Processing...</span>
                                </div>
                            ) : (
                                <>
                                    <i className={`fa-solid ${mode === 'EXCEL' ? 'fa-file-excel text-emerald-500' : 'fa-wand-magic-sparkles text-indigo-500'} text-3xl mb-3`}></i>
                                    <p className="text-sm font-bold text-slate-600">Click to Upload</p>
                                    <p className="text-xs text-slate-400 mt-1 uppercase tracking-wider">{mode === 'EXCEL' ? 'XLSX, CSV' : 'JPG, PNG, PDF'}</p>
                                </>
                            )}
                        </div>

                        {/* Instructions */}
                        <div className="text-xs text-slate-500 space-y-2">
                            <p className="font-bold text-slate-700">Instructions:</p>
                            {mode === 'EXCEL' ? (
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Supported Columns: Name, SKU, Category, Cost, Price, Stock</li>
                                    <li>First row must be headers</li>
                                </ul>
                            ) : (
                                <ul className="list-disc list-inside space-y-1">
                                    <li>Upload clear images of invoices or product shelves</li>
                                    <li>AI will attempt to read text and identify products</li>
                                    <li>Verify data before importing</li>
                                </ul>
                            )}
                        </div>

                        {previewImage && (
                            <div className="mt-auto">
                                <p className="text-xs font-bold text-slate-700 mb-2">Source Image:</p>
                                <img src={previewImage} alt="Source" className="w-full rounded-lg border border-slate-200 shadow-sm" />
                            </div>
                        )}
                    </div>

                    {/* Main Preview Area */}
                    <div className="flex-1 flex flex-col bg-white overflow-hidden">
                        <div className="flex-1 overflow-auto p-0">
                            {parsedItems.length === 0 ? (
                                <div className="h-full flex flex-col items-center justify-center text-slate-300 p-10 text-center">
                                    <i className="fa-solid fa-table-cells text-6xl mb-4 opacity-20"></i>
                                    <p className="font-bold text-xl text-slate-400">No Data Loaded</p>
                                    <p className="text-sm">Upload a file to see preview here</p>
                                </div>
                            ) : (
                                <table className="w-full text-left border-collapse">
                                    <thead className="sticky top-0 bg-slate-50 z-10 shadow-sm">
                                        <tr>
                                            <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">Product Name</th>
                                            <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">SKU</th>
                                            <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">Cost</th>
                                            <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">Price</th>
                                            <th className="p-4 text-xs font-black text-slate-500 uppercase tracking-wider">Stock</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {parsedItems.map((item, idx) => (
                                            <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                                                <td className="p-4 font-bold text-slate-700">{item.name}</td>
                                                <td className="p-4 font-mono text-xs text-slate-500">{item.sku}</td>
                                                <td className="p-4 text-sm font-medium text-slate-600">{settingsApi ? '¥' : ''}{item.unitCost}</td>
                                                <td className="p-4 text-sm font-medium text-emerald-600">{item.sellingPrice}</td>
                                                <td className="p-4 text-sm font-bold text-blue-600">{item.totalStock}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>

                        {/* Footer Actions */}
                        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
                            <div className="text-sm font-bold text-slate-600">
                                {parsedItems.length > 0 ? `${parsedItems.length} items found` : ''}
                            </div>
                            <div className="flex gap-3">
                                <button
                                    onClick={onClose}
                                    className="px-6 py-3 rounded-xl font-bold text-slate-500 hover:bg-white border border-transparent hover:border-slate-200 transition-all"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleImport}
                                    disabled={parsedItems.length === 0 || isProcessing}
                                    className="px-8 py-3 rounded-xl font-black uppercase tracking-widest bg-slate-900 text-white hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed shadow-lg transition-all active:scale-95"
                                >
                                    Import All
                                </button>
                            </div>
                        </div>
                    </div>

                </div>
            </div>
        </div>
    );
};

export default SmartImportModal;
