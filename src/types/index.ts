export type UserRole = 'SUPER_ADMIN' | 'MANAGER' | 'STAFF' | 'CUSTOMER';

export type MembershipLevel = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Black';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  staffTitle?: string;
  loyaltyPoints: number;
  membershipLevel: MembershipLevel;
  ageVerified: boolean;
  birthYear?: number;
  email?: string;
  emailVerified?: boolean;
}

export interface BeverageItem {
  id: string;
  name: string;
  alcoholType: 'Alcoholic' | 'Non-Alcoholic';
  category: string;
  subcategory: string;
  description: string;
  price: number;
  size: string;
  abv: number;
  ingredients: string;
  allergens: string;
  stockQuantity: number;
  available: boolean;
  bestseller: boolean;
  trending: boolean;
  imageUrl?: string;
}

export type FoodCategory = 'STARTERS' | 'MAIN COURSE' | 'SNACKS' | 'DESSERTS';
export type DietaryType = 'Vegetarian' | 'Non-Vegetarian' | 'Vegan';

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  dietary: DietaryType;
  description: string;
  price: number;
  allergens: string;
  stockQuantity: number;
  available: boolean;
  bestseller: boolean;
  todaysSpecial: boolean;
  imageUrl?: string;
}

export type OrderStatus = 'Placed' | 'Confirmed' | 'Preparing' | 'Ready' | 'Served' | 'Completed' | 'Cancelled';
export type PaymentMethod = 'Cash' | 'UPI' | 'Card' | 'Online Gateway' | 'Pending';

export interface OrderLineItem {
  itemId: string;
  name: string;
  kind: 'Beverage' | 'Food';
  alcoholType?: 'Alcoholic' | 'Non-Alcoholic';
  quantity: number;
  unitPrice: number;
}

export interface OrderRecord {
  id: string;
  orderNumber: string;
  customerId: string;
  customerName: string;
  tableNumber: string;
  channel: 'POS' | 'CustomerApp' | 'TableService';
  status: OrderStatus;
  subtotal: number;
  discount: number;
  taxAmount: number;
  total: number;
  paymentMethod: PaymentMethod;
  containsAlcohol: boolean;
  ageVerifiedAtOrder: boolean;
  itemCount: number;
  itemsSummary: string;
  items?: OrderLineItem[];
  createdAtIso: string;
}

export type TableCategory =
  | 'Regular'
  | 'Premium'
  | 'VIP'
  | 'Couple Seating'
  | 'Group Seating'
  | 'Private Party'
  | 'Outdoor Seating'
  | 'Rooftop Seating';

export type TableStatus = 'Available' | 'Reserved' | 'Occupied' | 'Cleaning';

export interface TableRecord {
  id: string;
  tableNumber: string;
  category: TableCategory;
  capacity: number;
  status: TableStatus;
  minimumSpend: number;
}

export type ReservationStatus = 'Confirmed' | 'Seated' | 'Completed' | 'Cancelled';

export interface ReservationRecord {
  id: string;
  customerId: string;
  customerName: string;
  tableId: string;
  tableNumber: string;
  tableCategory: string;
  date: string;
  timeSlot: string;
  slotLockKey: string;
  guests: number;
  specialRequests: string;
  status: ReservationStatus;
  createdAtIso: string;
}

export interface EventRecord {
  id: string;
  name: string;
  category: string;
  description: string;
  date: string;
  timing: string;
  entryPrice: number;
  capacity: number;
  bookedCount: number;
  status: 'Upcoming' | 'Selling Fast' | 'Sold Out' | 'Completed' | 'Cancelled';
  imageUrl?: string;
}

export type InventoryCategory =
  | 'Alcoholic Beverages'
  | 'Non-Alcoholic Beverages'
  | 'Food Ingredients'
  | 'Cocktail Ingredients'
  | 'Mocktail Ingredients'
  | 'Bottles'
  | 'Bar Equipment'
  | 'Packaging Materials';

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  unit: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  expiryDate?: string;
  wastageCount: number;
  supplierName: string;
}

export interface SupplierRecord {
  id: string;
  name: string;
  category: string;
  contactName: string;
  phone: string;
  email: string;
  outstandingBalance: number;
  status: 'Active' | 'On Hold';
}

