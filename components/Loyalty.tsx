import React, { useState } from 'react';
import { Crown, Gift, Star, Zap, Plus, Trash2, Award, User, Edit2, Settings, FileDown } from 'lucide-react';
import { Reward, Customer, LoyaltyTier, AppState, ReportType } from '../types';
import { TIER_THRESHOLDS, TIER_MULTIPLIERS } from '../constants';

interface LoyaltyProps {
  rewards: Reward[];
  customers: Customer[];
  settings: AppState['settings'];
  onUpdateSettings: (settings: Partial<AppState['settings']>) => void;
  onAddReward: (r: Omit<Reward, 'id'>) => void;
  onUpdateReward: (r: Reward) => void;
  onDeleteReward: (id: string) => void;
  onRedeemReward: (customerId: string, rewardId: string) => void;
  onRequestReport: (type: ReportType) => void;
}

export const Loyalty: React.FC<LoyaltyProps> = ({ rewards, customers, settings, onUpdateSettings, onAddReward, onUpdateReward, onDeleteReward, onRedeemReward, onRequestReport }) => {
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isRedeemModalOpen, setIsRedeemModalOpen] = useState(false);
  const [selectedReward, setSelectedReward] = useState<Reward | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  
  // State for Editing
  const [editingReward, setEditingReward] = useState<Reward | null>(null);

  const [newReward, setNewReward] = useState({ name: '', costPoints: 100, description: '' });

  // State for Settings
  const [showConfig, setShowConfig] = useState(false);
  const [tempPointsRate, setTempPointsRate] = useState(settings.pointsPerCurrency);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newReward.name && newReward.costPoints > 0) {
      onAddReward(newReward);
      setIsAddModalOpen(false);
      setNewReward({ name: '', costPoints: 100, description: '' });
    }
  };

  const handleEditSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      if (editingReward && editingReward.name && editingReward.costPoints > 0) {
          onUpdateReward(editingReward);
          setEditingReward(null);
      }
  };

  const handleRedeemConfirm = () => {
      if (selectedReward && selectedCustomerId) {
          onRedeemReward(selectedCustomerId, selectedReward.id);
          setIsRedeemModalOpen(false);
          setSelectedReward(null);
          setSelectedCustomerId('');
      }
  };

  const saveSettings = () => {
      onUpdateSettings({ pointsPerCurrency: tempPointsRate });
      setShowConfig(false);
  }

  return (
    <div className="p-6 space-y-8 h-full overflow-y-auto">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <Crown className="text-nexus-accent" /> Programa de Fidelidade
        </h2>
        <div className="flex gap-2">
            <button
                onClick={() => onRequestReport('LOYALTY')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button 
                onClick={() => setShowConfig(!showConfig)}
                className="text-sm bg-nexus-800 border border-nexus-700 text-slate-300 hover:text-white hover:border-nexus-500 px-3 py-2 rounded flex items-center gap-2 transition-colors"
            >
                <Settings size={16} /> Configurar Pontos
            </button>
        </div>
      </div>

      {showConfig && (
          <div className="bg-nexus-800 border border-nexus-700 p-4 rounded-xl animate-in fade-in slide-in-from-top-4">
              <h3 className="text-white font-bold mb-3">Regras de Pontuação Global</h3>
              <div className="flex items-end gap-4">
                  <div className="flex-1 max-w-xs">
                      <label className="block text-sm text-slate-400 mb-1">Pontos por R$ 1,00 Gasto</label>
                      <input 
                        type="number" 
                        step="0.1"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                        value={tempPointsRate}
                        onChange={e => setTempPointsRate(Number(e.target.value))}
                      />
                  </div>
                  <button 
                    onClick={saveSettings}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 rounded font-bold h-fit"
                  >
                      Salvar
                  </button>
              </div>
              <p className="text-xs text-slate-500 mt-2">
                  * Além desta regra, você pode definir pontos extras específicos por produto no menu Estoque.
              </p>
          </div>
      )}

      {/* Tier Visualization */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <TierCard 
            tier={LoyaltyTier.BRONZE} 
            color="border-orange-700 bg-orange-900/20 text-orange-500"
            points="0"
            multiplier={TIER_MULTIPLIERS.BRONZE}
            description="Nível inicial para todos os membros."
          />
          <TierCard 
            tier={LoyaltyTier.SILVER} 
            color="border-slate-500 bg-slate-700/20 text-slate-300"
            points={TIER_THRESHOLDS.SILVER.toString()}
            multiplier={TIER_MULTIPLIERS.SILVER}
            description="Acumule pontos mais rápido e desbloqueie recompensas."
          />
          <TierCard 
            tier={LoyaltyTier.GOLD} 
            color="border-yellow-500 bg-yellow-900/20 text-yellow-400"
            points={TIER_THRESHOLDS.GOLD.toString()}
            multiplier={TIER_MULTIPLIERS.GOLD}
            description="Status VIP com multiplicador máximo de pontos."
            icon={<Crown className="ml-auto" size={24}/>}
          />
      </div>

      <div className="border-t border-nexus-700 my-6"></div>

      {/* Rewards Catalog */}
      <div className="flex justify-between items-center mb-4">
          <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Gift size={20} className="text-pink-500" /> Catálogo de Recompensas
          </h3>
          <button 
            onClick={() => setIsAddModalOpen(true)}
            className="bg-nexus-700 hover:bg-nexus-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm"
          >
              <Plus size={16} /> Adicionar Recompensa
          </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {rewards.map(reward => (
              <div key={reward.id} className="bg-nexus-800 border border-nexus-700 rounded-xl p-5 flex flex-col justify-between shadow-lg hover:border-pink-500/50 transition-colors group">
                  <div>
                      <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-white text-lg">{reward.name}</h4>
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button 
                                onClick={() => setEditingReward(reward)} 
                                className="text-slate-600 hover:text-nexus-accent transition-colors p-1"
                              >
                                  <Edit2 size={16} />
                              </button>
                              <button 
                                onClick={() => onDeleteReward(reward.id)} 
                                className="text-slate-600 hover:text-red-500 transition-colors p-1"
                              >
                                  <Trash2 size={16} />
                              </button>
                          </div>
                      </div>
                      <p className="text-sm text-slate-400 mb-4 h-10 line-clamp-2">{reward.description}</p>
                      <div className="flex items-center gap-1 text-nexus-accent font-mono font-bold text-lg mb-4">
                          <Star size={16} fill="currentColor" /> {reward.costPoints} pts
                      </div>
                  </div>
                  <button 
                    onClick={() => {
                        setSelectedReward(reward);
                        setIsRedeemModalOpen(true);
                    }}
                    className="w-full bg-pink-600/20 hover:bg-pink-600/40 text-pink-300 border border-pink-600/30 font-bold py-2 rounded-lg transition-all"
                  >
                      Resgatar Item
                  </button>
              </div>
          ))}
      </div>

      {/* Add Reward Modal */}
      {isAddModalOpen && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
             <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-4">Nova Recompensa</h3>
                <form onSubmit={handleAddSubmit} className="space-y-4">
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Nome do Item</label>
                       <input 
                         required
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={newReward.name}
                         onChange={e => setNewReward({...newReward, name: e.target.value})}
                       />
                   </div>
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Custo em Pontos</label>
                       <input 
                         type="number"
                         required
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={newReward.costPoints}
                         onChange={e => setNewReward({...newReward, costPoints: parseInt(e.target.value)})}
                       />
                   </div>
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Descrição</label>
                       <textarea 
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={newReward.description}
                         onChange={e => setNewReward({...newReward, description: e.target.value})}
                       />
                   </div>
                   <div className="flex gap-3 mt-4">
                        <button type="button" onClick={() => setIsAddModalOpen(false)} className="flex-1 py-2 bg-nexus-700 rounded text-slate-300">Cancelar</button>
                        <button type="submit" className="flex-1 py-2 bg-nexus-accent text-nexus-900 font-bold rounded">Salvar</button>
                   </div>
                </form>
             </div>
          </div>
      )}

      {/* Edit Reward Modal */}
      {editingReward && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
             <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-4">Editar Recompensa</h3>
                <form onSubmit={handleEditSubmit} className="space-y-4">
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Nome do Item</label>
                       <input 
                         required
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={editingReward.name}
                         onChange={e => setEditingReward({...editingReward, name: e.target.value})}
                       />
                   </div>
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Custo em Pontos</label>
                       <input 
                         type="number"
                         required
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={editingReward.costPoints}
                         onChange={e => setEditingReward({...editingReward, costPoints: parseInt(e.target.value)})}
                       />
                   </div>
                   <div>
                       <label className="block text-sm text-slate-400 mb-1">Descrição</label>
                       <textarea 
                         className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white"
                         value={editingReward.description}
                         onChange={e => setEditingReward({...editingReward, description: e.target.value})}
                       />
                   </div>
                   <div className="flex gap-3 mt-4">
                        <button type="button" onClick={() => setEditingReward(null)} className="flex-1 py-2 bg-nexus-700 rounded text-slate-300">Cancelar</button>
                        <button type="submit" className="flex-1 py-2 bg-nexus-accent text-nexus-900 font-bold rounded">Atualizar</button>
                   </div>
                </form>
             </div>
          </div>
      )}

      {/* Redeem Modal */}
      {isRedeemModalOpen && selectedReward && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
             <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
                <h3 className="text-xl font-bold text-white mb-2">Resgatar {selectedReward.name}</h3>
                <p className="text-slate-400 text-sm mb-4">Selecione o cliente que irá receber esta recompensa por <span className="text-white font-bold">{selectedReward.costPoints} pontos</span>.</p>
                
                <div className="mb-6">
                    <label className="block text-sm text-nexus-accent mb-2">Cliente</label>
                    <select 
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-3 text-white focus:border-nexus-accent outline-none"
                        value={selectedCustomerId}
                        onChange={e => setSelectedCustomerId(e.target.value)}
                    >
                        <option value="">Selecione um cliente...</option>
                        {customers.map(c => {
                             const canAfford = c.points >= selectedReward.costPoints;
                             return (
                                <option key={c.id} value={c.id} disabled={!canAfford}>
                                    {c.name} ({c.points} pts) {!canAfford && '- Insuficiente'}
                                </option>
                             );
                        })}
                    </select>
                </div>

                <div className="flex gap-3">
                    <button type="button" onClick={() => setIsRedeemModalOpen(false)} className="flex-1 py-2 bg-nexus-700 rounded text-slate-300">Cancelar</button>
                    <button 
                        type="button" 
                        disabled={!selectedCustomerId}
                        onClick={handleRedeemConfirm} 
                        className="flex-1 py-2 bg-pink-600 hover:bg-pink-500 text-white font-bold rounded disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        Confirmar Resgate
                    </button>
                </div>
             </div>
          </div>
      )}
    </div>
  );
};

const TierCard = ({ tier, color, points, multiplier, description, icon }: { tier: string, color: string, points: string, multiplier: number, description: string, icon?: React.ReactNode }) => (
    <div className={`p-5 rounded-xl border ${color} relative overflow-hidden`}>
        <div className="flex justify-between items-center mb-2 relative z-10">
            <h4 className="font-bold text-lg uppercase tracking-wider">{tier}</h4>
            {icon || <Award size={24} />}
        </div>
        <div className="text-sm mb-4 opacity-80 h-10 relative z-10">{description}</div>
        <div className="flex justify-between items-end relative z-10">
            <div>
                <div className="text-xs uppercase opacity-60">Alcance</div>
                <div className="font-mono font-bold text-xl">{points}+ pts</div>
            </div>
            <div className="text-right">
                <div className="text-xs uppercase opacity-60">Multiplicador</div>
                <div className="font-mono font-bold text-xl flex items-center gap-1">
                    <Zap size={14} fill="currentColor"/> {multiplier}x
                </div>
            </div>
        </div>
        {/* Background Decoration */}
        <div className="absolute -bottom-4 -right-4 opacity-10 scale-150 rotate-12">
            <Crown size={120} fill="currentColor"/>
        </div>
    </div>
);