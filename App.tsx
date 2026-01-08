
import React, { useState, useRef, useEffect } from 'react';
import { LayoutDashboard, Package, History, Settings, Gamepad2, Users, Calendar, Crown, Download, Upload, Trash, X, LogOut, Shield, Monitor, Key, Truck, FileText, FileSpreadsheet, CheckCircle, Building, Server, Mail, Check, Palette, Image as ImageIcon, Link as LinkIcon } from 'lucide-react';
import { useGameHouseStore } from './hooks/useGameHouseStore';
import { Dashboard } from './components/Dashboard';
import { Inventory } from './components/Inventory';
import { Transactions } from './components/Transactions';
import { Customers } from './components/Customers';
import { Bookings } from './components/Bookings';
import { Loyalty } from './components/Loyalty';
import { Login } from './components/Login';
import { UserManagement } from './components/UserManagement';
import { DeviceManagement } from './components/DeviceManagement';
import { RoleManagement } from './components/RoleManagement';
import { Suppliers } from './components/Suppliers';
import { Purchases } from './components/Purchases';
import { Reports } from './components/Reports';
import { AppModule, PermissionLevel, ReportType } from './types';

interface SidebarItemProps {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  hasNotification?: boolean;
}

const SidebarItem: React.FC<SidebarItemProps> = ({ icon, label, active, onClick, hasNotification }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center justify-center lg:justify-start gap-3 p-3 rounded-lg transition-all relative group ${
      active 
        ? 'bg-nexus-accent text-nexus-900 font-bold shadow-[0_0_15px_rgba(6,182,212,0.4)]' 
        : 'text-slate-400 hover:bg-nexus-700 hover:text-white'
    }`}
  >
    <div className={`${active ? 'text-nexus-900' : 'text-slate-400 group-hover:text-nexus-accent'}`}>
      {icon}
    </div>
    <span className="hidden lg:block text-sm">{label}</span>
    {hasNotification && (
       <div className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
    )}
  </button>
);

function App() {
  const { 
    state,
    tenants, // Access for Super Admin 
    currentTime, 
    login,
    logout,
    checkPermission,
    registerOrganization, // Access for registration
    deleteTenant, // Access for Super Admin
    approveTenant, // Access for Super Admin
    updateGlobalSettings, // Access for Super Admin
    updateOrganization, // New: for Branding
    addSystemUser,
    removeSystemUser,
    addRole,
    updateRole,
    deleteRole,
    addSupplier,
    updateSupplier,
    deleteSupplier,
    addPurchaseOrder,
    startSession, 
    stopSession, 
    addProductToSession,
    removeProductFromSession,
    addTimeToSession,
    updateProductStock,
    addNewProduct,
    updateProduct,
    deleteProduct,
    addCustomer,
    addCustomerBalance,
    addBooking,
    cancelBooking,
    applyDiscount,
    addReward,
    updateReward,
    deleteReward,
    redeemRewardForCustomer,
    updateSettings,
    importData,
    resetData,
    addStation,
    updateStation,
    removeStation,
    requestReport,
    deleteReport,
    markReportsAsSeen
  } = useGameHouseStore();

  const [activeTab, setActiveTab] = useState<string>('DASHBOARD');
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<'DATA' | 'BRANDING'>('DATA'); // New Tab state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Super Admin SMTP Form State
  const [smtpForm, setSmtpForm] = useState({
      host: '', port: '', user: '', pass: '', secure: false
  });

  // Branding Form State
  const [brandingForm, setBrandingForm] = useState({
      logoUrl: '',
      primaryColor: '#06b6d4',
      accentColor: '#06b6d4',
      loginBackgroundUrl: '',
      slug: ''
  });

  // Load branding when settings open
  useEffect(() => {
      if (isSettingsOpen && state.organization) {
          setBrandingForm({
              logoUrl: state.organization.branding?.logoUrl || '',
              primaryColor: state.organization.branding?.primaryColor || '#06b6d4',
              accentColor: state.organization.branding?.accentColor || '#06b6d4',
              loginBackgroundUrl: state.organization.branding?.loginBackgroundUrl || '',
              slug: state.organization.slug || ''
          });
      }
  }, [isSettingsOpen, state.organization]);

  // Set initial active tab based on permissions
  useEffect(() => {
    if (state.currentUser) {
        if(state.currentUser.isSuperAdmin) {
            setActiveTab('SAAS_ADMIN');
            if (state.globalSettings) {
                setSmtpForm({
                    host: state.globalSettings.smtpHost,
                    port: state.globalSettings.smtpPort,
                    user: state.globalSettings.smtpUser,
                    pass: state.globalSettings.smtpPass,
                    secure: state.globalSettings.smtpSecure
                });
            }
            return;
        }

        if (checkPermission(AppModule.DASHBOARD) > PermissionLevel.HIDDEN) setActiveTab('DASHBOARD');
        else if (checkPermission(AppModule.BOOKINGS) > PermissionLevel.HIDDEN) setActiveTab('BOOKINGS');
        else if (checkPermission(AppModule.CUSTOMERS) > PermissionLevel.HIDDEN) setActiveTab('CUSTOMERS');
        else if (checkPermission(AppModule.INVENTORY) > PermissionLevel.HIDDEN) setActiveTab('INVENTORY');
    }
  }, [state.currentUser, state.globalSettings]);

  // Check if there are any unseen reports ready to be viewed
  const hasReadyReports = state.reports.some(r => r.status === 'READY' && !r.seen);

  // Clear notifications when entering reports tab
  useEffect(() => {
      if (activeTab === 'REPORTS' && hasReadyReports) {
          markReportsAsSeen();
      }
  }, [activeTab, hasReadyReports]);

  if (!state.currentUser) {
    return <Login onLogin={login} onRegister={registerOrganization} />;
  }

  // Wrapper to handle report request with visual feedback
  const handleRequestReport = (type: ReportType) => {
      requestReport(type);
      setToastMessage("Relatório enviado para a fila de processamento.");
      setTimeout(() => setToastMessage(null), 4000);
  };

  // Wrapper for approval with feedback
  const handleApprove = (tenantId: string, name: string) => {
      if(window.confirm(`Confirma a aprovação de acesso para ${name}?`)) {
          approveTenant(tenantId);
          setToastMessage(`Acesso liberado para ${name}.`);
          setTimeout(() => setToastMessage(null), 3000);
      }
  };

  const handleExport = () => {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(state));
      const downloadAnchorNode = document.createElement('a');
      downloadAnchorNode.setAttribute("href", dataStr);
      downloadAnchorNode.setAttribute("download", `nexus_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchorNode); 
      downloadAnchorNode.click();
      downloadAnchorNode.remove();
  };

  const handleImportClick = () => {
      fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = (event) => {
          if (event.target?.result) {
              const success = importData(event.target.result as string);
              if (success) {
                  alert('Dados restaurados com sucesso!');
                  setIsSettingsOpen(false);
              } else {
                  alert('Erro ao restaurar dados. Arquivo inválido.');
              }
          }
      };
      reader.readAsText(file);
      e.target.value = '';
  };

  const handleReset = () => {
      if(window.confirm("TEM CERTEZA? Isso apagará TODOS os dados, clientes e histórico. Essa ação não pode ser desfeita.")) {
          resetData();
          alert('Sistema resetado para os padrões de fábrica.');
          setIsSettingsOpen(false);
      }
  };

  const handleSaveSmtp = (e: React.FormEvent) => {
      e.preventDefault();
      updateGlobalSettings({
          smtpHost: smtpForm.host,
          smtpPort: smtpForm.port,
          smtpUser: smtpForm.user,
          smtpPass: smtpForm.pass,
          smtpSecure: smtpForm.secure
      });
      alert("Configurações SMTP salvas (Simulação). Em produção, isso ativaria o envio de e-mails.");
  };

  const handleSaveBranding = (e: React.FormEvent) => {
      e.preventDefault();
      if (!brandingForm.slug) {
          alert("O endereço personalizado (slug) é obrigatório.");
          return;
      }
      // Simple regex validation for slug
      if (!/^[a-z0-9-]+$/.test(brandingForm.slug)) {
          alert("O slug deve conter apenas letras minúsculas, números e hífens.");
          return;
      }

      updateOrganization({
          slug: brandingForm.slug,
          branding: {
              logoUrl: brandingForm.logoUrl,
              primaryColor: brandingForm.primaryColor,
              accentColor: brandingForm.accentColor,
              loginBackgroundUrl: brandingForm.loginBackgroundUrl
          }
      });
      setToastMessage("Personalização salva com sucesso!");
      setTimeout(() => setToastMessage(null), 3000);
      setIsSettingsOpen(false);
  };

  // Helper to render sidebar items
  const renderSidebarItem = (module: AppModule, label: string, icon: React.ReactNode, tabKey: string, hasNotification = false) => {
      if (checkPermission(module) === PermissionLevel.HIDDEN) return null;
      return (
        <SidebarItem 
            icon={icon} 
            label={label} 
            active={activeTab === tabKey} 
            onClick={() => setActiveTab(tabKey)}
            hasNotification={hasNotification}
        />
      );
  };

  return (
    <div className="flex h-screen bg-nexus-900 text-slate-100 overflow-hidden font-sans">
      
      {/* Sidebar */}
      <aside className="w-20 lg:w-64 bg-nexus-800 border-r border-nexus-700 flex flex-col transition-all duration-300 relative z-20">
        <div className="h-20 flex flex-col justify-center px-4 border-b border-nexus-700">
          <div className="flex items-center gap-3">
             {state.organization?.branding?.logoUrl ? (
                 <img src={state.organization.branding.logoUrl} alt="Logo" className="max-h-12 max-w-full object-contain" />
             ) : (
                <div className="bg-nexus-700 p-1.5 rounded-lg text-nexus-accent">
                    <Gamepad2 size={24} />
                </div>
             )}
             <div className="hidden lg:block">
                 <h1 className="font-bold text-lg tracking-tight text-white leading-none truncate">
                    {state.organization?.branding?.logoUrl ? '' : 'NEXUS'}
                 </h1>
                 {!state.organization?.branding?.logoUrl && <p className="text-[10px] text-slate-400 uppercase tracking-widest">Manager</p>}
             </div>
          </div>
        </div>

        {/* Tenant Info (Or Super Admin Badge) */}
        <div className="hidden lg:block px-4 py-3 bg-nexus-900/50 border-b border-nexus-700">
             {state.currentUser.isSuperAdmin ? (
                 <div className="flex items-center gap-2">
                     <Shield size={12} className="text-purple-400" />
                     <span className="text-xs font-bold text-purple-400 uppercase tracking-wider">SUPER ADMIN MODE</span>
                 </div>
             ) : (
                <>
                    <div className="flex items-center gap-2 mb-1">
                        <Building size={12} className="text-slate-500" />
                        <span className="text-xs font-bold text-slate-300 truncate">{state.organization?.name || 'Empresa'}</span>
                    </div>
                    <div className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-nexus-accent/10 text-nexus-accent border border-nexus-accent/20">
                        PLANO {state.organization?.plan || 'STARTER'}
                    </div>
                </>
             )}
        </div>

        <nav className="flex-1 py-4 space-y-2 px-2 overflow-y-auto">
          {state.currentUser.isSuperAdmin ? (
             <SidebarItem 
                icon={<Server />} 
                label="SaaS Admin" 
                active={activeTab === 'SAAS_ADMIN'} 
                onClick={() => setActiveTab('SAAS_ADMIN')}
                hasNotification={false}
            />
          ) : (
            <>
                {renderSidebarItem(AppModule.DASHBOARD, "Dashboard", <LayoutDashboard />, 'DASHBOARD')}
                {renderSidebarItem(AppModule.BOOKINGS, "Reservas", <Calendar />, 'BOOKINGS')}
                {renderSidebarItem(AppModule.CUSTOMERS, "Clientes", <Users />, 'CUSTOMERS', false)}
                {renderSidebarItem(AppModule.LOYALTY, "Fidelidade", <Crown />, 'LOYALTY')}
                {renderSidebarItem(AppModule.INVENTORY, "Estoque", <Package />, 'INVENTORY')}
                {renderSidebarItem(AppModule.SUPPLIERS, "Fornecedores", <Truck />, 'SUPPLIERS')}
                {renderSidebarItem(AppModule.PURCHASES, "Entrada Notas", <FileText />, 'PURCHASES')}
                {renderSidebarItem(AppModule.TRANSACTIONS, "Transações", <History />, 'TRANSACTIONS')}
                {renderSidebarItem(AppModule.REPORTS, "Relatórios", <FileSpreadsheet />, 'REPORTS', hasReadyReports)}
                
                <div className="pt-4 mt-4 border-t border-nexus-700/50">
                    {renderSidebarItem(AppModule.DEVICES, "Dispositivos", <Monitor />, 'DEVICES')}
                    {renderSidebarItem(AppModule.TEAM, "Equipe", <Shield />, 'USERS')}
                    {renderSidebarItem(AppModule.ROLES, "Perfis", <Key />, 'ROLES')}
                </div>
            </>
          )}
        </nav>

        <div className="p-4 border-t border-nexus-700 space-y-2">
          {!state.currentUser.isSuperAdmin && (
              <button 
                onClick={() => setIsSettingsOpen(true)}
                className="w-full flex items-center justify-center lg:justify-start gap-3 opacity-60 hover:opacity-100 transition-opacity cursor-pointer p-2 rounded hover:bg-nexus-700 text-slate-300"
              >
                <Settings size={20} />
                <span className="hidden lg:block text-sm">Configurações</span>
              </button>
          )}
          <button 
              onClick={logout}
              className="w-full flex items-center justify-center lg:justify-start gap-3 opacity-60 hover:opacity-100 transition-opacity cursor-pointer p-2 rounded hover:bg-red-900/30 text-red-300"
            >
              <LogOut size={20} />
              <span className="hidden lg:block text-sm">Sair</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        <header className="h-16 bg-nexus-800/50 backdrop-blur border-b border-nexus-700 flex items-center justify-between px-6">
           <h1 className="text-xl font-bold text-white">
             {activeTab === 'SAAS_ADMIN' && 'Painel Administrativo Geral'}
             {activeTab === 'DASHBOARD' && 'Painel de Controle'}
             {activeTab === 'BOOKINGS' && 'Gestão de Reservas'}
             {activeTab === 'CUSTOMERS' && 'Clientes & Fidelidade'}
             {activeTab === 'LOYALTY' && 'Programa de Recompensas'}
             {activeTab === 'INVENTORY' && 'Estoque de Produtos'}
             {activeTab === 'SUPPLIERS' && 'Gestão de Fornecedores'}
             {activeTab === 'PURCHASES' && 'Entrada de Notas Fiscais'}
             {activeTab === 'TRANSACTIONS' && 'Histórico Financeiro'}
             {activeTab === 'REPORTS' && 'Relatórios e Exportações'}
             {activeTab === 'USERS' && 'Controle de Equipe'}
             {activeTab === 'DEVICES' && 'Gerenciamento de Dispositivos'}
             {activeTab === 'ROLES' && 'Perfis de Acesso'}
           </h1>
           <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                 <div className="text-sm font-bold text-white">{state.currentUser.name}</div>
                 <div className="text-xs text-nexus-accent uppercase tracking-wider">
                     {state.currentUser.isSuperAdmin ? 'System Admin' : (state.roles.find(r => r.id === state.currentUser?.roleId)?.name || 'Usuário')}
                 </div>
              </div>
              <div className="h-8 w-px bg-nexus-700 mx-2"></div>
              <div className="text-sm font-mono text-nexus-accent">
                {new Date(currentTime).toLocaleTimeString('pt-BR')}
              </div>
           </div>
        </header>

        <div className="flex-1 overflow-auto bg-nexus-900 relative">
          {/* ... (Existing Tab Rendering Logic remains same, omitted for brevity as it's just rendering components) ... */}
           {/* Re-using existing rendering block */}
           {activeTab === 'SAAS_ADMIN' ? (
              /* ... SAAS ADMIN UI ... */
              <div className="p-6 h-full overflow-y-auto">
                  <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-2">
                    <Server className="text-nexus-accent" /> Administração Geral (SaaS)
                  </h2>
                  {/* ... (Stats and Tenants table as before) ... */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                      <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-700">
                          <h3 className="text-slate-400 text-sm font-bold uppercase mb-2">Total de Empresas</h3>
                          <div className="text-4xl font-bold text-white">{tenants.length}</div>
                      </div>
                      <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-700">
                          <h3 className="text-slate-400 text-sm font-bold uppercase mb-2">Aguardando Aprov.</h3>
                          <div className="text-4xl font-bold text-yellow-400">{tenants.filter(t => t.status === 'PENDING_APPROVAL').length}</div>
                      </div>
                      <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-700">
                          <h3 className="text-slate-400 text-sm font-bold uppercase mb-2">Pend. Email</h3>
                          <div className="text-4xl font-bold text-slate-500">{tenants.filter(t => t.status === 'PENDING_EMAIL').length}</div>
                      </div>
                      <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-700">
                          <h3 className="text-slate-400 text-sm font-bold uppercase mb-2">Ativos</h3>
                          <div className="text-4xl font-bold text-emerald-400">{tenants.filter(t => t.status === 'ACTIVE').length}</div>
                      </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      
                      {/* Tenants Table */}
                      <div className="lg:col-span-2 bg-nexus-800 rounded-xl border border-nexus-700 overflow-hidden flex flex-col h-[500px]">
                          <div className="p-4 bg-nexus-900 border-b border-nexus-700">
                              <h3 className="font-bold text-white">Solicitações e Tenants</h3>
                          </div>
                          <div className="flex-1 overflow-y-auto">
                            <table className="w-full text-left">
                                <thead className="bg-nexus-900 text-slate-400 text-xs uppercase sticky top-0 z-10">
                                    <tr>
                                        <th className="p-4">Empresa / Doc</th>
                                        <th className="p-4">Contato</th>
                                        <th className="p-4">Status</th>
                                        <th className="p-4 text-center">Ações</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-nexus-700 text-slate-300">
                                    {tenants.map(t => (
                                        <tr key={t.id} className="hover:bg-nexus-700/50">
                                            <td className="p-4">
                                                <div className="font-bold text-white">{t.name}</div>
                                                <div className="text-xs text-slate-500">{t.documentType}: {t.document}</div>
                                                <div className="text-[10px] text-nexus-accent bg-nexus-900 px-1 rounded w-fit mt-1">/{t.slug}</div>
                                            </td>
                                            <td className="p-4 text-sm">
                                                <div className="flex items-center gap-1"><Mail size={12}/> {t.ownerEmail}</div>
                                                <div className="flex items-center gap-1"><Users size={12}/> {t.phone}</div>
                                            </td>
                                            <td className="p-4">
                                                <span className={`text-[10px] font-bold px-2 py-1 rounded border 
                                                    ${t.status === 'ACTIVE' ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 
                                                      t.status === 'PENDING_APPROVAL' ? 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' : 
                                                      t.status === 'PENDING_EMAIL' ? 'bg-slate-700 text-slate-400 border-slate-600' :
                                                      'bg-red-500/20 text-red-400 border-red-500/30'}`}>
                                                    {t.status === 'PENDING_EMAIL' ? 'AG. EMAIL' : t.status === 'PENDING_APPROVAL' ? 'AG. APROVAÇÃO' : t.status}
                                                </span>
                                            </td>
                                            <td className="p-4 text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    {t.status === 'PENDING_APPROVAL' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleApprove(t.id, t.name)}
                                                            className="bg-emerald-600 hover:bg-emerald-500 text-white p-2 rounded shadow-md transition-all hover:scale-110"
                                                            title="Aprovar Cadastro"
                                                        >
                                                            <Check size={16} />
                                                        </button>
                                                    )}
                                                    <button 
                                                        type="button"
                                                        onClick={() => { if(window.confirm(`Excluir empresa ${t.name}? Todos os dados serão perdidos.`)) deleteTenant(t.id); }}
                                                        className="text-slate-500 hover:text-red-500 transition-colors p-2 hover:bg-red-500/10 rounded"
                                                        title="Excluir Tenant"
                                                    >
                                                        <Trash size={16} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                          </div>
                      </div>
                      
                      {/* SMTP Form Re-used */}
                      <div className="bg-nexus-800 rounded-xl border border-nexus-700 p-6 h-fit">
                          <h3 className="font-bold text-white mb-4 flex items-center gap-2">
                              <Settings size={18} className="text-nexus-accent" /> Configuração SMTP
                          </h3>
                          <form onSubmit={handleSaveSmtp} className="space-y-4">
                              {/* ... (Existing SMTP fields) ... */}
                              <div>
                                  <label className="block text-xs text-slate-400 mb-1">Host SMTP</label>
                                  <input 
                                    type="text"
                                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                    placeholder="smtp.example.com"
                                    value={smtpForm.host}
                                    onChange={e => setSmtpForm({...smtpForm, host: e.target.value})}
                                  />
                              </div>
                              <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <label className="block text-xs text-slate-400 mb-1">Porta</label>
                                    <input 
                                        type="text"
                                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                        placeholder="587"
                                        value={smtpForm.port}
                                        onChange={e => setSmtpForm({...smtpForm, port: e.target.value})}
                                    />
                                  </div>
                                  <div className="flex items-center pt-4">
                                      <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                                          <input 
                                            type="checkbox" 
                                            className="accent-nexus-accent"
                                            checked={smtpForm.secure}
                                            onChange={e => setSmtpForm({...smtpForm, secure: e.target.checked})}
                                          />
                                          SSL/TLS
                                      </label>
                                  </div>
                              </div>
                              <div>
                                  <label className="block text-xs text-slate-400 mb-1">Usuário</label>
                                  <input 
                                    type="text"
                                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                    value={smtpForm.user}
                                    onChange={e => setSmtpForm({...smtpForm, user: e.target.value})}
                                  />
                              </div>
                              <div>
                                  <label className="block text-xs text-slate-400 mb-1">Senha</label>
                                  <input 
                                    type="password"
                                    className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                    value={smtpForm.pass}
                                    onChange={e => setSmtpForm({...smtpForm, pass: e.target.value})}
                                  />
                              </div>
                              <button className="w-full bg-nexus-700 hover:bg-nexus-600 text-white font-bold py-2 rounded text-sm transition-colors border border-nexus-600">
                                  Salvar Configuração
                              </button>
                          </form>
                      </div>
                  </div>
              </div>
           ) : (
                /* ... Standard User Tabs ... */
                <>
                {activeTab === 'DASHBOARD' && checkPermission(AppModule.DASHBOARD) > PermissionLevel.HIDDEN && (
                    <Dashboard 
                    stations={state.stations}
                    sessions={state.sessions}
                    currentTime={currentTime}
                    products={state.products}
                    customers={state.customers}
                    bookings={state.bookings}
                    onStartSession={startSession}
                    onStopSession={stopSession}
                    onAddProduct={addProductToSession}
                    onRemoveProduct={removeProductFromSession}
                    onAddTime={addTimeToSession}
                    onApplyDiscount={applyDiscount}
                    permissionLevel={checkPermission(AppModule.DASHBOARD)}
                    />
                )}
                {activeTab === 'BOOKINGS' && checkPermission(AppModule.BOOKINGS) > PermissionLevel.HIDDEN && (
                    <Bookings 
                        bookings={state.bookings}
                        stations={state.stations}
                        customers={state.customers}
                        onAddBooking={addBooking}
                        onCancelBooking={cancelBooking}
                        onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'CUSTOMERS' && checkPermission(AppModule.CUSTOMERS) > PermissionLevel.HIDDEN && (
                    <Customers 
                        customers={state.customers}
                        onAddCustomer={addCustomer}
                        transactions={state.transactions}
                        onAddBalance={addCustomerBalance}
                        onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'LOYALTY' && checkPermission(AppModule.LOYALTY) > PermissionLevel.HIDDEN && (
                    <Loyalty 
                        rewards={state.rewards}
                        customers={state.customers}
                        settings={state.settings}
                        onUpdateSettings={updateSettings}
                        onAddReward={addReward}
                        onUpdateReward={updateReward}
                        onDeleteReward={deleteReward}
                        onRedeemReward={redeemRewardForCustomer}
                        onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'INVENTORY' && checkPermission(AppModule.INVENTORY) > PermissionLevel.HIDDEN && (
                    <Inventory 
                    products={state.products}
                    stockMovements={state.stockMovements}
                    onUpdateStock={updateProductStock}
                    onAddProduct={addNewProduct}
                    onUpdateProduct={updateProduct}
                    onDeleteProduct={deleteProduct}
                    permissionLevel={checkPermission(AppModule.INVENTORY)}
                    checkPermission={checkPermission}
                    onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'SUPPLIERS' && checkPermission(AppModule.SUPPLIERS) > PermissionLevel.HIDDEN && (
                    <Suppliers
                        suppliers={state.suppliers}
                        onAddSupplier={addSupplier}
                        onUpdateSupplier={updateSupplier}
                        onDeleteSupplier={deleteSupplier}
                        onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'PURCHASES' && checkPermission(AppModule.PURCHASES) > PermissionLevel.HIDDEN && (
                    <Purchases
                        purchases={state.purchases}
                        suppliers={state.suppliers}
                        products={state.products}
                        onAddPurchase={addPurchaseOrder}
                        onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'TRANSACTIONS' && checkPermission(AppModule.TRANSACTIONS) > PermissionLevel.HIDDEN && (
                    <Transactions transactions={state.transactions} onRequestReport={handleRequestReport} />
                )}
                {activeTab === 'REPORTS' && checkPermission(AppModule.REPORTS) > PermissionLevel.HIDDEN && (
                    <Reports 
                        reports={state.reports}
                        onRequestReport={handleRequestReport}
                        onDeleteReport={deleteReport}
                    />
                )}
                {activeTab === 'USERS' && checkPermission(AppModule.TEAM) > PermissionLevel.HIDDEN && (
                    <UserManagement 
                    users={state.systemUsers}
                    roles={state.roles}
                    onAddUser={addSystemUser}
                    onRemoveUser={removeSystemUser}
                    currentUser={state.currentUser}
                    onRequestReport={handleRequestReport}
                    />
                )}
                {activeTab === 'ROLES' && checkPermission(AppModule.ROLES) > PermissionLevel.HIDDEN && (
                    <RoleManagement 
                        roles={state.roles}
                        onAddRole={addRole}
                        onUpdateRole={updateRole}
                        onDeleteRole={deleteRole}
                        onRequestReport={handleRequestReport}
                    /> 
                )}
                {activeTab === 'DEVICES' && checkPermission(AppModule.DEVICES) > PermissionLevel.HIDDEN && (
                    <DeviceManagement 
                    stations={state.stations}
                    onAddStation={addStation}
                    onUpdateStation={updateStation}
                    onRemoveStation={removeStation}
                    onRequestReport={handleRequestReport}
                    />
                )}
                </>
           )}
        </div>
      </main>

      {/* TOAST NOTIFICATION */}
      {toastMessage && (
          <div className="fixed bottom-6 right-6 bg-nexus-800 border border-nexus-accent text-white px-6 py-4 rounded-xl shadow-2xl flex items-center gap-3 animate-in slide-in-from-bottom-5 z-50">
              <CheckCircle className="text-nexus-accent" size={24} />
              <div>
                  <h4 className="font-bold text-sm">Sucesso</h4>
                  <p className="text-xs text-slate-400">{toastMessage}</p>
              </div>
          </div>
      )}

      {/* Settings Modal (Updated with Tabs) */}
      {isSettingsOpen && !state.currentUser.isSuperAdmin && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50">
             <div className="bg-nexus-800 p-6 rounded-xl border border-nexus-600 w-full max-w-xl shadow-2xl relative h-[90vh] flex flex-col">
                <button 
                    onClick={() => setIsSettingsOpen(false)}
                    className="absolute top-4 right-4 text-slate-400 hover:text-white"
                >
                    <X size={20} />
                </button>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Settings className="text-nexus-accent"/> Configurações
                </h3>

                {/* Tabs */}
                <div className="flex gap-2 mb-6 border-b border-nexus-700">
                    <button 
                        onClick={() => setSettingsTab('DATA')}
                        className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors ${settingsTab === 'DATA' ? 'border-nexus-accent text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
                    >
                        Dados e Backup
                    </button>
                    <button 
                         onClick={() => setSettingsTab('BRANDING')}
                         className={`px-4 py-2 text-sm font-bold border-b-2 transition-colors flex items-center gap-2 ${settingsTab === 'BRANDING' ? 'border-nexus-accent text-white' : 'border-transparent text-slate-400 hover:text-white'}`}
                    >
                        <Palette size={14} /> Personalização
                    </button>
                </div>
                
                <div className="flex-1 overflow-y-auto pr-2">
                    {settingsTab === 'DATA' ? (
                        <div className="space-y-4">
                            <div className="p-4 bg-nexus-900 rounded border border-nexus-700">
                                <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                                    <Download size={18} /> Backup
                                </h4>
                                <p className="text-sm text-slate-400 mb-3">Baixe uma cópia de segurança de todos os seus dados.</p>
                                <button 
                                    onClick={handleExport}
                                    className="w-full bg-nexus-700 hover:bg-nexus-600 text-white py-2 rounded font-medium transition-colors"
                                >
                                    Exportar Dados (JSON)
                                </button>
                            </div>

                            <div className="p-4 bg-nexus-900 rounded border border-nexus-700">
                                <h4 className="font-bold text-white mb-2 flex items-center gap-2">
                                    <Upload size={18} /> Restaurar
                                </h4>
                                <p className="text-sm text-slate-400 mb-3">Carregue um arquivo de backup anterior.</p>
                                <input 
                                    type="file" 
                                    accept=".json" 
                                    ref={fileInputRef} 
                                    style={{ display: 'none' }} 
                                    onChange={handleFileChange}
                                />
                                <button 
                                    onClick={handleImportClick}
                                    className="w-full bg-nexus-700 hover:bg-nexus-600 text-white py-2 rounded font-medium transition-colors"
                                >
                                    Importar Dados
                                </button>
                            </div>

                            <div className="p-4 bg-red-900/20 rounded border border-red-900/50">
                                <h4 className="font-bold text-red-400 mb-2 flex items-center gap-2">
                                    <Trash size={18} /> Zona de Perigo
                                </h4>
                                <p className="text-sm text-red-300/70 mb-3">Apagar todos os dados e começar do zero.</p>
                                <button 
                                    onClick={handleReset}
                                    className="w-full bg-red-900/50 hover:bg-red-900 text-red-200 py-2 rounded font-medium transition-colors border border-red-800"
                                >
                                    Resetar Sistema
                                </button>
                            </div>
                        </div>
                    ) : (
                        <form onSubmit={handleSaveBranding} className="space-y-6">
                            <div className="p-4 bg-nexus-900 rounded border border-nexus-700 space-y-4">
                                <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <LinkIcon size={18} className="text-nexus-accent" /> URL Personalizada
                                </h4>
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">Identificador (Slug)</label>
                                    <div className="flex items-center">
                                        <span className="bg-nexus-800 text-slate-500 border border-nexus-700 border-r-0 rounded-l p-2 text-sm">
                                            nexus.com/
                                        </span>
                                        <input 
                                            type="text"
                                            required
                                            className="w-full bg-nexus-900 border border-nexus-700 rounded-r p-2 text-white text-sm focus:border-nexus-accent outline-none"
                                            value={brandingForm.slug}
                                            onChange={e => setBrandingForm({...brandingForm, slug: e.target.value})}
                                            placeholder="minha-empresa"
                                        />
                                    </div>
                                    <p className="text-[10px] text-slate-500 mt-1">
                                        Use este link para acessar diretamente a tela de login com sua marca.
                                    </p>
                                </div>
                            </div>

                            <div className="p-4 bg-nexus-900 rounded border border-nexus-700 space-y-4">
                                <h4 className="font-bold text-white mb-4 flex items-center gap-2">
                                    <ImageIcon size={18} className="text-nexus-accent" /> Identidade Visual
                                </h4>
                                
                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">URL do Logotipo</label>
                                    <input 
                                        type="text"
                                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm focus:border-nexus-accent outline-none"
                                        value={brandingForm.logoUrl}
                                        onChange={e => setBrandingForm({...brandingForm, logoUrl: e.target.value})}
                                        placeholder="https://exemplo.com/logo.png"
                                    />
                                    {brandingForm.logoUrl && (
                                        <div className="mt-2 p-2 bg-nexus-800 rounded border border-nexus-700 flex justify-center">
                                            <img src={brandingForm.logoUrl} alt="Preview" className="h-12 object-contain" />
                                        </div>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-sm text-slate-400 mb-1">URL Fundo (Login)</label>
                                    <input 
                                        type="text"
                                        className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm focus:border-nexus-accent outline-none"
                                        value={brandingForm.loginBackgroundUrl}
                                        onChange={e => setBrandingForm({...brandingForm, loginBackgroundUrl: e.target.value})}
                                        placeholder="https://exemplo.com/background.jpg"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <label className="block text-sm text-slate-400 mb-1">Cor Primária</label>
                                        <div className="flex gap-2 items-center">
                                            <input 
                                                type="color"
                                                className="w-10 h-10 rounded cursor-pointer bg-transparent"
                                                value={brandingForm.primaryColor}
                                                onChange={e => setBrandingForm({...brandingForm, primaryColor: e.target.value})}
                                            />
                                            <input 
                                                type="text"
                                                className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                                value={brandingForm.primaryColor}
                                                onChange={e => setBrandingForm({...brandingForm, primaryColor: e.target.value})}
                                            />
                                        </div>
                                    </div>
                                    <div>
                                        <label className="block text-sm text-slate-400 mb-1">Cor Destaque</label>
                                        <div className="flex gap-2 items-center">
                                            <input 
                                                type="color"
                                                className="w-10 h-10 rounded cursor-pointer bg-transparent"
                                                value={brandingForm.accentColor}
                                                onChange={e => setBrandingForm({...brandingForm, accentColor: e.target.value})}
                                            />
                                            <input 
                                                type="text"
                                                className="w-full bg-nexus-900 border border-nexus-700 rounded p-2 text-white text-sm"
                                                value={brandingForm.accentColor}
                                                onChange={e => setBrandingForm({...brandingForm, accentColor: e.target.value})}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <button 
                                type="submit"
                                className="w-full bg-nexus-accent text-nexus-900 font-bold py-3 rounded-lg shadow-lg hover:bg-cyan-600 transition-colors"
                            >
                                Salvar Alterações
                            </button>
                        </form>
                    )}
                </div>
             </div>
          </div>
      )}
    </div>
  );
}

export default App;
