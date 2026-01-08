
import { useState, useEffect } from 'react';
import { AppState, Session, Station, Product, Transaction, SessionType, CartItem, Customer, Booking, LoyaltyTier, Reward, SystemUser, UserRole, Role, AppModule, PermissionLevel, Supplier, PurchaseOrder, StockMovement, StockMovementType, ReportRequest, ReportType, ReportStatus, Organization, SaaSPlan, GlobalSettings } from '../types';
import { INITIAL_STATIONS, INITIAL_PRODUCTS, INITIAL_REWARDS, DEFAULT_HOURLY_RATE, INITIAL_CUSTOMERS, POINTS_PER_CURRENCY, REDEMPTION_RATE, TIER_THRESHOLDS, TIER_MULTIPLIERS, INITIAL_SYSTEM_USERS, DEFAULT_ROLES } from '../constants';

// Simple ID generator
const generateId = () => Math.random().toString(36).substr(2, 9);

// DEFAULT EMPTY STATE
const EMPTY_STATE: AppState = {
    systemUsers: INITIAL_SYSTEM_USERS,
    roles: DEFAULT_ROLES,
    currentUser: null,
    stations: INITIAL_STATIONS,
    sessions: {},
    products: INITIAL_PRODUCTS,
    transactions: [],
    customers: INITIAL_CUSTOMERS,
    bookings: [],
    rewards: INITIAL_REWARDS,
    suppliers: [],
    purchases: [],
    stockMovements: [],
    reports: [],
    settings: {
        defaultHourlyRate: DEFAULT_HOURLY_RATE,
        currency: 'BRL',
        pointsPerCurrency: POINTS_PER_CURRENCY,
        redemptionRate: REDEMPTION_RATE
    }
};

// SUPER ADMIN CREDENTIALS
const SUPER_ADMIN_USER: SystemUser = {
    id: 'super-admin-001',
    name: 'Super Administrador',
    username: 'master',
    password: 'nexus',
    roleId: 'role-super-admin',
    isSuperAdmin: true
};

