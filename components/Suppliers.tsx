import React, { useState } from 'react';
import { Truck, Plus, Trash2, Edit2, Phone, Mail, MapPin, Building, Search, Loader2, FileDown } from 'lucide-react';
import { Supplier, ReportType } from '../types';

interface SuppliersProps {
  suppliers: Supplier[];
  onAddSupplier: (s: Omit<Supplier, 'id'>) => void;
  onUpdateSupplier: (s: Supplier) => void;
  onDeleteSupplier: (id: string) => void;
  onRequestReport: (type: ReportType) => void;
}

export const Suppliers: React.FC<SuppliersProps> = ({ suppliers, onAddSupplier, onUpdateSupplier, onDeleteSupplier, onRequestReport }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [formData, setFormData] = useState({ name: '', cnpj: '', address: '', phone: '', email: '' });
  const [isLoadingCnpj, setIsLoadingCnpj] = useState(false);

  const openAddModal = () => {
    setEditingSupplier(null);
    setFormData({ name: '', cnpj: '', address: '', phone: '', email: '' });
    setIsModalOpen(true);
  };

  const openEditModal = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setFormData({ 
        name: supplier.name, 
        cnpj: supplier.cnpj, 
        address: supplier.address, 
        phone: supplier.phone || '', 
        email: supplier.email || '' 
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.name && formData.cnpj) {
      if (editingSupplier) {
        onUpdateSupplier({ ...editingSupplier, ...formData });
      } else {
        onAddSupplier(formData);
      }
      setIsModalOpen(false);
    }
  };

  const handleConsultCnpj = async () => {
    const cleanCnpj = formData.cnpj.replace(/\D/g, '');
    if (cleanCnpj.length !== 14) {
        alert("Digite um CNPJ válido (apenas números ou com formatação) para consultar.");
        return;
    }

    setIsLoadingCnpj(true);
    try {
        const response = await fetch(`https://brasilapi.com.br/api/cnpj/v1/${cleanCnpj}`);
        if (!response.ok) {
            throw new Error('Erro ao consultar API');
        }
        const data = await response.json();
        
        console.log("Dados BrasilAPI:", data); // Debug para verificar se o email vem da API

        // Build Address safer
        const addressParts = [
            data.logradouro,
            data.numero,
            data.complemento,
            data.bairro ? `- ${data.bairro}` : null,
            data.municipio ? `- ${data.municipio}` : null,
            data.uf,
            data.cep
        ].filter(Boolean).join(' ');

        setFormData(prev => ({
            ...prev,
            name: data.nome_fantasia || data.razao_social || prev.name,
            address: addressParts || prev.address,
            email: data.email ? data.email.toLowerCase() : prev.email,
            phone: data.ddd_telefone_1 || prev.phone,
            cnpj: cleanCnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5") // Format CNPJ
        }));
    } catch (error) {
        alert("Não foi possível encontrar dados para este CNPJ ou serviço indisponível.");
        console.error(error);
    } finally {
        setIsLoadingCnpj(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white flex items-center gap-2">
          <Truck className="text-nexus-accent" /> Gestão de Fornecedores
        </h2>
        <div className="flex gap-2">
            <button
                onClick={() => onRequestReport('SUPPLIERS')}
                className="bg-nexus-800 hover:bg-nexus-700 text-slate-300 border border-nexus-700 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
                <FileDown size={18} /> Exportar
            </button>
            <button
            onClick={openAddModal}
            className="bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-2 px-4 rounded-lg flex items-center gap-2 transition-colors"
            >
            <Plus size={20} /> Novo Fornecedor
            </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {suppliers.map(supplier => (
          <div key={supplier.id} className="bg-nexus-800 border border-nexus-700 rounded-xl p-5 shadow-lg relative group">
            <div className="flex justify-between items-start mb-4">
               <div>
                  <h3 className="font-bold text-white text-lg">{supplier.name}</h3>
                  <div className="flex items-center gap-1 text-xs text-slate-400 font-mono mt-1">
                      <Building size={12} /> {supplier.cnpj}
                  </div>
               </div>
               <div className="flex gap-2">
                   <button onClick={() => openEditModal(supplier)} className="text-slate-500 hover:text-nexus-accent transition-colors">
                        <Edit2 size={18} />
                   </button>
                   <button 
                      onClick={() => { if(window.confirm(`Excluir fornecedor ${supplier.name}?`)) onDeleteSupplier(supplier.id); }} 
                      className="text-slate-500 hover:text-red-500 transition-colors"
                   >
                        <Trash2 size={18} />
                   </button>
               </div>
            </div>
            
            <div className="space-y-2 text-sm text-slate-300">
                <div className="flex items-start gap-2">
                    <MapPin size={14} className="mt-1 text-nexus-accent shrink-0"/> 
                    <span className="line-clamp-2">{supplier.address}</span>
                </div>
                {supplier.phone && (
                    <div className="flex items-center gap-2">
                        <Phone size={14} className="text-nexus-accent shrink-0"/> {supplier.phone}
                    </div>
                )}
                {supplier.email && (
                    <div className="flex items-center gap-2">
                        <Mail size={14} className="text-nexus-accent shrink-0"/> {supplier.email}
                    </div>
                )}
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-md shadow-2xl">
            <h3 className="text-xl font-bold text-white mb-4">
                {editingSupplier ? 'Editar Fornecedor' : 'Novo Fornecedor'}
            </h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm text-slate-400 mb-1">CNPJ</label>
                <div className="flex gap-2">
                    <input
                    type="text"
                    required
                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                    value={formData.cnpj}
                    onChange={e => setFormData({...formData, cnpj: e.target.value})}
                    placeholder="00.000.000/0000-00"
                    />
                    <button
                        type="button"
                        onClick={handleConsultCnpj}
                        disabled={isLoadingCnpj}
                        className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded flex items-center justify-center transition-colors disabled:opacity-50"
                        title="Consultar na Receita"
                    >
                        {isLoadingCnpj ? <Loader2 size={20} className="animate-spin" /> : <Search size={20} />}
                    </button>
                </div>
                <p className="text-[10px] text-slate-500 mt-1">Clique na lupa para preencher os dados automaticamente.</p>
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">Razão Social / Nome</label>
                <input
                  type="text"
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-sm text-slate-400 mb-1">Endereço Completo</label>
                <textarea
                  required
                  className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                  value={formData.address}
                  onChange={e => setFormData({...formData, address: e.target.value})}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Telefone</label>
                    <input
                        type="text"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.phone}
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-slate-400 mb-1">Email</label>
                    <input
                        type="email"
                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white focus:border-nexus-accent outline-none"
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                    />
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