import { Station, StationType, Product, Customer, LoyaltyTier, Reward, SystemUser, UserRole, Role, AppModule, PermissionLevel, SaaSPlan } from './types';

export const SAAS_PLANS: Record<SaaSPlan, { name: string; maxStations: number; maxUsers: number; features: string[] }> = {
    STARTER: {
        name: 'Starter',
        maxStations: 10,
        maxUsers: 2,
        features: ['Controle de Sessão', 'Estoque Básico']
    },
    PRO: {
        name: 'Pro',
        maxStations: 30,
        maxUsers: 10,
        features: ['Tudo do Starter', 'Relatórios Avançados', 'Múltiplos Perfis']
    },
    ULTIMATE: {
        name: 'Ultimate',
        maxStations: 999,
        maxUsers: 999,
        features: ['Ilimitado', 'Suporte Prioritário', 'API Access']
    }
};

export const DEFAULT_ROLES: Role[] = [
  {
    id: 'role-admin',
    name: 'Administrador (Padrão)',
    isSystem: true,
    permissions: {
      [AppModule.DASHBOARD]: PermissionLevel.EDIT,
      [AppModule.BOOKINGS]: PermissionLevel.EDIT,
      [AppModule.CUSTOMERS]: PermissionLevel.EDIT,
      [AppModule.LOYALTY]: PermissionLevel.EDIT,
      [AppModule.INVENTORY]: PermissionLevel.EDIT,
      [AppModule.STOCK_ADJUSTMENT]: PermissionLevel.READ, // Default NO EDIT even for admin initially (safety)
      [AppModule.TRANSACTIONS]: PermissionLevel.EDIT,
      [AppModule.DEVICES]: PermissionLevel.EDIT,
      [AppModule.TEAM]: PermissionLevel.EDIT,
      [AppModule.ROLES]: PermissionLevel.EDIT,
      [AppModule.SUPPLIERS]: PermissionLevel.EDIT,
      [AppModule.PURCHASES]: PermissionLevel.EDIT,
      [AppModule.REPORTS]: PermissionLevel.EDIT,
    }
  },
  {
    id: 'role-staff',
    name: 'Staff (Padrão)',
    isSystem: true,
    permissions: {
      [AppModule.DASHBOARD]: PermissionLevel.EDIT, 
      [AppModule.BOOKINGS]: PermissionLevel.EDIT,
      [AppModule.CUSTOMERS]: PermissionLevel.READ, 
      [AppModule.LOYALTY]: PermissionLevel.READ,
      [AppModule.INVENTORY]: PermissionLevel.READ, 
      [AppModule.STOCK_ADJUSTMENT]: PermissionLevel.HIDDEN, // Strictly No
      [AppModule.TRANSACTIONS]: PermissionLevel.HIDDEN, 
      [AppModule.DEVICES]: PermissionLevel.HIDDEN,
      [AppModule.TEAM]: PermissionLevel.HIDDEN,
      [AppModule.ROLES]: PermissionLevel.HIDDEN,
      [AppModule.SUPPLIERS]: PermissionLevel.HIDDEN,
      [AppModule.PURCHASES]: PermissionLevel.HIDDEN,
      [AppModule.REPORTS]: PermissionLevel.HIDDEN,
    }
  }
];

export const INITIAL_STATIONS: Station[] = [
  { id: 'pc-01', name: 'PC Gamer 01', type: StationType.PC, hourlyCost: 1.50, status: 'AVAILABLE' },
  { id: 'pc-02', name: 'PC Gamer 02', type: StationType.PC, hourlyCost: 1.50, status: 'AVAILABLE' },
  { id: 'pc-03', name: 'PC Gamer 03', type: StationType.PC, hourlyCost: 1.50, status: 'AVAILABLE' },
  { id: 'pc-04', name: 'PC Gamer 04', type: StationType.PC, hourlyCost: 1.50, status: 'AVAILABLE' },
  { id: 'pc-05', name: 'PC Streamer', type: StationType.PC, hourlyCost: 2.00, status: 'AVAILABLE' },
  { id: 'ps5-01', name: 'PlayStation 5 - A', type: StationType.CONSOLE, hourlyCost: 0.80, status: 'AVAILABLE' },
  { id: 'ps5-02', name: 'PlayStation 5 - B', type: StationType.CONSOLE, hourlyCost: 0.80, status: 'AVAILABLE' },
  { id: 'vr-01', name: 'Oculus Quest Area', type: StationType.VR, hourlyCost: 1.00, status: 'AVAILABLE' },
];

