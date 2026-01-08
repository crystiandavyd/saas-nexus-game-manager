import React, { useState } from 'react';
import { Package, Plus, Trash2, Edit2, AlertCircle, Star, ClipboardList, ArrowLeftRight, Lock, FileDown } from 'lucide-react';
import { Product, PermissionLevel, StockMovement, AppModule, ReportType } from '../types';
import { CURRENCY_FORMATTER } from '../constants';
import { useGameHouseStore } from '../hooks/useGameHouseStore'; // Needed to check specific permission context

interface InventoryProps {
  products: Product[];
  stockMovements: StockMovement[];
  onUpdateStock: (id: string, qty: number) => void;
  onAddProduct: (p: Product) => void;
  onUpdateProduct: (p: Product) => void;
  onDeleteProduct: (id: string) => void;
  permissionLevel: PermissionLevel; // This is generic Inventory permission
  checkPermission: (module: AppModule) => PermissionLevel; // Helper to check specific STOCK_ADJUSTMENT
  onRequestReport: (type: ReportType) => void;
}

export const Inventory: React.FC<InventoryProps> = ({ products, stockMovements, onUpdateStock, onAddProduct, onUpdateProduct, onDeleteProduct, permissionLevel, checkPermission, onRequestReport }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [viewHistoryProduct, setViewHistoryProduct] = useState<Product | null>(null);
  
  const canEditProductInfo = permissionLevel === PermissionLevel.EDIT;
  const canEditStock = checkPermission(AppModule.STOCK_ADJUSTMENT) === PermissionLevel.EDIT;

  // Form State
  const [formData, setFormData] = useState<Partial<Product>>({ 
      code: '', name: '', price: 0, cost: 0, stock: 0, category: 'Geral', group: '', subgroup: '', loyaltyPoints: 0 
  });

  const openAddModal = () => {
      setEditingProduct(null);
      setFormData({ code: '', name: '', price: 0, cost: 0, stock: 0, category: 'Geral', group: '', subgroup: '', loyaltyPoints: 0 });
      setIsModalOpen(true);
  };

  const openEditModal = (product: Product) => {
      setEditingProduct(product);
      setFormData({ ...product });
      setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.price !== undefined) {
      const productData = {
        code: formData.code || '',
        name: formData.name,
        price: Number(formData.price),
        cost: Number(formData.cost) || 0,
        stock: Number(formData.stock) || 0,
        category: formData.category || 'Geral',
        group: formData.group || '',
        subgroup: formData.subgroup || '',
        loyaltyPoints: Number(formData.loyaltyPoints) || 0,
      };

      if (editingProduct) {
          // If in edit mode, and user DOES NOT have stock permission, force keep original stock
          // If user HAS stock permission, allow override (though usually done via buttons)
          const finalStock = canEditStock ? productData.stock : editingProduct.stock;

          onUpdateProduct({ ...editingProduct, ...productData, stock: finalStock }); 
      } else {
          onAddProduct({
            id: Math.random().toString(36).substr(2, 9),
            ...productData
          } as Product);
      }
      
      setIsModalOpen(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Package className="text-nexus-accent" /> Controle de Estoque
        </h2>
        <div className="flex gap-2">
            <button
                onClick={() => onRequestReport('INVENTORY')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            {canEditProductInfo && (
                <button
                onClick={openAddModal}
                className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
                >
                <Plus size={20} /> Novo Produto
                </button>
            )}
        </div>
      </div>

      <div className="bg-nexus-800 rounded-xl overflow-hidden shadow-lg border border-nexus-700">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-nexus-900 text-nexus-accent uppercase text-sm font-bold">
                <tr>
                <th className="p-4">Cód.</th>
                <th className="p-4">Produto</th>
                <th className="p-4">Grupo/Subgrupo</th>
                <th className="p-4 text-right">Preço</th>
                <th className="p-4 text-right">Custo</th>
                <th className="p-4 text-center">Estoque</th>
                {canEditProductInfo && <th className="p-4 text-center">Ações</th>}
                </tr>
            </thead>
            <tbody className="divide-y divide-nexus-700 text-slate-300">
                {products.map(product => (
                <tr key={product.id} className="hover:bg-nexus-700/50 transition-colors">
                    <td className="p-4 font-mono text-slate-400">{product.code || '-'}</td>
                    <td className="p-4">
                        <div className="font-medium text-white">{product.name}</div>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-700 text-slate-300 border border-slate-600">
                            {product.category}
                        </span>
                    </td>
                    <td className="p-4 text-sm">
                        <div className="text-white">{product.group || '-'}</div>
                        <div className="text-xs text-slate-500">{product.subgroup}</div>
                    </td>
                    <td className="p-4 text-right text-emerald-400 font-mono">
                        {CURRENCY_FORMATTER.format(product.price)}
                    </td>
                    <td className="p-4 text-right text-slate-400 font-mono">
                        {CURRENCY_FORMATTER.format(product.cost)}
                    </td>
                    <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-3">
                        {canEditStock ? (
                            <button 
                                onClick={() => onUpdateStock(product.id, Math.max(0, product.stock - 1))}
                                className="w-6 h-6 rounded bg-nexus-700 hover:bg-red-500/20 text-red-400 flex items-center justify-center"
                                title="Ajuste Manual (-1)"
                            >-</button>
                        ) : (
                            <span className="w-6 h-6"></span>
                        )}
                        
                        <span className={`font-mono font-bold ${product.stock < 5 ? 'text-red-500' : 'text-white'}`}>
                            {product.stock}
                        </span>
                        
                        {canEditStock ? (
                            <button 
                                onClick={() => onUpdateStock(product.id, product.stock + 1)}
                                className="w-6 h-6 rounded bg-nexus-700 hover:bg-emerald-500/20 text-emerald-400 flex items-center justify-center"
                                title="Ajuste Manual (+1)"
                            >+</button>
                        ) : (
                            <span className="w-6 h-6 flex items-center justify-center text-slate-600"><Lock size={12}/></span>
                        )}
                    </div>
                    {product.stock < 5 && (
                        <div className="text-xs text-red-500 flex items-center justify-center mt-1 gap-1">
                            <AlertCircle size={10} /> Baixo
                        </div>
                    )}
                    </td>
                    {canEditProductInfo && (
                        <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                            <button onClick={() => setViewHistoryProduct(product)} className="text-slate-500 hover:text-blue-400 transition-colors" title="Ficha de Estoque">
                                <ClipboardList size={18} />
                            </button>
                            <button onClick={() => openEditModal(product)} className="text-slate-500 hover:text-nexus-accent transition-colors">
                                <Edit2 size={18} />
                            </button>
                            <button onClick={() => onDeleteProduct(product.id)} className="text-slate-500 hover:text-red-500 transition-colors">
                                <Trash2 size={18} />
                            </button>
                        </div>
                        </td>
                    )}
                </tr>
                ))}
            </tbody>
            </table>
        </div>
      </div>

      {/* Add/Edit Product Modal */}
      {isModalOpen && canEditProductInfo && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-lg shadow-2xl overflow-y-auto max-h-[90vh]">
            <h3 className="text-xl font-bold text-white mb-4">
                {editingProduct ? 'Editar Produto' : 'Adicionar Produto'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-4 gap-4">
                  <div className="col-span-1">
                    <label className="block text-sm text-slate-400 mb-1">Código</label>
                    <input
                        type="text"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.code}
                        onChange={e => setFormData({...formData, code: e.target.value})}
                    />
                  </div>
                  <div className="col-span-3">
                    <label className="block text-sm text-slate-400 mb-1">Nome</label>
                    <input
                    type="text"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={formData.name}
                    onChange={e => setFormData({...formData, name: e.target.value})}
                    />
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-slate-400 mb-1">Preço Venda (R$)</label>
                  <input
                    type="number"
                    step="0.50"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: parseFloat(e.target.value)})}
                  />
                </div>
                <div>
                   <label className="block text-sm text-slate-400 mb-1">Custo (R$)</label>
                  <input
                    type="number"
                    step="0.50"
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={formData.cost}
                    onChange={e => setFormData({...formData, cost: parseFloat(e.target.value)})}
                    disabled={!!editingProduct} 
                  />
                   {editingProduct && <span className="text-[10px] text-slate-500">Atualizado via Entrada de Notas</span>}
                </div>
              </div>
              
              <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Categoria</label>
                    <select 
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.category}
                        onChange={e => setFormData({...formData, category: e.target.value})}
                    >
                        <option value="Geral">Geral</option>
                        <option value="Bebidas">Bebidas</option>
                        <option value="Snacks">Snacks</option>
                        <option value="Comida">Comida</option>
                        <option value="Eletrônicos">Eletrônicos</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Grupo</label>
                    <input
                        type="text"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.group}
                        placeholder="Ex: Refri"
                        onChange={e => setFormData({...formData, group: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Subgrupo</label>
                    <input
                        type="text"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.subgroup}
                        placeholder="Ex: Lata"
                        onChange={e => setFormData({...formData, subgroup: e.target.value})}
                    />
                  </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                    <label className="block text-sm text-slate-400 mb-1 flex items-center gap-1">
                        <Star size={12} className="text-purple-400"/> Pts Fidelidade
                    </label>
                    <input
                        type="number"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-purple-500 outline-none"
                        value={formData.loyaltyPoints}
                        placeholder="0"
                        onChange={e => setFormData({...formData, loyaltyPoints: parseFloat(e.target.value)})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Estoque Inicial/Manual</label>
                    <input
                    type="number"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none disabled:opacity-50 disabled:cursor-not-allowed"
                    value={formData.stock}
                    onChange={e => setFormData({...formData, stock: parseInt(e.target.value)})}
                    disabled={!!editingProduct && !canEditStock} // Disable stock editing if product exists AND no permission
                    />
                    {editingProduct && !canEditStock && (
                        <div className="flex items-center gap-1 text-[10px] text-red-400 mt-1">
                            <Lock size={10} /> Edição de estoque bloqueada pelo perfil.
                        </div>
                    )}
                  </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2 rounded bg-nexus-700 text-slate-300 hover:bg-nexus-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded bg-nexus-accent text-nexus-900 font-bold hover:bg-cyan-600"
                >
                  Salvar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock History Modal */}
      {viewHistoryProduct && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
             <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-2xl shadow-2xl h-[80vh] flex flex-col">
                <div className="flex justify-between items-center mb-6">
                    <h3 className="text-xl font-bold text-white flex items-center gap-2">
                        <ClipboardList className="text-nexus-accent" /> Ficha de Estoque: {viewHistoryProduct.name}
                    </h3>
                    <button onClick={() => setViewHistoryProduct(null)} className="text-slate-400 hover:text-white">✕</button>
                </div>
                
                <div className="flex-1 overflow-y-auto border border-nexus-700 rounded-lg">
                    <table className="w-full text-left">
                        <thead className="bg-nexus-900 text-slate-400 text-xs uppercase sticky top-0">
                            <tr>
                                <th className="p-3">Data</th>
                                <th className="p-3">Movimento</th>
                                <th className="p-3">Descrição</th>
                                <th className="p-3 text-right">Qtd</th>
                                <th className="p-3 text-right">Saldo</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-nexus-700 text-sm text-slate-300">
                            {stockMovements
                                .filter(m => m.productId === viewHistoryProduct.id)
                                .sort((a,b) => b.timestamp - a.timestamp)
                                .map(move => (
                                    <tr key={move.id} className="hover:bg-nexus-700/50">
                                        <td className="p-3">{new Date(move.timestamp).toLocaleDateString()} <span className="text-[10px]">{new Date(move.timestamp).toLocaleTimeString()}</span></td>
                                        <td className="p-3">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded border 
                                                ${move.type === 'IN' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/50' : 
                                                  move.type === 'OUT' ? 'bg-red-500/20 text-red-400 border-red-500/50' : 
                                                  'bg-blue-500/20 text-blue-400 border-blue-500/50'}`}>
                                                {move.type === 'IN' ? 'ENTRADA' : move.type === 'OUT' ? 'SAÍDA' : 'AJUSTE'}
                                            </span>
                                        </td>
                                        <td className="p-3 text-white">{move.description}</td>
                                        <td className={`p-3 text-right font-mono font-bold ${move.quantity > 0 && move.type === 'IN' ? 'text-emerald-400' : 'text-red-400'}`}>
                                            {move.type === 'IN' || (move.type === 'ADJUSTMENT' && move.quantity > 0) ? '+' : ''}{move.quantity}
                                        </td>
                                        <td className="p-3 text-right font-mono text-slate-200">
                                            {move.balanceAfter}
                                        </td>
                                    </tr>
                                ))
                            }
                            {stockMovements.filter(m => m.productId === viewHistoryProduct.id).length === 0 && (
                                <tr>
                                    <td colSpan={5} className="p-8 text-center text-slate-500 italic">Nenhuma movimentação registrada.</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
             </div>
          </div>
      )}
    </div>
  );
};