export interface PurchaseOrderRecord {
  id: string;
  poNumber: string;
  supplierName: string;
  itemsSummary: string;
  totalAmount: number;
  status: 'Ordered' | 'Received' | 'Paid' | 'Cancelled';
  createdAtIso: string;
}

export type HospitalityRole =
  | 'General Manager'
  | 'Bar Manager'
  | 'Bartender'
  | 'Head Chef'
  | 'Assistant Chef'
  | 'Waiter'
  | 'Cashier'
  | 'Receptionist'
  | 'Security Staff'
  | 'Housekeeping'
  | 'Marketing Executive';

export interface EmployeeRecord {
  id: string;
  name: string;
  role: HospitalityRole;
  systemRole: 'SUPER_ADMIN' | 'MANAGER' | 'STAFF';
  shift: 'Morning' | 'Evening' | 'Night' | 'Split';
  attendanceStatus: 'On Duty' | 'Off Duty' | 'On Leave';
  monthlySalary: number;
  performanceScore: number;
  phone: string;
  active: boolean;
}

export interface CustomerRecord {
  id: string;
  uid: string;
  name: string;
  segment: 'New' | 'Regular' | 'Premium' | 'Inactive';
  membershipLevel: MembershipLevel;
  loyaltyPoints: number;
  totalVisits: number;
  totalSpend: number;
  preferences: string;
}

export type ExpenseCategory =
  | 'Salaries'
  | 'Rent'
  | 'Electricity'
  | 'Marketing'
  | 'Supplier Payment'
  | 'COGS'
  | 'Maintenance';

export interface ExpenseRecord {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  date: string;
  notes: string;
}

export interface PaymentRecord {
  id: string;
  orderId: string;
  customerId: string;
  amount: number;
  method: 'Cash' | 'UPI' | 'Card' | 'Online Gateway';
  type: 'Sale' | 'Refund';
  reconciled: boolean;
  reference: string;
  createdAtIso: string;
}

export interface FeedbackRecord {
  id: string;
  customerId: string;
  customerName: string;
  rating: number;
  comment: string;
  category: 'Beverages' | 'Food' | 'Ambiance' | 'Service' | 'Events';
  createdAtIso: string;
}

export interface PromotionRecord {
  id: string;
  title: string;
  code: string;
  discountPercent: number;
  schedule: string;
  description: string;
  active: boolean;
  redemptions: number;
}

export interface NotificationRecord {
  id: string;
  recipientId: string;
  title: string;
  message: string;
  category: 'Order' | 'Reservation' | 'LowStock' | 'Promotion' | 'System';
  read: boolean;
  createdAtIso: string;
}

export interface AuditLogRecord {
  id: string;
  actorId: string;
  actorRole: string;
  action: string;
  targetCollection: string;
  details: string;
  createdAtIso: string;
}

export interface AnalyticsReportRecord {
  id: string;
  createdBy: string;
  datasetName: string;
  rowCount: number;
  columnCount: number;
  primaryObjective: string;
  topAlgorithm: string;
  executiveSummary: string;
  createdAtIso: string;
}

export interface VenueSettings {
  minimumDrinkingAge: number;
  alcoholServiceStart: string; // HH:mm
  alcoholServiceEnd: string;   // HH:mm
  enforceAlcoholHours: boolean;
  exciseLicenseNumber: string;
  jurisdiction: string;
  gstFoodPercent: number;
  gstAlcoholPercent: number;
}

export interface CartItem {
  id: string;
  name: string;
  kind: 'Beverage' | 'Food';
  alcoholType?: 'Alcoholic' | 'Non-Alcoholic';
  price: number;
  quantity: number;
  sizeOrDietary?: string;
}

export type AdminModuleKey =
  | 'overview'
  | 'pos'
  | 'menu'
  | 'beverages'
  | 'food'
  | 'reservations'
  | 'tables'
  | 'events'
  | 'inventory'
  | 'suppliers'
  | 'employees'
  | 'customers'
  | 'finance'
  | 'marketing'
  | 'ai-bi'
  | 'reports'
  | 'settings';
