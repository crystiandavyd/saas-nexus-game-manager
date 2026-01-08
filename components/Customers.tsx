import React, { useState } from 'react';
import { Users, UserPlus, Star, Award, Shield, Phone, Mail, Wallet, ArrowUpRight, History, Calendar, ChevronRight, Plus, FileDown } from 'lucide-react';
import { Customer, LoyaltyTier, Transaction, ReportType } from '../types';
import { CURRENCY_FORMATTER } from '../constants';

interface CustomersProps {
  customers: Customer[];
  onAddCustomer: (c: any) => void;
  transactions: Transaction[]; // Pass history
  onAddBalance: (id: string, amount: number, method: 'CASH'|'CARD'|'PIX') => void;
  onRequestReport: (type: ReportType) => void;
}

export const Customers: React.FC<CustomersProps> = ({ customers, onAddCustomer, transactions, onAddBalance, onRequestReport }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  // New Customer Form State
  const [newCustomer, setNewCustomer] = useState({ name: '', email: '', phone: '' });

  // Add Balance Form State
  const [isBalanceModalOpen, setIsBalanceModalOpen] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMethod, setBalanceMethod] = useState<'CASH'|'CARD'|'PIX'>('PIX');

  const getTierColor = (tier: LoyaltyTier) => {
      switch(tier) {
          case LoyaltyTier.GOLD: return 'text-yellow-400';
          case LoyaltyTier.SILVER: return 'text-slate-300';
          default: return 'text-orange-700';
      }
  };

  const getTierBadge = (tier: LoyaltyTier) => {
    let bg = 'bg-orange-900/40 border-orange-700/50 text-orange-400';
    if(tier === LoyaltyTier.SILVER) bg = 'bg-slate-700/40 border-slate-500/50 text-slate-300';
    if(tier === LoyaltyTier.GOLD) bg = 'bg-yellow-900/40 border-yellow-600/50 text-yellow-400';
    
    return (
        <span className={`px-2 py-1 rounded text-xs font-bold border flex items-center gap-1 w-fit ${bg}`}>
            <Award size={12} /> {tier}
        </span>
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newCustomer.name) {
      onAddCustomer(newCustomer);
      setIsAddModalOpen(false);
      setNewCustomer({ name: '', email: '', phone: '' });
    }
  };

  const handleBalanceSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (selectedCustomer && balanceAmount) {
          onAddBalance(selectedCustomer.id, Number(balanceAmount), balanceMethod);
          setIsBalanceModalOpen(false);
          setBalanceAmount('');
          // Re-select customer to update view if needed, but props should trigger re-render
          // The selectedCustomer state object won't update automatically though
          // So we close the detail view or rely on parent passing updated list to find it again?
          // Better: The parent updates 'customers' prop. We should probably find the updated customer.
      }
  };

  // Keep selected customer synced with props
  const activeCustomer = selectedCustomer ? customers.find(c => c.id === selectedCustomer.id) : null;
  const customerHistory = activeCustomer ? transactions.filter(t => t.customerId === activeCustomer.id).sort((a,b) => b.timestamp - a.timestamp) : [];

  if (activeCustomer) {
      // --- FICHA DO CLIENTE (DETAIL VIEW) ---
      return (
          <div className="p-6 h-full flex flex-col">
              <button 
                onClick={() => setSelectedCustomer(null)}
                className="text-slate-400 hover:text-white mb-4 flex items-center gap-1 text-sm font-bold w-fit"
              >
                  &larr; Voltar para Lista
              </button>

              <div className="flex flex-col lg:flex-row gap-6 h-full overflow-hidden">
                  
                  {/* Left Column: Profile & Stats */}
                  <div className="w-full lg:w-1/3 space-y-6 overflow-y-auto">
                      {/* Profile Card */}
                      <div className="bg-nexus-800 border border-nexus-700 rounded-xl p-6 relative overflow-hidden">
                          <div className={`absolute -top-4 -right-4 opacity-10 ${getTierColor(activeCustomer.tier)}`}>
                              <Shield size={120} fill="currentColor" />
                          </div>
                          <div className="relative z-10 text-center">
                              <div className="w-20 h-20 mx-auto bg-nexus-900 rounded-full flex items-center justify-center text-slate-300 mb-3 border-2 border-nexus-700">
                                  <Users size={32} />
                              </div>
                              <h2 className="text-2xl font-bold text-white mb-1">{activeCustomer.name}</h2>
                              <div className="flex justify-center gap-2 mb-4">
                                  {getTierBadge(activeCustomer.tier)}
                                  <span className="text-xs px-2 py-1 rounded bg-nexus-900 text-slate-400 border border-nexus-700">
                                      Desde: {new Date(activeCustomer.joinedAt).toLocaleDateString()}
                                  </span>
                              </div>
                              <div className="text-sm text-slate-400 space-y-1">
                                  <div className="flex items-center justify-center gap-2"><Mail size={14}/> {activeCustomer.email || '-'}</div>
                                  <div className="flex items-center justify-center gap-2"><Phone size={14}/> {activeCustomer.phone || '-'}</div>
                              </div>
                          </div>
                      </div>

                      {/* Wallet Card */}
                      <div className="bg-emerald-900/20 border border-emerald-500/30 rounded-xl p-6">
                          <div className="flex justify-between items-start mb-2">
                              <div>
                                  <p className="text-emerald-400 text-sm font-bold uppercase flex items-center gap-2">
                                      <Wallet size={16} /> Saldo em Conta
                                  </p>
                              </div>
                              <button 
                                onClick={() => setIsBalanceModalOpen(true)}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs px-3 py-1 rounded flex items-center gap-1 transition-colors"
                              >
                                  <Plus size={12} /> Adicionar
                              </button>
                          </div>
                          <p className="text-4xl font-mono font-bold text-white mb-1">
                              {CURRENCY_FORMATTER.format(activeCustomer.balance)}
                          </p>
                          <p className="text-xs text-slate-400">Pode ser usado para pagar sessões e produtos.</p>
                      </div>

                      {/* Points Card */}
                      <div className="bg-purple-900/20 border border-purple-500/30 rounded-xl p-6">
                          <p className="text-purple-400 text-sm font-bold uppercase flex items-center gap-2 mb-2">
                              <Star size={16} /> Pontos Fidelidade
                          </p>
                          <div className="flex items-baseline gap-2">
                              <p className="text-3xl font-mono font-bold text-white">
                                  {activeCustomer.points}
                              </p>
                              <span className="text-xs text-slate-400 uppercase">Pts</span>
                          </div>
                          <div className="w-full bg-nexus-900 rounded-full h-1.5 mt-3 mb-1">
                              <div className="bg-purple-500 h-1.5 rounded-full" style={{width: `${Math.min((activeCustomer.points / 5000) * 100, 100)}%`}}></div>
                          </div>
                          <p className="text-[10px] text-purple-300 text-right">Lifetime: {activeCustomer.lifetimePoints}</p>
                      </div>
                  </div>

                  {/* Right Column: History */}
                  <div className="flex-1 bg-nexus-800 border border-nexus-700 rounded-xl flex flex-col overflow-hidden">
                      <div className="p-4 border-b border-nexus-700 bg-nexus-900/50">
                          <h3 className="font-bold text-white flex items-center gap-2">
                              <History size={18} className="text-nexus-accent"/> Histórico de Transações
                          </h3>
                      </div>
                      <div className="flex-1 overflow-auto p-0">
                          {customerHistory.length === 0 ? (
                              <div className="h-full flex flex-col items-center justify-center text-slate-500 p-8">
                                  <History size={48} className="opacity-20 mb-2"/>
                                  <p>Nenhum registro encontrado.</p>
                              </div>
                          ) : (
                              <table className="w-full text-left">
                                  <thead className="bg-nexus-900 text-slate-500 text-xs uppercase sticky top-0">
                                      <tr>
                                          <th className="p-4">Data</th>
                                          <th className="p-4">Descrição</th>
                                          <th className="p-4">Método</th>
                                          <th className="p-4 text-right">Valor / Pontos</th>
                                      </tr>
                                  </thead>
                                  <tbody className="divide-y divide-nexus-700 text-sm text-slate-300">
                                      {customerHistory.map(t => (
                                          <tr key={t.id} className="hover:bg-nexus-700/50">
                                              <td className="p-4 whitespace-nowrap text-slate-400">
                                                  {new Date(t.timestamp).toLocaleDateString()} <span className="text-[10px]">{new Date(t.timestamp).toLocaleTimeString()}</span>
                                              </td>
                                              <td className="p-4">
                                                  <div className="font-medium text-white">{t.details}</div>
                                                  <div className="text-[10px] text-slate-500 uppercase">{t.type}</div>
                                              </td>
                                              <td className="p-4">
                                                  {t.method !== 'POINTS' && (
                                                      <span className="text-xs px-2 py-0.5 rounded border border-slate-600 bg-slate-800 text-slate-300">
                                                          {t.method === 'ACCOUNT' ? 'SALDO' : t.method}
                                                      </span>
                                                  )}
                                              </td>
                                              <td className="p-4 text-right">
                                                  {t.totalAmount > 0 && (
                                                      <div className={`font-mono font-bold ${t.type === 'DEPOSIT' ? 'text-green-400' : 'text-slate-200'}`}>
                                                          {t.type === 'DEPOSIT' ? '+' : '-'} {CURRENCY_FORMATTER.format(t.totalAmount)}
                                                      </div>
                                                  )}
                                                  {t.pointsEarned ? (
                                                      <div className="text-xs text-purple-400 font-mono">+ {t.pointsEarned} pts</div>
                                                  ) : null}
                                                  {t.pointsSpent ? (
                                                      <div className="text-xs text-orange-400 font-mono">- {t.pointsSpent} pts</div>
                                                  ) : null}
                                              </td>
                                          </tr>
                                      ))}
                                  </tbody>
                              </table>
                          )}
                      </div>
                  </div>
              </div>

              {/* Add Balance Modal */}
              {isBalanceModalOpen && (
                  <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
                      <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-sm shadow-2xl">
                          <h3 className="text-xl font-bold text-white mb-2">Adicionar Saldo</h3>
                          <p className="text-sm text-slate-400 mb-4">Adicionar crédito à carteira de <span className="text-white">{activeCustomer.name}</span>.</p>
                          
                          <form onSubmit={handleBalanceSubmit} className="space-y-4">
                              <div>
                                  <label className="block text-sm text-slate-400 mb-1">Valor (R$)</label>
                                  <input 
                                      type="number"
                                      step="0.01"
                                      required
                                      autoFocus
                                      className="w-full bg-nexus-900 border border-nexus-700 rounded p-3 text-white text-lg font-mono focus:border-emerald-500 outline-none"
                                      value={balanceAmount}
                                      onChange={e => setBalanceAmount(e.target.value)}
                                  />
                              </div>
                              <div>
                                  <label className="block text-sm text-slate-400 mb-1">Método de Pagamento</label>
                                  <div className="flex gap-2">
                                      {['PIX', 'CASH', 'CARD'].map(m => (
                                          <button
                                              key={m}
                                              type="button"
                                              onClick={() => setBalanceMethod(m as any)}
                                              className={`flex-1 py-2 text-xs font-bold rounded border ${balanceMethod === m ? 'bg-emerald-600 border-emerald-500 text-white' : 'bg-nexus-900 border-nexus-700 text-slate-400'}`}
                                          >
                                              {m}
                                          </button>
                                      ))}
                                  </div>
                              </div>
                              <div className="flex gap-3 mt-4">
                                  <button type="button" onClick={() => setIsBalanceModalOpen(false)} className="flex-1 py-2 bg-nexus-700 rounded text-slate-300">Cancelar</button>
                                  <button type="submit" className="flex-1 py-2 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded">Confirmar</button>
                              </div>
                          </form>
                      </div>
                  </div>
              )}
          </div>
      );
  }

  // --- LISTA DE CLIENTES (GRID VIEW) ---
  return (
    <div className="p-6 space-y-6 h-full overflow-y-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Users className="text-nexus-accent" /> Clientes
        </h2>
        <div className="flex gap-2">
            <button
                onClick={() => onRequestReport('CUSTOMERS')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <UserPlus size={20} /> Novo Cliente
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {customers.map(c => (
              <div 
                key={c.id} 
                onClick={() => setSelectedCustomer(c)}
                className="bg-nexus-800 border border-nexus-700 rounded-xl p-5 shadow-lg relative overflow-hidden group hover:border-nexus-500 transition-all hover:scale-[1.02] cursor-pointer"
              >
                  <div className={`absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 ${getTierColor(c.tier)}`}>
                      <Shield size={100} fill="currentColor" />
                  </div>
                  
                  <div className="relative z-10">
                      <div className="flex justify-between items-start mb-3">
                          <h3 className="text-lg font-bold text-white truncate w-[70%]">{c.name}</h3>
                          {getTierBadge(c.tier)}
                      </div>
                      
                      <div className="space-y-1 mb-4 text-sm text-slate-400">
                          <div className="flex items-center gap-2 truncate"><Mail size={14}/> {c.email || '-'}</div>
                          <div className="flex items-center gap-2"><Phone size={14}/> {c.phone || '-'}</div>
                      </div>

                      <div className="grid grid-cols-2 gap-3 mt-4">
                           <div className="bg-nexus-900/80 rounded p-2 text-center border border-nexus-700">
                               <div className="text-[10px] text-slate-500 uppercase font-bold">Saldo</div>
                               <div className={`font-mono font-bold ${c.balance < 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                                   {CURRENCY_FORMATTER.format(c.balance)}
                               </div>
                           </div>
                           <div className="bg-nexus-900/80 rounded p-2 text-center border border-nexus-700">
                               <div className="text-[10px] text-slate-500 uppercase font-bold">Pontos</div>
                               <div className="font-mono font-bold text-purple-400">
                                   {c.points}
                               </div>
                           </div>
                      </div>
                      
                      <div className="mt-3 flex justify-end text-nexus-accent text-xs font-bold items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          Ver Ficha <ChevronRight size={14} />
                      </div>
                  </div>
              </div>
          ))}
      </div>

      {isAddModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Cadastrar Cliente</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome Completo</label>
                <input
                  type="text"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newCustomer.name}
                  onChange={e => setNewCustomer({...newCustomer, name: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Email</label>
                <input
                  type="email"
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newCustomer.email}
                  onChange={e => setNewCustomer({...newCustomer, email: e.target.value})}
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Telefone</label>
                <input
                  type="tel"
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newCustomer.phone}
                  onChange={e => setNewCustomer({...newCustomer, phone: e.target.value})}
                />
              </div>
              
              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="flex-1 py-2 rounded bg-nexus-700 text-slate-300 hover:bg-nexus-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 rounded bg-nexus-accent text-nexus-900 font-bold hover:bg-cyan-600"
                >
                  Cadastrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};