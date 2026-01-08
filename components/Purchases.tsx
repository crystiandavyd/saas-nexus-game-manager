import React, { useState } from 'react';
import { FileText, Plus, Calendar, User, Search, Save, Trash2, ArrowLeft, FileDown } from 'lucide-react';
import { Supplier, Product, PurchaseOrder, PurchaseOrderItem, ReportType } from '../types';
import { CURRENCY_FORMATTER } from '../constants';

interface PurchasesProps {
  purchases: PurchaseOrder[];
  suppliers: Supplier[];
  products: Product[];
  onAddPurchase: (po: Omit<PurchaseOrder, 'id'>) => void;
  onRequestReport: (type: ReportType) => void;
}

export const Purchases: React.FC<PurchasesProps> = ({ purchases, suppliers, products, onAddPurchase, onRequestReport }) => {
  const [view, setView] = useState<'LIST' | 'FORM'>('LIST');
  
  // Form State
  const [formData, setFormData] = useState({
      supplierId: '',
      invoiceNumber: '',
      date: new Date().toISOString().split('T')[0]
  });
  const [items, setItems] = useState<PurchaseOrderItem[]>([]);
  
  // Item Entry State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [totalItemCost, setTotalItemCost] = useState(0); // Custo total daquele item na nota

  const handleAddItem = () => {
      if (!selectedProductId || quantity <= 0 || totalItemCost < 0) return;
      
      const product = products.find(p => p.id === selectedProductId);
      if (!product) return;

      const unitCost = quantity > 0 ? totalItemCost / quantity : 0;

      const newItem: PurchaseOrderItem = {
          productId: selectedProductId,
          quantity,
          totalCost: totalItemCost,
          unitCost
      };

      setItems([...items, newItem]);
      
      // Reset Item inputs
      setSelectedProductId('');
      setQuantity(1);
      setTotalItemCost(0);
  };

  const handleRemoveItem = (index: number) => {
      const newItems = [...items];
      newItems.splice(index, 1);
      setItems(newItems);
  };

  const handleSavePurchase = () => {
      if (!formData.supplierId || !formData.invoiceNumber || items.length === 0) return;

      const totalAmount = items.reduce((acc, item) => acc + item.totalCost, 0);

      onAddPurchase({
          supplierId: formData.supplierId,
          invoiceNumber: formData.invoiceNumber,
          date: new Date(formData.date).getTime(),
          items,
          totalAmount
      });

      // Reset
      setFormData({ supplierId: '', invoiceNumber: '', date: new Date().toISOString().split('T')[0] });
      setItems([]);
      setView('LIST');
  };

  if (view === 'FORM') {
      const totalInvoice = items.reduce((acc, item) => acc + item.totalCost, 0);

      return (
          <div className="p-6 h-full flex flex-col">
              <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                      <Plus className="text-emerald-400" /> Nova Entrada de Nota
                  </h2>
                  <button onClick={() => setView('LIST')} className="text-slate-400 hover:text-white flex items-center gap-1">
                      <ArrowLeft size={16} /> Cancelar
                  </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full overflow-y-auto">
                  {/* Left: Invoice Header & Product Entry */}
                  <div className="lg:col-span-1 space-y-6">
                      <div className="bg-nexus-800 p-5 rounded-xl border border-nexus-700 space-y-4">
                          <h3 className="font-bold text-white border-b border-nexus-700 pb-2">Dados da Nota</h3>
                          <div>
                              <label className="block text-sm text-slate-400 mb-1">Fornecedor</label>
                              <select 
                                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                  value={formData.supplierId}
                                  onChange={e => setFormData({...formData, supplierId: e.target.value})}
                              >
                                  <option value="">Selecione...</option>
                                  {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                              </select>
                          </div>
                          <div>
                              <label className="block text-sm text-slate-400 mb-1">Número da Nota</label>
                              <input 
                                  type="text" 
                                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                  value={formData.invoiceNumber}
                                  onChange={e => setFormData({...formData, invoiceNumber: e.target.value})}
                              />
                          </div>
                          <div>
                              <label className="block text-sm text-slate-400 mb-1">Data de Emissão</label>
                              <input 
                                  type="date" 
                                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                  value={formData.date}
                                  onChange={e => setFormData({...formData, date: e.target.value})}
                              />
                          </div>
                      </div>

                      <div className="bg-nexus-800 p-5 rounded-xl border border-nexus-700 space-y-4">
                          <h3 className="font-bold text-white border-b border-nexus-700 pb-2">Adicionar Item</h3>
                          <div>
                              <label className="block text-sm text-slate-400 mb-1">Produto</label>
                              <select 
                                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                  value={selectedProductId}
                                  onChange={e => setSelectedProductId(e.target.value)}
                              >
                                  <option value="">Selecione o produto...</option>
                                  {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                              </select>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-sm text-slate-400 mb-1">Quantidade</label>
                                  <input 
                                      type="number"
                                      min="1"
                                      className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                      value={quantity}
                                      onChange={e => setQuantity(Number(e.target.value))}
                                  />
                              </div>
                              <div>
                                  <label className="block text-sm text-slate-400 mb-1">Custo Total Item (R$)</label>
                                  <input 
                                      type="number"
                                      min="0"
                                      step="0.01"
                                      className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                                      value={totalItemCost}
                                      onChange={e => setTotalItemCost(Number(e.target.value))}
                                  />
                              </div>
                          </div>
                          <button 
                              onClick={handleAddItem}
                              disabled={!selectedProductId}
                              className="w-full bg-nexus-700 hover:bg-nexus-600 text-white font-bold py-2 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                              Inserir Item
                          </button>
                      </div>
                  </div>

                  {/* Right: Items List & Summary */}
                  <div className="lg:col-span-2 flex flex-col bg-nexus-800 rounded-xl border border-nexus-700 overflow-hidden">
                      <div className="p-4 bg-nexus-900 border-b border-nexus-700 flex justify-between items-center">
                          <h3 className="font-bold text-white">Itens da Nota</h3>
                          <span className="text-sm text-slate-400">{items.length} itens</span>
                      </div>
                      
                      <div className="flex-1 overflow-y-auto p-4">
                          {items.length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-slate-500 italic">
                                  Nenhum item adicionado à nota.
                              </div>
                          ) : (
                              <table className="w-full text-left">
                                  <thead className="text-slate-400 text-xs uppercase border-b border-nexus-700">
                                      <tr>
                                          <th className="pb-2">Produto</th>
                                          <th className="pb-2 text-center">Qtd</th>
                                          <th className="pb-2 text-right">Custo Unit.</th>
                                          <th className="pb-2 text-right">Total</th>
                                          <th className="pb-2 text-center">Ação</th>
                                      </tr>
                                  </thead>
                                  <tbody className="text-sm text-slate-300">
                                      {items.map((item, idx) => {
                                          const prod = products.find(p => p.id === item.productId);
                                          return (
                                              <tr key={idx} className="border-b border-nexus-700/50 last:border-0 hover:bg-nexus-700/20">
                                                  <td className="py-3 font-medium text-white">{prod?.name || 'Desconhecido'}</td>
                                                  <td className="py-3 text-center">{item.quantity}</td>
                                                  <td className="py-3 text-right text-slate-400">{CURRENCY_FORMATTER.format(item.unitCost)}</td>
                                                  <td className="py-3 text-right text-emerald-400 font-bold">{CURRENCY_FORMATTER.format(item.totalCost)}</td>
                                                  <td className="py-3 text-center">
                                                      <button onClick={() => handleRemoveItem(idx)} className="text-slate-500 hover:text-red-500">
                                                          <Trash2 size={16} />
                                                      </button>
                                                  </td>
                                              </tr>
                                          );
                                      })}
                                  </tbody>
                              </table>
                          )}
                      </div>

                      <div className="p-4 bg-nexus-900 border-t border-nexus-700">
                          <div className="flex justify-between items-end mb-4">
                              <span className="text-slate-400">Total da Nota:</span>
                              <span className="text-3xl font-bold text-white">{CURRENCY_FORMATTER.format(totalInvoice)}</span>
                          </div>
                          <button 
                              onClick={handleSavePurchase}
                              disabled={items.length === 0 || !formData.supplierId}
                              className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-3 rounded-lg shadow-lg shadow-emerald-900/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                          >
                              <Save size={20} /> FINALIZAR ENTRADA
                          </button>
                      </div>
                  </div>
              </div>
          </div>
      );
  }

  // LIST VIEW
  return (
    <div className="p-6 space-y-6 h-full overflow-y-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <FileText className="text-nexus-accent" /> Histórico de Notas
        </h2>
        <div className="flex gap-2">
             <button
                onClick={() => onRequestReport('PURCHASES')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={() => setView('FORM')}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <Plus size={20} /> Entrada de Nota
            </button>
        </div>
      </div>

      <div className="bg-nexus-800 rounded-xl overflow-hidden shadow-lg border border-nexus-700">
        <table className="w-full text-left">
          <thead className="bg-nexus-900 text-nexus-accent uppercase text-sm font-bold">
            <tr>
              <th className="p-4">Data</th>
              <th className="p-4">Nº Nota</th>
              <th className="p-4">Fornecedor</th>
              <th className="p-4 text-center">Itens</th>
              <th className="p-4 text-right">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-nexus-700 text-slate-300">
            {purchases.length === 0 ? (
                <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-500 italic">Nenhuma nota registrada.</td>
                </tr>
            ) : (
                purchases.slice().sort((a,b) => b.date - a.date).map(purchase => {
                    const supplier = suppliers.find(s => s.id === purchase.supplierId);
                    return (
                        <tr key={purchase.id} className="hover:bg-nexus-700/50 transition-colors">
                            <td className="p-4 font-mono text-sm">{new Date(purchase.date).toLocaleDateString()}</td>
                            <td className="p-4 font-bold text-white">{purchase.invoiceNumber}</td>
                            <td className="p-4">{supplier?.name || 'Desconhecido'}</td>
                            <td className="p-4 text-center">{purchase.items.reduce((acc, i) => acc + i.quantity, 0)} un.</td>
                            <td className="p-4 text-right text-emerald-400 font-mono font-bold">
                                {CURRENCY_FORMATTER.format(purchase.totalAmount)}
                            </td>
                        </tr>
                    );
                })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};