export const INITIAL_PRODUCTS: Product[] = [
  { id: 'p-1', code: '1001', name: 'Coca-Cola Lata', price: 6.00, cost: 3.50, stock: 48, category: 'Bebidas', group: 'Refrigerantes', subgroup: 'Lata' },
  { id: 'p-2', code: '1002', name: 'Monster Energy', price: 12.00, cost: 7.00, stock: 24, category: 'Bebidas', group: 'Energéticos', subgroup: '473ml' },
  { id: 'p-3', code: '1003', name: 'Água Mineral', price: 4.00, cost: 1.50, stock: 30, category: 'Bebidas', group: 'Águas', subgroup: 'Sem Gás' },
  { id: 'p-4', code: '2001', name: 'Doritos 80g', price: 8.50, cost: 5.00, stock: 15, category: 'Snacks', group: 'Salgadinhos', subgroup: 'Milho' },
  { id: 'p-5', code: '2002', name: 'Chocolate Snickers', price: 5.00, cost: 2.50, stock: 40, category: 'Snacks', group: 'Doces', subgroup: 'Barras' },
  { id: 'p-6', code: '3001', name: 'Misto Quente', price: 10.00, cost: 3.00, stock: 100, category: 'Comida', group: 'Lanches', subgroup: 'Chapa' },
];

export const INITIAL_REWARDS: Reward[] = [
  { id: 'r-1', name: '1 Hora PC Gamer', costPoints: 1000, description: 'Resgate 1 hora de acesso em qualquer PC.' },
  { id: 'r-2', name: 'Refrigerante Grátis', costPoints: 500, description: 'Uma lata de refrigerante de sua escolha.' },
  { id: 'r-3', name: 'Passaporte Corujão', costPoints: 5000, description: 'Acesso livre das 22h às 06h.' },
  { id: 'r-4', name: 'Desconto de R$ 20', costPoints: 2000, description: 'Abatimento imediato na conta.' },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { 
    id: 'c-1', 
    name: 'Roberto Gamer', 
    email: 'roberto@email.com', 
    phone: '11999998888', 
    points: 1200, 
    lifetimePoints: 2500,
    tier: LoyaltyTier.SILVER,
    joinedAt: Date.now() - 100000000,
    balance: 50.00
  },
  { 
    id: 'c-2', 
    name: 'Julia Streamer', 
    email: 'julia@email.com', 
    phone: '11977776666', 
    points: 5500, 
    lifetimePoints: 6000,
    tier: LoyaltyTier.GOLD,
    joinedAt: Date.now() - 200000000,
    balance: 120.50
  }
];

export const INITIAL_SYSTEM_USERS: SystemUser[] = [
  {
    id: 'u-admin',
    name: 'Administrador',
    username: 'admin',
    password: 'admin', 
    roleId: 'role-admin'
  }
];

export const CURRENCY_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

export const DEFAULT_HOURLY_RATE = 15.00;

// 1 Point earned per 1.00 BRL spent
export const POINTS_PER_CURRENCY = 1; 
// 10 Points = 1.00 BRL discount
export const REDEMPTION_RATE = 10; 

export const TIER_THRESHOLDS = {
  SILVER: 1000,
  GOLD: 5000
};

export const TIER_MULTIPLIERS = {
  [LoyaltyTier.BRONZE]: 1,
  [LoyaltyTier.SILVER]: 1.2,
  [LoyaltyTier.GOLD]: 1.5
};