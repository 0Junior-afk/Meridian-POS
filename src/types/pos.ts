export type Vertical = 'retail' | 'hospitality' | 'golf';

export type WorkspaceView =
  | 'retail'
  | 'hospitality'
  | 'golf'
  | 'ledger'
  | 'hardware';

export type VenueId = 'ridge-club' | 'harbor-links';

export interface Venue {
  id: VenueId;
  name: string;
  city: string;
  taxRate: number;
  courses: string[];
}

export interface MemberAccount {
  id: string;
  name: string;
  memberNumber: string;
  tier: 'Founders' | 'Club' | 'Resort Guest';
  houseChargeEnabled: boolean;
  houseBalance: number;
  creditLimit: number;
  discountPercent: number;
  email: string;
  phone: string;
}

export interface RetailItem {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  brand: string;
  category: 'Apparel' | 'Equipment' | 'Footwear' | 'Accessories' | 'Sundries';
  price: number;
  stock: number;
  variants?: string[];
  taxable: boolean;
}

export interface HospitalityMenuItem {
  id: string;
  name: string;
  category: 'Starters' | 'Mains' | 'Cocktails' | 'Draft & Wine' | 'Grab & Go';
  price: number;
  prepStation: 'Kitchen' | 'Bar' | 'Expedite';
  modifiers?: string[];
  taxable: boolean;
}

export interface CartItem {
  id: string;
  sourceVertical: Vertical;
  sourceRefId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  note?: string;
  taxable: boolean;
  kitchenStatus?: 'unsent' | 'fired' | 'ready';
}

export interface HospitalityTable {
  id: string;
  label: string;
  zone: 'Main Dining' | 'Terrace Patio' | 'Clubhouse Bar';
  seats: number;
  status: 'available' | 'occupied' | 'check-dropped';
  serverName: string;
  openedAt?: string;
  guestCount: number;
  memberId?: string;
  items: CartItem[];
}

export interface TeePlayer {
  id: string;
  name: string;
  playerType: 'Member' | 'Resort Guest' | 'Twilight';
  memberId?: string;
  greenFee: number;
  cartFee: number;
  caddieFee: number;
  paid: boolean;
}

export interface TeeTimeSlot {
  id: string;
  time: string;
  course: string;
  holes: 9 | 18;
  status: 'open' | 'booked' | 'checked-in' | 'on-course';
  cartAssigned?: string;
  players: TeePlayer[];
}

export type PaymentMethod =
  | 'card-tap'
  | 'card-chip'
  | 'cash'
  | 'house-account'
  | 'split';

export interface Transaction {
  id: string;
  receiptNumber: string;
  timestamp: string;
  locationId: VenueId;
  verticals: Vertical[];
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  tipAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  paymentSummary: string;
  cardBrand?: 'Visa' | 'Mastercard' | 'Amex';
  cardLast4?: string;
  authCode: string;
  memberId?: string;
  memberName?: string;
  status: 'settled' | 'refunded' | 'partially-refunded';
  refundedAmount?: number;
  terminalId: string;
}

export interface HardwareTerminal {
  id: string;
  name: string;
  model: 'Meridian Counter Pro' | 'Meridian Tap Mobile' | 'Thermal Kitchen KDS';
  assignedZone: 'Pro Shop' | 'Clubhouse Dining' | 'Starter Shack' | 'Terrace Bar';
  status: 'online' | 'standby';
  batteryPercent: number;
  firmware: string;
  lastPingAt: string;
  dailyVolume: number;
  paperLevel?: number;
}
