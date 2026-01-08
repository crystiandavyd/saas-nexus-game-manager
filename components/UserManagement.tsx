import React, { useState } from 'react';
import { Shield, UserPlus, Trash2, Key, User, FileDown } from 'lucide-react';
import { SystemUser, Role, ReportType } from '../types';

interface UserManagementProps {
  users: SystemUser[];
  roles: Role[];
  onAddUser: (u: Omit<SystemUser, 'id'>) => void;
  onRemoveUser: (id: string) => void;
  currentUser: SystemUser;
  onRequestReport: (type: ReportType) => void;
}

export const UserManagement: React.FC<UserManagementProps> = ({ users, roles, onAddUser, onRemoveUser, currentUser, onRequestReport }) => {
  const [newUser, setNewUser] = useState({ name: '', username: '', password: '', roleId: roles[0]?.id || '' });
  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newUser.name && newUser.username && newUser.password && newUser.roleId) {
      onAddUser(newUser);
      setIsModalOpen(false);
      setNewUser({ name: '', username: '', password: '', roleId: roles[0]?.id || '' });
    }
  };

  const getRoleName = (roleId: string) => {
      const role = roles.find(r => r.id === roleId);
      return role ? role.name : 'Desconhecido';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="text-nexus-accent" /> Gestão de Equipe
        </h2>
        <div className="flex gap-2">
             <button
                onClick={() => onRequestReport('TEAM')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={() => setIsModalOpen(true)}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <UserPlus size={20} /> Novo Membro
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(user => (
          <div key={user.id} className="bg-nexus-800 border border-nexus-700 rounded-xl p-5 shadow-lg relative group">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full flex items-center justify-center text-xl font-bold bg-nexus-700 text-slate-300 border border-nexus-600">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-bold text-white">{user.name}</h3>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400">@{user.username}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded border border-slate-500/30 bg-slate-500/10 text-slate-400">
                      {getRoleName(user.roleId)}
                    </span>
                  </div>
                </div>
              </div>
              
              {/* Cannot delete themselves */}
              {user.id !== currentUser.id && (
                <button 
                  onClick={() => {
                      if(window.confirm(`Remover usuário ${user.name}?`)) {
                          onRemoveUser(user.id);
                      }
                  }}
                  className="text-slate-600 hover:text-red-500 transition-colors p-2"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
            
            <div className="text-xs text-slate-500 flex items-center gap-1 bg-nexus-900/50 p-2 rounded">
                <Key size={12} /> Senha: <span className="font-mono text-slate-400">••••••</span>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">Adicionar Membro</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome Completo</label>
                <div className="relative">
                    <User size={16} className="absolute left-3 top-3 text-slate-500"/>
                    <input
                    type="text"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 pl-9 text-white focus:border-nexus-accent outline-none"
                    value={newUser.name}
                    onChange={e => setNewUser({...newUser, name: e.target.value})}
                    placeholder="Ex: João Silva"
                    />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Nome de Usuário (Login)</label>
                <input
                  type="text"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={newUser.username}
                  onChange={e => setNewUser({...newUser, username: e.target.value})}
                  placeholder="Ex: joao.silva"
                />
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Senha</label>
                <div className="relative">
                    <Key size={16} className="absolute left-3 top-3 text-slate-500"/>
                    <input
                    type="password"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 pl-9 text-white focus:border-nexus-accent outline-none"
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                    />
                </div>
              </div>
              <div>
                <label className="block text-sm text-slate-400 mb-1">Perfil de Acesso</label>
                <select
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={newUser.roleId}
                    onChange={e => setNewUser({...newUser, roleId: e.target.value})}
                >
                    {roles.map(role => (
                        <option key={role.id} value={role.id}>{role.name}</option>
                    ))}
                </select>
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