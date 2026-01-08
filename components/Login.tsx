
import React, { useState, useEffect } from 'react';
import { Gamepad2, Lock, User, ArrowRight, Building, Mail, ArrowLeft, Phone, FileText, CheckCircle } from 'lucide-react';
import { Organization, OrganizationBranding } from '../types';

interface LoginProps {
  onLogin: (u: string, p: string) => { success: boolean, message?: string };
  onRegister: (data: { orgName: string, adminName: string, email: string, password: string, phone: string, document: string, documentType: 'CPF'|'CNPJ' }) => { success: boolean, message: string };
}

export const Login: React.FC<LoginProps> = ({ onLogin, onRegister }) => {
  const [mode, setMode] = useState<'LOGIN' | 'REGISTER' | 'PENDING_APPROVAL'>('LOGIN');

  // Custom Branding State
  const [branding, setBranding] = useState<OrganizationBranding | null>(null);
  const [orgName, setOrgTitle] = useState('NEXUS');
  const [isLoadingBranding, setIsLoadingBranding] = useState(true);

  // Login State
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  
  // Registration State
  const [regOrgName, setRegOrgName] = useState('');
  const [adminName, setAdminName] = useState('');
  const [email, setEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [docType, setDocType] = useState<'CPF' | 'CNPJ'>('CNPJ');
  const [document, setDocument] = useState('');

  const [error, setError] = useState('');

  // --- SLUG & BRANDING DETECTION ---
  useEffect(() => {
    // 1. Get Slug from URL (Sub-path simulation)
    // Assumes format: domain.com/slug or just /slug in local env
    const pathSegments = window.location.pathname.split('/').filter(Boolean);
    const slug = pathSegments.length > 0 ? pathSegments[pathSegments.length - 1] : null;

    if (slug) {
        try {
            const stored = localStorage.getItem('nexus_saas_tenants');
            if (stored) {
                const tenants = JSON.parse(stored) as Organization[];
                const matchedTenant = tenants.find(t => t.slug === slug);
                if (matchedTenant) {
                    setOrgTitle(matchedTenant.name);
                    setBranding(matchedTenant.branding || null);
                }
            }
        } catch (e) {
            console.error("Error loading branding", e);
        }
    }
    setIsLoadingBranding(false);
  }, []);

  // --- HELPERS ---
  const maskPhone = (v: string) => {
    return v.replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/g, '($1) $2')
      .replace(/(\d)(\d{4})$/, '$1-$2')
      .slice(0, 15);
  };

  const maskCPF = (v: string) => {
    return v.replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .slice(0, 14);
  };

  const maskCNPJ = (v: string) => {
    return v.replace(/\D/g, '')
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2')
      .slice(0, 18);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'LOGIN') {
        const result = onLogin(username, password);
        if (!result.success) {
          setError(result.message || 'Erro ao entrar.');
        }
    } else {
        if (!regOrgName || !adminName || !email || !regPassword || !phone || !document) {
            setError('Preencha todos os campos obrigatórios.');
            return;
        }
        
        // Basic validation
        if (docType === 'CPF' && document.replace(/\D/g, '').length !== 11) {
            setError('CPF inválido.'); return;
        }
        if (docType === 'CNPJ' && document.replace(/\D/g, '').length !== 14) {
            setError('CNPJ inválido.'); return;
        }

        // Use the prop function instead of a local hook instance to ensure App state updates
        const result = onRegister({
            orgName: regOrgName,
            adminName,
            email,
            password: regPassword,
            phone,
            document: document.replace(/\D/g, ''),
            documentType: docType
        });

        if (result.success) {
             setMode('PENDING_APPROVAL');
        } else {
             setError(result.message);
        }
    }
  };

  // Styles Helpers
  const getPrimaryColor = () => branding?.primaryColor || '#06b6d4'; // default accent
  const getButtonColor = () => branding?.accentColor || '#06b6d4';
  const getBackgroundColor = () => branding?.loginBackgroundUrl ? `url(${branding.loginBackgroundUrl})` : undefined;

  // --- CONFIRMATION VIEW (NOW SHOWS SUCCESS/ACTIVE) ---
  if (mode === 'PENDING_APPROVAL') {
      return (
        <div className="min-h-screen bg-nexus-900 flex items-center justify-center relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.1),transparent_70%)] pointer-events-none"></div>
            
            <div className="w-full max-w-md p-8 relative z-10 animate-in fade-in zoom-in duration-500">
                <div className="bg-nexus-800 border border-nexus-700 rounded-2xl p-8 shadow-2xl text-center">
                    <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6 border border-emerald-500/50">
                        <CheckCircle size={40} className="text-emerald-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Cadastro Aprovado!</h2>
                    <p className="text-slate-400 mb-6">
                        Sua organização foi criada com sucesso e seu acesso foi <span className="text-emerald-400 font-bold">liberado</span>.
                    </p>
                    
                    <div className="bg-nexus-900/50 p-4 rounded-lg mb-6 border border-nexus-700 text-sm text-slate-500">
                        <p>Use suas credenciais para acessar o painel administrativo agora mesmo.</p>
                    </div>

                    <button 
                        onClick={() => {
                            setMode('LOGIN');
                            setUsername(email);
                            setPassword(''); 
                        }}
                        className="w-full bg-nexus-accent hover:bg-cyan-600 text-nexus-900 font-bold py-3 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                        <ArrowLeft size={18} /> Ir para Login
                    </button>
                </div>
            </div>
        </div>
      );
  }

  // --- LOGIN / REGISTER VIEW ---
  return (
    <div 
        className="min-h-screen flex items-center justify-center relative overflow-hidden py-10 bg-cover bg-center"
        style={{
            backgroundColor: !branding?.loginBackgroundUrl ? '#0f172a' : undefined,
            backgroundImage: getBackgroundColor()
        }}
    >
      {/* Fallback/Overlay Background Elements */}
      {!branding?.loginBackgroundUrl && (
          <>
            <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_50%_50%,rgba(6,182,212,0.1),transparent_70%)] pointer-events-none"></div>
            <div className="absolute -top-20 -left-20 w-64 h-64 bg-nexus-accent/10 rounded-full blur-3xl"></div>
            <div className="absolute bottom-20 right-20 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl"></div>
          </>
      )}

      {/* Overlay for readability if custom background */}
      {branding?.loginBackgroundUrl && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm"></div>
      )}

      <div className="w-full max-w-md p-6 relative z-10 animate-in fade-in zoom-in duration-500">
        <div className="text-center mb-6">
            {branding?.logoUrl ? (
                <img src={branding.logoUrl} alt={orgName} className="h-24 mx-auto mb-4 object-contain drop-shadow-2xl" />
            ) : (
                <div 
                    className="w-16 h-16 bg-nexus-800 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-nexus-700 shadow-[0_0_20px_rgba(6,182,212,0.2)]"
                    style={{ borderColor: branding ? getPrimaryColor() : undefined }}
                >
                    <Gamepad2 size={32} style={{ color: getPrimaryColor() }} />
                </div>
            )}
            
            <h1 className="text-3xl font-bold text-white tracking-tight mb-1">{orgName}</h1>
            {!branding && <p className="text-nexus-accent/80 font-mono tracking-widest text-xs uppercase">GameHouse Manager SaaS</p>}
        </div>

        <div className="bg-nexus-800/80 backdrop-blur-md border border-nexus-700 rounded-2xl p-6 shadow-2xl">
          <div className="flex justify-center mb-6">
              <div className="bg-nexus-900/50 rounded-lg p-1 flex w-full">
                  <button 
                    onClick={() => { setMode('LOGIN'); setError(''); }}
                    className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${mode === 'LOGIN' ? 'text-nexus-900 shadow' : 'text-slate-400 hover:text-white'}`}
                    style={mode === 'LOGIN' ? { backgroundColor: getButtonColor(), color: '#0f172a' } : {}}
                  >
                      Acessar
                  </button>
                  <button 
                    onClick={() => { setMode('REGISTER'); setError(''); }}
                    className={`flex-1 py-2 rounded-md text-sm font-bold transition-all ${mode === 'REGISTER' ? 'text-nexus-900 shadow' : 'text-slate-400 hover:text-white'}`}
                    style={mode === 'REGISTER' ? { backgroundColor: getButtonColor(), color: '#0f172a' } : {}}
                  >
                      Criar Conta
                  </button>
              </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {mode === 'REGISTER' && (
                <div className="space-y-3 animate-in slide-in-from-right-4">
                    <div className="flex gap-2 mb-2">
                        <button 
                            type="button" 
                            onClick={() => { setDocType('CNPJ'); setDocument(''); }}
                            className={`flex-1 text-xs py-1.5 rounded border ${docType === 'CNPJ' ? 'bg-nexus-700 border-nexus-500 text-white' : 'bg-transparent border-nexus-700 text-slate-500'}`}
                        >
                            Pessoa Jurídica (CNPJ)
                        </button>
                        <button 
                            type="button" 
                            onClick={() => { setDocType('CPF'); setDocument(''); }}
                            className={`flex-1 text-xs py-1.5 rounded border ${docType === 'CPF' ? 'bg-nexus-700 border-nexus-500 text-white' : 'bg-transparent border-nexus-700 text-slate-500'}`}
                        >
                            Pessoa Física (CPF)
                        </button>
                    </div>

                    {/* Organization Name */}
                    <div className="relative">
                        <Building size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="text"
                            required
                            value={regOrgName}
                            onChange={e => setRegOrgName(e.target.value)}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder={docType === 'CNPJ' ? "Razão Social / Nome Fantasia" : "Nome do Negócio"}
                        />
                    </div>

                    {/* Document */}
                    <div className="relative">
                        <FileText size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="text"
                            required
                            value={document}
                            onChange={e => setDocument(docType === 'CNPJ' ? maskCNPJ(e.target.value) : maskCPF(e.target.value))}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder={docType === 'CNPJ' ? "CNPJ" : "CPF"}
                        />
                    </div>

                    {/* Admin Name */}
                    <div className="relative">
                        <User size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="text"
                            required
                            value={adminName}
                            onChange={e => setAdminName(e.target.value)}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder="Nome do Responsável"
                        />
                    </div>

                    {/* Phone */}
                    <div className="relative">
                        <Phone size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="tel"
                            required
                            value={phone}
                            onChange={e => setPhone(maskPhone(e.target.value))}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder="(00) 00000-0000"
                        />
                    </div>

                    {/* Email */}
                    <div className="relative">
                        <Mail size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={e => setEmail(e.target.value)}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder="E-mail Corporativo"
                        />
                    </div>

                    {/* Password */}
                    <div className="relative">
                        <Lock size={16} className="absolute left-3 top-3 text-slate-500" />
                        <input
                            type="password"
                            required
                            value={regPassword}
                            onChange={e => setRegPassword(e.target.value)}
                            className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-2.5 pl-9 pr-4 text-white placeholder-slate-600 focus:border-nexus-accent outline-none text-sm"
                            placeholder="Senha de Acesso"
                        />
                    </div>
                </div>
            )}

            {mode === 'LOGIN' && (
                <div className="space-y-4 animate-in slide-in-from-left-4">
                    <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                        <Mail size={18} />
                        </div>
                        <input
                        type="text"
                        required
                        value={username}
                        onChange={e => setUsername(e.target.value)}
                        className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:ring-1 outline-none transition-all"
                        style={{ borderColor: branding ? getPrimaryColor() : undefined }}
                        placeholder="E-mail de Acesso"
                        />
                    </div>

                    <div className="relative">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
                        <Lock size={18} />
                        </div>
                        <input
                        type="password"
                        required
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        className="w-full bg-nexus-900/80 border border-nexus-700 rounded-lg py-3 pl-10 pr-4 text-white placeholder-slate-600 focus:ring-1 outline-none transition-all"
                        style={{ borderColor: branding ? getPrimaryColor() : undefined }}
                        placeholder="Senha"
                        />
                    </div>
                </div>
            )}

            {error && (
              <div className="bg-red-500/10 border border-red-500/20 rounded p-3 text-red-400 text-xs text-center font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="w-full font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-transform hover:scale-[1.02] shadow-lg mt-4"
              style={{ backgroundColor: getButtonColor(), color: '#0f172a' }}
            >
              {mode === 'LOGIN' ? 'ENTRAR' : 'CADASTRAR EMPRESA'} <ArrowRight size={18} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
