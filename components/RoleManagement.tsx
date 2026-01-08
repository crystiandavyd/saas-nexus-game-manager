import React, { useState } from 'react';
import { Shield, Plus, Trash2, Edit2, Check, Eye, EyeOff, FileDown } from 'lucide-react';
import { Role, AppModule, PermissionLevel, ReportType } from '../types';

interface RoleManagementProps {
  roles: Role[];
  onAddRole: (r: Omit<Role, 'id'>) => void;
  onUpdateRole: (r: Role) => void;
  onDeleteRole: (id: string) => void;
  onRequestReport: (type: ReportType) => void;
}

export const RoleManagement: React.FC<RoleManagementProps> = ({ roles, onAddRole, onUpdateRole, onDeleteRole, onRequestReport }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState<{name: string, permissions: Record<AppModule, PermissionLevel>}>({
      name: '',
      permissions: Object.values(AppModule).reduce((acc, mod) => ({ ...acc, [mod]: PermissionLevel.HIDDEN }), {} as Record<AppModule, PermissionLevel>)
  });

  const MODULE_NAMES: Record<AppModule, string> = {
      [AppModule.DASHBOARD]: 'Painel de Controle',
      [AppModule.BOOKINGS]: 'Reservas',
      [AppModule.CUSTOMERS]: 'Clientes',
      [AppModule.LOYALTY]: 'Fidelidade',
      [AppModule.INVENTORY]: 'Estoque',
      [AppModule.STOCK_ADJUSTMENT]: 'Ajuste Manual de Estoque',
      [AppModule.TRANSACTIONS]: 'Financeiro',
      [AppModule.DEVICES]: 'Dispositivos',
      [AppModule.TEAM]: 'Equipe',
      [AppModule.ROLES]: 'Perfis de Acesso',
      [AppModule.SUPPLIERS]: 'Fornecedores',
      [AppModule.PURCHASES]: 'Entradas de Notas',
      [AppModule.REPORTS]: 'Relatórios (Fila)',
  };

  const openAddModal = () => {
    setEditingRole(null);
    setFormData({
        name: '',
        permissions: Object.values(AppModule).reduce((acc, mod) => ({ ...acc, [mod]: PermissionLevel.HIDDEN }), {} as Record<AppModule, PermissionLevel>)
    });
    setIsModalOpen(true);
  };

  const openEditModal = (role: Role) => {
    setEditingRole(role);
    setFormData({
        name: role.name,
        permissions: { ...role.permissions } // Shallow copy
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name) {
      if (editingRole) {
        onUpdateRole({ ...editingRole, ...formData });
      } else {
        onAddRole(formData);
      }
      setIsModalOpen(false);
    }
  };

  const setPermission = (module: AppModule, level: PermissionLevel) => {
      setFormData(prev => ({
          ...prev,
          permissions: { ...prev.permissions, [module]: level }
      }));
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="text-nexus-accent" /> Perfis de Acesso
        </h2>
        <div className="flex gap-2">
             <button
                onClick={() => onRequestReport('ROLES')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={openAddModal}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <Plus size={20} /> Novo Perfil
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {roles.map(role => (
          <div key={role.id} className="bg-nexus-800 border border-nexus-700 rounded-xl p-5 shadow-lg relative group">
            <div className="flex justify-between items-start mb-4">
               <div>
                  <h3 className="font-bold text-white text-lg">{role.name}</h3>
                  {role.isSystem && <span className="text-[10px] bg-slate-700 text-slate-300 px-2 py-0.5 rounded">Sistema</span>}
               </div>
               <div className="flex gap-2">
                   <button onClick={() => openEditModal(role)} className="text-slate-500 hover:text-nexus-accent transition-colors">
                        <Edit2 size={18} />
                   </button>
                   {!role.isSystem && (
                        <button onClick={() => { if(window.confirm(`Excluir perfil ${role.name}?`)) onDeleteRole(role.id); }} className="text-slate-500 hover:text-red-500 transition-colors">
                            <Trash2 size={18} />
                        </button>
                   )}
               </div>
            </div>
            
            <div className="space-y-1">
                {Object.values(AppModule).map(mod => {
                    const level = role.permissions[mod] || PermissionLevel.HIDDEN;
                    let color = 'text-slate-500';
                    let icon = <EyeOff size={12} />;
                    let label = 'Oculto';

                    if (level === PermissionLevel.READ) {
                        color = 'text-blue-400';
                        icon = <Eye size={12} />;
                        label = 'Leitura';
                    } else if (level === PermissionLevel.EDIT) {
                        color = 'text-emerald-400';
                        icon = <Check size={12} />;
                        label = 'Total';
                    }

                    return (
                        <div key={mod} className="flex justify-between items-center text-xs border-b border-nexus-700/50 pb-1 last:border-0">
                            <span className="text-slate-300">{MODULE_NAMES[mod]}</span>
                            <span className={`flex items-center gap-1 font-bold ${color}`}>
                                {icon} {label}
                            </span>
                        </div>
                    )
                })}
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 overflow-y-auto">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-2xl shadow-2xl my-10">
            <h3 className="text-xl font-bold text-white mb-4">
                {editingRole ? 'Editar Perfil' : 'Novo Perfil'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome do Perfil</label>
                <input
                  type="text"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  placeholder="Ex: Gerente"
                />
              </div>
              
              <div className="bg-nexus-900 rounded-lg border border-nexus-700 overflow-hidden">
                  <table className="w-full text-left">
                      <thead className="bg-nexus-950 text-slate-400 text-xs uppercase">
                          <tr>
                              <th className="p-3">Módulo</th>
                              <th className="p-3 text-center">Oculto</th>
                              <th className="p-3 text-center">Leitura</th>
                              <th className="p-3 text-center">Total (Edição)</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-nexus-800 text-sm">
                          {Object.values(AppModule).map(mod => (
                              <tr key={mod} className="hover:bg-nexus-800/50">
                                  <td className="p-3 font-medium text-white">{MODULE_NAMES[mod]}</td>
                                  <td className="p-3 text-center">
                                      <input 
                                        type="radio" 
                                        name={`perm-${mod}`}
                                        checked={(formData.permissions[mod] || 0) === PermissionLevel.HIDDEN}
                                        onChange={() => setPermission(mod, PermissionLevel.HIDDEN)}
                                        className="accent-slate-500"
                                      />
                                  </td>
                                  <td className="p-3 text-center">
                                      <input 
                                        type="radio" 
                                        name={`perm-${mod}`}
                                        checked={(formData.permissions[mod] || 0) === PermissionLevel.READ}
                                        onChange={() => setPermission(mod, PermissionLevel.READ)}
                                        className="accent-blue-500"
                                      />
                                  </td>
                                  <td className="p-3 text-center">
                                      <input 
                                        type="radio" 
                                        name={`perm-${mod}`}
                                        checked={(formData.permissions[mod] || 0) === PermissionLevel.EDIT}
                                        onChange={() => setPermission(mod, PermissionLevel.EDIT)}
                                        className="accent-emerald-500"
                                      />
                                  </td>
                              </tr>
                          ))}
                      </tbody>
                  </table>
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