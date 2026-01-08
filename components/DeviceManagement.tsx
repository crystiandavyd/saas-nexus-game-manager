import React, { useState } from 'react';
import { Monitor, Gamepad2, Plus, Edit2, Trash2, Settings, Zap, Wrench, FileDown } from 'lucide-react';
import { Station, StationType, StationStatus, ReportType } from '../types';
import { CURRENCY_FORMATTER } from '../constants';

interface DeviceManagementProps {
  stations: Station[];
  onAddStation: (s: Omit<Station, 'id'>) => void;
  onUpdateStation: (s: Station) => void;
  onRemoveStation: (id: string) => void;
  onRequestReport: (type: ReportType) => void;
}

export const DeviceManagement: React.FC<DeviceManagementProps> = ({ stations, onAddStation, onUpdateStation, onRemoveStation, onRequestReport }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStation, setEditingStation] = useState<Station | null>(null);
  const [formData, setFormData] = useState<{name: string, type: StationType, hourlyCost: number, status: StationStatus}>({ 
      name: '', type: StationType.PC, hourlyCost: 0, status: 'AVAILABLE' 
  });

  const openAddModal = () => {
    setEditingStation(null);
    setFormData({ name: '', type: StationType.PC, hourlyCost: 0, status: 'AVAILABLE' });
    setIsModalOpen(true);
  };

  const openEditModal = (station: Station) => {
    setEditingStation(station);
    setFormData({ 
        name: station.name, 
        type: station.type, 
        hourlyCost: station.hourlyCost || 0,
        status: station.status || 'AVAILABLE'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name) {
      if (editingStation) {
        onUpdateStation({ ...editingStation, ...formData });
      } else {
        // Safe to cast, hook will handle ID and ensure status is set
        onAddStation(formData as any);
      }
      setIsModalOpen(false);
    }
  };

  const handleDelete = (e: React.MouseEvent, station: Station) => {
      e.stopPropagation(); // Stop event bubbling
      if (station.currentSessionId) {
          alert("Não é possível remover uma estação com sessão ativa!");
          return;
      }
      if (window.confirm(`Tem certeza que deseja remover ${station.name}? Esta ação não pode ser desfeita.`)) {
          onRemoveStation(station.id);
      }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="text-nexus-accent" /> Gerenciamento de Dispositivos
        </h2>
        <div className="flex gap-2">
             <button
                onClick={() => onRequestReport('DEVICES')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={openAddModal}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <Plus size={20} /> Novo Dispositivo
            </button>
        </div>
      </div>

      <div className="bg-nexus-800 rounded-xl overflow-hidden shadow-lg border border-nexus-700">
        <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-nexus-900 text-nexus-accent uppercase text-sm font-bold">
                <tr>
                <th className="p-4">Dispositivo</th>
                <th className="p-4">Tipo</th>
                <th className="p-4">Status Atual</th>
                <th className="p-4 text-right">Custo Operacional/Hora</th>
                <th className="p-4 text-center">Ações</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-nexus-700 text-slate-300">
                {stations.map(station => (
                <tr key={station.id} className="hover:bg-nexus-700/50 transition-colors">
                    <td className="p-4 font-medium text-white flex items-center gap-3">
                        <div className={`p-2 rounded ${station.type === StationType.PC ? 'bg-blue-500/20 text-blue-400' : 'bg-purple-500/20 text-purple-400'}`}>
                            {station.type === StationType.PC ? <Monitor size={18} /> : <Gamepad2 size={18} />}
                        </div>
                        {station.name}
                    </td>
                    <td className="p-4">
                        <span className="text-xs px-2 py-1 rounded bg-nexus-900 border border-nexus-600">
                            {station.type}
                        </span>
                    </td>
                    <td className="p-4">
                        {station.status === 'MAINTENANCE' ? (
                            <span className="text-xs px-2 py-1 rounded bg-slate-600/30 text-slate-300 border border-slate-500/30 flex items-center w-fit gap-1">
                                <Wrench size={10} /> MANUTENÇÃO
                            </span>
                        ) : station.currentSessionId ? (
                            <span className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-400 border border-red-500/30">Ocupado</span>
                        ) : (
                            <span className="text-xs px-2 py-1 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Disponível</span>
                        )}
                    </td>
                    <td className="p-4 text-right font-mono text-slate-400">
                         {CURRENCY_FORMATTER.format(station.hourlyCost || 0)}
                    </td>
                    <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2">
                        <button onClick={() => openEditModal(station)} className="text-slate-500 hover:text-nexus-accent transition-colors">
                            <Edit2 size={18} />
                        </button>
                        <button onClick={(e) => handleDelete(e, station)} className="text-slate-500 hover:text-red-500 transition-colors">
                            <Trash2 size={18} />
                        </button>
                    </div>
                    </td>
                </tr>
                ))}
            </tbody>
            </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">
                {editingStation ? 'Editar Dispositivo' : 'Adicionar Dispositivo'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome do Equipamento</label>
                <input
                  type="text"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="Ex: PC-05 Pro"
                />
              </div>
              
              <div>
                <label className="block text-sm text-slate-400 mb-1">Tipo</label>
                <div className="flex gap-2">
                    {Object.values(StationType).map(type => (
                        <button
                            key={type}
                            type="button"
                            onClick={() => setFormData({...formData, type})}
                            className={`flex-1 py-2 text-xs font-bold rounded border ${formData.type === type ? 'bg-nexus-accent text-nexus-900 border-nexus-accent' : 'bg-nexus-900 text-slate-400 border-nexus-700'}`}
                        >
                            {type}
                        </button>
                    ))}
                </div>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1 flex items-center gap-2">
                    <Zap size={14} className="text-yellow-400"/> Custo Operacional (Hora)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={formData.hourlyCost}
                  onChange={e => setFormData({...formData, hourlyCost: parseFloat(e.target.value)})}
                  placeholder="0.00"
                />
                <p className="text-[10px] text-slate-500 mt-1">Custo estimado de energia e manutenção por hora ligada.</p>
              </div>

              <div>
                  <label className="block text-sm text-slate-400 mb-1">Status Operacional</label>
                  <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setFormData({...formData, status: 'AVAILABLE'})}
                        className={`py-2 px-3 rounded border text-xs font-bold flex items-center justify-center gap-2 ${formData.status === 'AVAILABLE' ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400' : 'bg-nexus-900 border-nexus-700 text-slate-400'}`}
                      >
                          <Monitor size={14} /> DISPONÍVEL
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({...formData, status: 'MAINTENANCE'})}
                        className={`py-2 px-3 rounded border text-xs font-bold flex items-center justify-center gap-2 ${formData.status === 'MAINTENANCE' ? 'bg-slate-600/30 border-slate-500 text-slate-200' : 'bg-nexus-900 border-nexus-700 text-slate-400'}`}
                      >
                          <Wrench size={14} /> MANUTENÇÃO
                      </button>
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
    </div>
  );
};