export const useGameHouseStore = () => {
  // SAAS: Meta state (List of all tenants)
  const [tenants, setTenants] = useState<Organization[]>(() => {
      try {
          const stored = localStorage.getItem('nexus_saas_tenants');
          return stored ? JSON.parse(stored) : [];
      } catch { return []; }
  });

  // Global Settings (Super Admin)
  const [globalSettings, setGlobalSettingsState] = useState<GlobalSettings>(() => {
      try {
          const stored = localStorage.getItem('nexus_global_settings');
          return stored ? JSON.parse(stored) : { smtpHost: '', smtpPort: '', smtpUser: '', smtpPass: '', smtpSecure: false };
      } catch { return { smtpHost: '', smtpPort: '', smtpUser: '', smtpPass: '', smtpSecure: false }; }
  });

  // Current active tenant ID
  const [currentTenantId, setCurrentTenantId] = useState<string | null>(null);

  // The actual App State (loaded based on tenant)
  const [state, setState] = useState<AppState>(EMPTY_STATE);

  // --- SAAS: LOAD DATA WHEN TENANT CHANGES ---
  useEffect(() => {
      if (currentTenantId) {
          try {
              const dataKey = `nexus_saas_data_${currentTenantId}`;
              const savedData = localStorage.getItem(dataKey);
              if (savedData) {
                  const parsed = JSON.parse(savedData);
                  setState(prev => ({ 
                      ...parsed, 
                      currentUser: prev.currentUser || parsed.currentUser,
                      organization: tenants.find(t => t.id === currentTenantId),
                      globalSettings // Inject global settings
                  }));
              } else {
                  setState({ ...EMPTY_STATE, globalSettings });
              }
          } catch (e) {
              console.error("Failed to load tenant data", e);
              setState(EMPTY_STATE);
          }
      } else {
          // No tenant selected. This happens on Logout OR when logged in as Super Admin.
          // We must be careful not to wipe the Super Admin session when tenants list changes (e.g. approve/delete).
          setState(prev => {
              if (prev.currentUser?.isSuperAdmin) {
                  // Keep Super Admin session
                  return { ...prev, globalSettings };
              }
              // Otherwise, reset to empty (logout state)
              return { ...EMPTY_STATE, globalSettings };
          });
      }
  }, [currentTenantId, tenants, globalSettings]);

  // --- SAAS: PERSIST DATA ON CHANGE ---
  useEffect(() => {
    if (currentTenantId && state.organization) { 
        try {
            // Save App Data
            const dataKey = `nexus_saas_data_${currentTenantId}`;
            const stateToSave = { ...state, currentUser: null }; 
            localStorage.setItem(dataKey, JSON.stringify(stateToSave));
            
            // Save Tenants List (in case it was updated - e.g. branding changes)
            // We need to merge the current state.organization into the tenants array
            const updatedTenants = tenants.map(t => t.id === currentTenantId ? state.organization! : t);
            // Optimization: Only write if something changed to avoid loop
            // For simplicity in this demo, we assume sync is handled by actions, but this ensures consistency
            // However, writing to tenants state here might cause loops if not careful.
            // Better to handle tenant updates in specific actions.
        } catch (e) {
            console.error("Failed to save data", e);
        }
    }
  }, [state, currentTenantId]);

  // --- MIGRATION ---
  useEffect(() => {
      const oldData = localStorage.getItem('nexus_gamehouse_data_v4');
      if (oldData && tenants.length === 0) {
          const newTenantId = 'org-legacy';
          const newTenant: Organization = {
              id: newTenantId,
              name: 'Minha GameHouse (Legado)',
              slug: 'legacy',
              plan: 'PRO',
              ownerEmail: 'admin@legacy.com',
              phone: '00000000000',
              document: '00000000000',
              documentType: 'CPF',
              createdAt: Date.now(),
              status: 'ACTIVE'
          };
          
          const newTenants = [newTenant];
          localStorage.setItem('nexus_saas_tenants', JSON.stringify(newTenants));
          localStorage.setItem(`nexus_saas_data_${newTenantId}`, oldData);
          localStorage.removeItem('nexus_gamehouse_data_v4'); 
          
          setTenants(newTenants);
      }
  }, []); 

  const [currentTime, setCurrentTime] = useState(Date.now());

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  // --- ACTIONS ---

  // SAAS: Register
  const registerOrganization = (data: { orgName: string, adminName: string, email: string, password: string, phone: string, document: string, documentType: 'CPF'|'CNPJ' }): { success: boolean, message: string } => {
      // Check for duplicate username/email globally
      for (const tenant of tenants) {
          const dataKey = `nexus_saas_data_${tenant.id}`;
          const rawData = localStorage.getItem(dataKey);
          if (rawData) {
              const appData = JSON.parse(rawData);
              if (appData.systemUsers.some((u: SystemUser) => u.username === data.email)) {
                  return { success: false, message: "E-mail já cadastrado no sistema." };
              }
          }
      }

      if (data.email === SUPER_ADMIN_USER.username) {
           return { success: false, message: "E-mail reservado." };
      }

      // Generate Slug
      let slug = data.orgName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      // Simple uniqueness check (not perfect for high concurrency but fine for local demo)
      if (tenants.some(t => t.slug === slug)) {
          slug = `${slug}-${Math.floor(Math.random() * 1000)}`;
      }

      const orgId = generateId();
      const newOrg: Organization = {
          id: orgId,
          name: data.orgName,
          slug: slug,
          plan: 'STARTER',
          ownerEmail: data.email,
          phone: data.phone,
          document: data.document,
          documentType: data.documentType,
          createdAt: Date.now(),
          status: 'ACTIVE'
      };

      const newAdminUser: SystemUser = {
          id: generateId(),
          name: data.adminName,
          username: data.email,
          password: data.password,
          roleId: 'role-admin'
      };

      const initialState: AppState = {
          ...EMPTY_STATE,
          organization: newOrg,
          systemUsers: [newAdminUser]
      };

      localStorage.setItem(`nexus_saas_data_${orgId}`, JSON.stringify(initialState));
      
      const newTenants = [...tenants, newOrg];
      setTenants(newTenants);
      localStorage.setItem('nexus_saas_tenants', JSON.stringify(newTenants));
      
      return { success: true, message: "Cadastro realizado com sucesso!" };
  };

  // SAAS: Update Organization (Branding/Slug)
  const updateOrganization = (updates: Partial<Organization>) => {
      if (!state.organization) return;
      
      // Check slug uniqueness if changing
      if (updates.slug && updates.slug !== state.organization.slug) {
          if (tenants.some(t => t.slug === updates.slug && t.id !== state.organization?.id)) {
              alert("Este identificador (slug) já está em uso.");
              return;
          }
      }

      const updatedOrg = { ...state.organization, ...updates };

      // 1. Update State
      setState(prev => ({ ...prev, organization: updatedOrg }));

      // 2. Update Tenants List
      const updatedTenants = tenants.map(t => t.id === updatedOrg.id ? updatedOrg : t);
      setTenants(updatedTenants);
      localStorage.setItem('nexus_saas_tenants', JSON.stringify(updatedTenants));
  };

  // SAAS: Approve Tenant (Super Admin)
  const approveTenant = (tenantId: string) => {
      const updatedTenants = tenants.map(t => {
          if (t.id === tenantId) return { ...t, status: 'ACTIVE' as const };
          return t;
      });
      setTenants(updatedTenants);
      localStorage.setItem('nexus_saas_tenants', JSON.stringify(updatedTenants));

      try {
          const dataKey = `nexus_saas_data_${tenantId}`;
          const rawData = localStorage.getItem(dataKey);
          if (rawData) {
              const appData = JSON.parse(rawData) as AppState;
              if (appData.organization) {
                  appData.organization.status = 'ACTIVE';
                  localStorage.setItem(dataKey, JSON.stringify(appData));
              }
          }
      } catch (e) {
          console.error("Error updating inner tenant status", e);
      }
  };

  // SAAS: Update Global Settings
  const updateGlobalSettings = (newSettings: GlobalSettings) => {
      setGlobalSettingsState(newSettings);
      localStorage.setItem('nexus_global_settings', JSON.stringify(newSettings));
      setState(prev => ({ ...prev, globalSettings: newSettings }));
  };

  const login = (username: string, password: string): { success: boolean, message?: string } => {
      // 0. Check Super Admin
      if (username === SUPER_ADMIN_USER.username && password === SUPER_ADMIN_USER.password) {
          setState({ ...EMPTY_STATE, currentUser: SUPER_ADMIN_USER, globalSettings });
          return { success: true };
      }

      // 1. Iterate through all tenants
      for (const tenant of tenants) {
          const dataKey = `nexus_saas_data_${tenant.id}`;
          const rawData = localStorage.getItem(dataKey);
          if (rawData) {
              const data = JSON.parse(rawData) as AppState;
              const user = data.systemUsers.find(u => u.username === username && u.password === password);
              
              if (user) {
                  // CHECK TENANT STATUS
                  const status = data.organization?.status || tenant.status;

                  if (status === 'PENDING_EMAIL') {
                      return { success: false, message: "E-mail não verificado." };
                  }
                  if (status === 'PENDING_APPROVAL') {
                      return { success: false, message: "Cadastro aguardando aprovação do administrador." };
                  }
                  if (status === 'SUSPENDED') {
                      return { success: false, message: "Conta suspensa. Contate o suporte." };
                  }

                  setCurrentTenantId(tenant.id);
                  const activeTenant = tenants.find(t => t.id === tenant.id) || tenant;
                  setState({ ...data, currentUser: user, organization: activeTenant, globalSettings });
                  return { success: true };
              }
          }
      }
      return { success: false, message: "Credenciais inválidas." };
  };

  const logout = () => {
      setState(prev => ({ ...prev, currentUser: null }));
      setCurrentTenantId(null);
  };

  const deleteTenant = (tenantId: string) => {
      if (!state.currentUser?.isSuperAdmin) {
          console.error("Delete denied: Not Super Admin");
          return;
      }
      
      const updatedTenants = tenants.filter(t => t.id !== tenantId);
      setTenants(updatedTenants);
      localStorage.setItem('nexus_saas_tenants', JSON.stringify(updatedTenants));
      localStorage.removeItem(`nexus_saas_data_${tenantId}`);
  };

  // --- PERMISSION HELPER ---
  const checkPermission = (module: AppModule): PermissionLevel => {
      if (!state.currentUser) return PermissionLevel.HIDDEN;
      if (state.currentUser.isSuperAdmin) return PermissionLevel.EDIT;
      
      const role = state.roles.find(r => r.id === state.currentUser?.roleId);
      if (!role) return PermissionLevel.HIDDEN;

      return role.permissions[module] ?? PermissionLevel.HIDDEN;
  };

  // ... (Standard actions)
  const addSystemUser = (user: Omit<SystemUser, 'id'>) => {
      const newUser: SystemUser = { ...user, id: generateId() };
      setState(prev => ({ ...prev, systemUsers: [...prev.systemUsers, newUser] }));
  };

  const removeSystemUser = (id: string) => {
      setState(prev => ({ ...prev, systemUsers: prev.systemUsers.filter(u => u.id !== id) }));
  };

  const addRole = (role: Omit<Role, 'id'>) => {
      const newRole: Role = { ...role, id: generateId() };
      setState(prev => ({ ...prev, roles: [...prev.roles, newRole] }));
  };

  const updateRole = (role: Role) => {
      setState(prev => ({
          ...prev,
          roles: prev.roles.map(r => r.id === role.id ? role : r)
      }));
  };

  const deleteRole = (id: string) => {
      if (state.systemUsers.some(u => u.roleId === id)) {
          alert("Não é possível excluir um perfil que está em uso por usuários.");
          return;
      }
      setState(prev => ({
          ...prev,
          roles: prev.roles.filter(r => r.id !== id && !r.isSystem)
      }));
  };
  
  const requestReport = (type: ReportType) => {
      const newReport: ReportRequest = {
          id: generateId(),
          type,
          status: 'PENDING',
          requestDate: Date.now()
      };
      setState(prev => ({ ...prev, reports: [newReport, ...prev.reports] }));
      setTimeout(() => {
          setState(prev => ({
             ...prev,
             reports: prev.reports.map(r => r.id === newReport.id ? { ...r, status: 'PROCESSING' } : r)
          }));
          setTimeout(() => {
              generateReportData(newReport.id, type);
          }, 2000);
      }, 500);
  };

  const generateReportData = (reportId: string, type: ReportType) => {
      let fileName = `Relatorio_${type}.csv`;
      const blob = new Blob(["DEMO DATA"], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      setState(prev => ({
          ...prev,
          reports: prev.reports.map(r => r.id === reportId ? { 
              ...r, 
              status: 'READY', 
              completionDate: Date.now(),
              downloadUrl: url,
              fileName,
              seen: false 
          } : r)
      }));
  };

  const markReportsAsSeen = () => {
      setState(prev => {
          const hasUnseen = prev.reports.some(r => r.status === 'READY' && !r.seen);
          if (!hasUnseen) return prev;
          return {
              ...prev,
              reports: prev.reports.map(r => r.status === 'READY' && !r.seen ? { ...r, seen: true } : r)
          };
      });
  };

  const deleteReport = (id: string) => {
      setState(prev => ({ ...prev, reports: prev.reports.filter(r => r.id !== id) }));
  };

  const addSupplier = (supplier: Omit<Supplier, 'id'>) => {
      const newSupplier = { ...supplier, id: generateId() };
      setState(prev => ({ ...prev, suppliers: [...prev.suppliers, newSupplier] }));
  };

  const updateSupplier = (supplier: Supplier) => {
      setState(prev => ({ ...prev, suppliers: prev.suppliers.map(s => s.id === supplier.id ? supplier : s) }));
  };

  const deleteSupplier = (id: string) => {
      setState(prev => ({ ...prev, suppliers: prev.suppliers.filter(s => s.id !== id) }));
  };

  const addPurchaseOrder = (poData: Omit<PurchaseOrder, 'id'>) => {
      const purchaseId = generateId();
      const newPurchase: PurchaseOrder = { ...poData, id: purchaseId };
      const timestamp = Date.now();
      setState(prev => {
          let updatedProducts = [...prev.products];
          let newMovements = [...prev.stockMovements];
          poData.items.forEach(item => {
              const productIndex = updatedProducts.findIndex(p => p.id === item.productId);
              if (productIndex > -1) {
                  const product = updatedProducts[productIndex];
                  const newStock = product.stock + item.quantity;
                  const newCost = item.unitCost;
                  updatedProducts[productIndex] = { ...product, stock: newStock, cost: newCost };
                  newMovements.push({
                      id: generateId(),
                      productId: product.id,
                      timestamp,
                      type: StockMovementType.IN,
                      quantity: item.quantity,
                      balanceAfter: newStock,
                      referenceId: purchaseId,
                      description: `Compra: ${poData.invoiceNumber}`
                  });
              }
          });
          return { ...prev, purchases: [newPurchase, ...prev.purchases], products: updatedProducts, stockMovements: newMovements };
      });
  };

  const importData = (jsonData: string) => {
      try {
          const parsed = JSON.parse(jsonData);
          if (parsed.stations && parsed.products) {
              const currentUser = state.currentUser;
              const organization = state.organization;
              const globalSettings = state.globalSettings;
              setState({ ...parsed, currentUser, organization, globalSettings });
              return true;
          }
          return false;
      } catch (e) { return false; }
  };

  const resetData = () => {
      const currentOrg = state.organization;
      const currentUser = state.currentUser;
      const global = state.globalSettings;
      setState({ ...EMPTY_STATE, organization: currentOrg, systemUsers: currentUser ? [currentUser] : INITIAL_SYSTEM_USERS, currentUser: currentUser, globalSettings: global });
  };

  const updateSettings = (newSettings: Partial<AppState['settings']>) => {
      setState(prev => ({ ...prev, settings: { ...prev.settings, ...newSettings } }));
  };

  const addCustomer = (c: any) => setState(prev => ({ ...prev, customers: [...prev.customers, { ...c, id: generateId(), points: 0, lifetimePoints: 0, balance: 0, tier: LoyaltyTier.BRONZE, joinedAt: Date.now() }] }));
  const addCustomerBalance = (id: string, amt: number, m: any) => setState(prev => {
      const c = prev.customers.find(cx => cx.id === id);
      if(!c) return prev;
      return {
          ...prev, 
          customers: prev.customers.map(cx => cx.id === id ? { ...cx, balance: cx.balance + amt } : cx),
          transactions: [{ id: generateId(), timestamp: Date.now(), customerId: id, type: 'DEPOSIT', totalAmount: amt, method: m, details: `Crédito: ${c.name}` }, ...prev.transactions]
      }
  });
  const addBooking = (b: any) => setState(prev => ({ ...prev, bookings: [...prev.bookings, { ...b, id: generateId(), status: 'CONFIRMED' }] }));
  const cancelBooking = (id: string) => setState(prev => ({ ...prev, bookings: prev.bookings.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b) }));
  const addReward = (r: any) => setState(prev => ({ ...prev, rewards: [...prev.rewards, { ...r, id: generateId() }] }));
  const updateReward = (r: any) => setState(prev => ({ ...prev, rewards: prev.rewards.map(rx => rx.id === r.id ? r : rx) }));
  const deleteReward = (id: string) => setState(prev => ({ ...prev, rewards: prev.rewards.filter(r => r.id !== id) }));
  const redeemRewardForCustomer = (cid: string, rid: string) => {
      setState(prev => {
          const c = prev.customers.find(cx => cx.id === cid);
          const r = prev.rewards.find(rx => rx.id === rid);
          if(!c || !r || c.points < r.costPoints) return prev;
          return {
              ...prev,
              customers: prev.customers.map(cx => cx.id === cid ? { ...cx, points: cx.points - r.costPoints } : cx),
              transactions: [{ id: generateId(), timestamp: Date.now(), customerId: cid, type: 'REDEMPTION', totalAmount: 0, method: 'POINTS', details: `Resgate: ${r.name}`, pointsSpent: r.costPoints }, ...prev.transactions]
          }
      })
  }
  const addStation = (s: any) => setState(prev => ({ ...prev, stations: [...prev.stations, { ...s, id: generateId(), status: s.status || 'AVAILABLE' }] }));
  const updateStation = (s: any) => setState(prev => ({ ...prev, stations: prev.stations.map(sx => sx.id === s.id ? s : sx) }));
  const removeStation = (id: string) => setState(prev => ({ ...prev, stations: prev.stations.filter(s => s.id !== id) }));
  const startSession = (sid: string, name: string, type: SessionType, prepaid?: number, cid?: string, bid?: string) => {
      const newSession: Session = { id: generateId(), stationId: sid, customerName: name, customerId: cid, startTime: Date.now(), type, prepaidMinutes: prepaid, hourlyRate: state.settings.defaultHourlyRate, products: [], isActive: true, pointsRedeemed: 0, discountAmount: 0 };
      setState(prev => ({ ...prev, sessions: { ...prev.sessions, [newSession.id]: newSession }, stations: prev.stations.map(s => s.id === sid ? { ...s, currentSessionId: newSession.id } : s) }));
  };
  const stopSession = (sid: string, method: any) => {
      const s = state.stations.find(st => st.id === sid);
      if(!s || !s.currentSessionId) return;
      const session = state.sessions[s.currentSessionId];
      setState(prev => {
          const updatedSessions = { ...prev.sessions };
          updatedSessions[session.id] = { ...session, isActive: false, endTime: Date.now() };
          return { ...prev, sessions: updatedSessions, stations: prev.stations.map(st => st.id === sid ? { ...st, currentSessionId: undefined } : st), transactions: [...prev.transactions, { id: generateId(), timestamp: Date.now(), totalAmount: 0, type: 'SESSION', method, details: 'Session Ended' }] }
      });
  }
  const addProductToSession = () => {}; 
  const removeProductFromSession = () => {};
  const addTimeToSession = () => {};
  const applyDiscount = () => {};
  const updateProductStock = () => {};
  const addNewProduct = () => {};
  const updateProduct = () => {};
  const deleteProduct = () => {};

  return {
    state,
    tenants, 
    currentTime,
    login,
    logout,
    checkPermission,
    registerOrganization, 
    updateOrganization,
    approveTenant,
    updateGlobalSettings,
    deleteTenant, 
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
    applyDiscount,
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
  };
};
