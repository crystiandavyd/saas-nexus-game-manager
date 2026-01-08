
export enum StationType {
  PC = 'PC',
  CONSOLE = 'CONSOLE',
  VR = 'VR'
}

export enum SessionType {
  OPEN = 'OPEN', // Tempo livre (pós-pago)
  PREPAID = 'PREPAID' // Tempo fixo (pré-pago)
}

export enum LoyaltyTier {
  BRONZE = 'BRONZE',
  SILVER = 'SILVER',
  GOLD = 'GOLD'
}

// Deprecated enum, kept for migration logic
export enum UserRole {
  ADMIN = 'ADMIN',
  STAFF = 'STAFF'
}

export enum PermissionLevel {
  HIDDEN = 0,
  READ = 1,
  EDIT = 2
}

export enum AppModule {
  DASHBOARD = 'DASHBOARD',
  BOOKINGS = 'BOOKINGS',
  CUSTOMERS = 'CUSTOMERS',
  LOYALTY = 'LOYALTY',
  INVENTORY = 'INVENTORY',
  STOCK_ADJUSTMENT = 'STOCK_ADJUSTMENT', // New: Specific permission to change stock qty
  TRANSACTIONS = 'TRANSACTIONS',
  DEVICES = 'DEVICES',
  TEAM = 'TEAM',
  ROLES = 'ROLES',
  SUPPLIERS = 'SUPPLIERS',
  PURCHASES = 'PURCHASES',
  REPORTS = 'REPORTS' // New: Async reports
}

export interface Role {
  id: string;
  name: string;
  isSystem?: boolean; 
  permissions: Record<AppModule, PermissionLevel>;
}

export interface SystemUser {
  id: string;
  name: string;
  username: string;
  password: string; 
  roleId: string; 
  role?: UserRole; 
  isSuperAdmin?: boolean; // New: General Administrator
}

export interface Product {
  id: string;
  code?: string; // New
  name: string;
  price: number;
  cost: number; 
  stock: number;
  category: string;
  group?: string; // New
  subgroup?: string; // New
  image?: string;
  loyaltyPoints?: number; 
}

export interface CartItem extends Product {
  quantity: number;
}

export interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  points: number;
  lifetimePoints: number;
  tier: LoyaltyTier;
  joinedAt: number;
  balance: number; 
}

export interface Booking {
  id: string;
  stationId: string;
  customerId?: string;
  customerName: string;
  startTime: number;
  durationMinutes: number;
  status: 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
}

export interface Reward {
  id: string;
  name: string;
  costPoints: number;
  description: string;
  icon?: string;
}

export interface Session {
  id: string;
  stationId: string;
  customerName: string;
  customerId?: string; 
  startTime: number; 
  endTime?: number; 
  type: SessionType;
  prepaidMinutes?: number; 
  hourlyRate: number;
  products: CartItem[];
  isActive: boolean;
  pointsRedeemed?: number;
  discountAmount?: number;
}

export type StationStatus = 'AVAILABLE' | 'MAINTENANCE';

export interface Station {
  id: string;
  name: string;
  type: StationType;
  currentSessionId?: string; 
  hourlyCost: number; 
  status: StationStatus; 
}

export interface Transaction {
  id: string;
  timestamp: number;
  sessionId?: string;
  customerId?: string; 
  type: 'SESSION' | 'PRODUCT_SALE' | 'MIXED' | 'REDEMPTION' | 'DEPOSIT';
  totalAmount: number;
  method: 'CASH' | 'CARD' | 'PIX' | 'POINTS' | 'ACCOUNT';
  details: string;
  pointsEarned?: number;
  pointsSpent?: number;
}

export interface Supplier {
  id: string;
  name: string;
  cnpj: string;
  address: string;
  phone?: string;
  email?: string;
}

export enum StockMovementType {
  IN = 'IN', // Compra
  OUT = 'OUT', // Venda
  ADJUSTMENT = 'ADJUSTMENT' // Correção manual
}

export interface StockMovement {
  id: string;
  productId: string;
  timestamp: number;
  type: StockMovementType;
  quantity: number;
  balanceAfter: number;
  referenceId?: string; // ID da Compra ou Venda (Sessão)
  description: string;
}

export interface PurchaseOrderItem {
  productId: string;
  quantity: number;
  totalCost: number; // Custo total deste item na nota
  unitCost: number; // Calculado (totalCost / quantity)
}

export interface PurchaseOrder {
  id: string;
  supplierId: string;
  invoiceNumber: string;
  date: number; // Timestamp da emissão/entrada
  items: PurchaseOrderItem[];
  totalAmount: number;
}

// --- NEW: REPORTS ---
export type ReportStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';
export type ReportType = 'INVENTORY' | 'FINANCIAL' | 'CUSTOMERS' | 'BOOKINGS' | 'LOYALTY' | 'SUPPLIERS' | 'PURCHASES' | 'TEAM' | 'ROLES' | 'DEVICES';

export interface ReportRequest {
    id: string;
    type: ReportType;
    status: ReportStatus;
    requestDate: number;
    completionDate?: number;
    downloadUrl?: string;
    fileName?: string;
    seen?: boolean; // New: Track if user viewed notification
}

// --- SAAS STRUCTURES ---
export type SaaSPlan = 'STARTER' | 'PRO' | 'ULTIMATE';
export type TenantStatus = 'PENDING_EMAIL' | 'PENDING_APPROVAL' | 'ACTIVE' | 'SUSPENDED';

export interface OrganizationBranding {
    logoUrl?: string;
    primaryColor?: string; // Background / Header
    accentColor?: string; // Buttons / Highlights
    loginBackgroundUrl?: string;
}

export interface Organization {
    id: string;
    name: string;
    slug: string; // New: for custom URLs (e.g. nexus.com/slug)
    branding?: OrganizationBranding; // New: Custom colors and logo
    plan: SaaSPlan;
    ownerEmail: string;
    phone: string; 
    document: string; 
    documentType: 'CPF' | 'CNPJ';
    createdAt: number;
    status: TenantStatus; 
}

export interface GlobalSettings {
    smtpHost: string;
    smtpPort: string;
    smtpUser: string;
    smtpPass: string;
    smtpSecure: boolean;
}

export interface AppState {
  globalSettings?: GlobalSettings; // Super Admin Only
  organization?: Organization; // New: Current Org Info
  systemUsers: SystemUser[];
  roles: Role[];
  currentUser: SystemUser | null; 
  stations: Station[];
  sessions: Record<string, Session>; 
  products: Product[];
  transactions: Transaction[];
  customers: Customer[];
  bookings: Booking[];
  rewards: Reward[];
  suppliers: Supplier[]; 
  purchases: PurchaseOrder[]; 
  stockMovements: StockMovement[]; 
  reports: ReportRequest[]; 
  settings: {
    defaultHourlyRate: number;
    currency: string;
    pointsPerCurrency: number;
    redemptionRate: number; 
  };
}
