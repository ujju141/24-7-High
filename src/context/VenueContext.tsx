import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  collection,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  writeBatch,
  increment,
} from 'firebase/firestore';
import { db, OperationType, handleFirestoreError } from '../lib/firebase';
import { useAuth } from './AuthContext';
import {
  BeverageItem,
  FoodItem,
  OrderRecord,
  OrderStatus,
  PaymentMethod,
  TableRecord,
  ReservationRecord,
  EventRecord,
  InventoryItem,
  SupplierRecord,
  PurchaseOrderRecord,
  EmployeeRecord,
  CustomerRecord,
  ExpenseRecord,
  PaymentRecord,
  FeedbackRecord,
  PromotionRecord,
  NotificationRecord,
  AuditLogRecord,
  AnalyticsReportRecord,
  VenueSettings,
  CartItem,
  UserRole,
} from '../types';
import {
  DEMO_BEVERAGES,
  DEMO_FOOD_ITEMS,
  DEMO_TABLES,
  DEMO_EVENTS,
  DEMO_PROMOTIONS,
  DEMO_INVENTORY,
  DEMO_SUPPLIERS,
  DEMO_EMPLOYEES,
  DEMO_EXPENSES,
  INITIAL_VENUE_SETTINGS,
} from '../data/catalogData';

interface VenueContextValue {
  beverages: BeverageItem[];
  foodItems: FoodItem[];
  tables: TableRecord[];
  reservations: ReservationRecord[];
  orders: OrderRecord[];
  events: EventRecord[];
  inventory: InventoryItem[];
  suppliers: SupplierRecord[];
  purchases: PurchaseOrderRecord[];
  employees: EmployeeRecord[];
  customers: CustomerRecord[];
  usersList: Array<{ uid: string; displayName: string; role: UserRole; loyaltyPoints: number; membershipLevel: string }>;
  expenses: ExpenseRecord[];
  payments: PaymentRecord[];
  feedback: FeedbackRecord[];
  promotions: PromotionRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  analyticsReports: AnalyticsReportRecord[];
  settings: VenueSettings;
  cart: CartItem[];
  isDemoFallback: boolean;
  loadingVenue: boolean;
  guestAgeVerified: boolean;
  setGuestAgeVerified: (v: boolean) => void;
  isAlcoholServiceActiveNow: () => { allowed: boolean; reason: string };
  addToCart: (item: CartItem) => void;
  updateCartQty: (id: string, delta: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  refreshVenueData: () => Promise<void>;
  syncDemoDataToFirestore: () => Promise<void>;
  saveBeverage: (bev: Omit<BeverageItem, 'id'>, existingId?: string) => Promise<void>;
  deleteBeverage: (id: string) => Promise<void>;
  saveFoodItem: (food: Omit<FoodItem, 'id'>, existingId?: string) => Promise<void>;
  deleteFoodItem: (id: string) => Promise<void>;
  placeOrder: (params: {
    customerName: string;
    tableNumber: string;
    channel: 'POS' | 'CustomerApp' | 'TableService';
    paymentMethod: PaymentMethod;
    discountPercent?: number;
    items: CartItem[];
  }) => Promise<OrderRecord>;
  updateOrderStatus: (order: OrderRecord, nextStatus: OrderStatus) => Promise<void>;
  cancelOrderWithRefund: (order: OrderRecord, reason: string) => Promise<void>;
  createReservation: (params: {
    table: TableRecord;
    date: string;
    timeSlot: string;
    guests: number;
    specialRequests: string;
    customerName?: string;
  }) => Promise<void>;
  updateReservationStatus: (resId: string, status: ReservationRecord['status']) => Promise<void>;
  updateTableStatus: (tableId: string, status: TableRecord['status']) => Promise<void>;
  saveEvent: (evt: Omit<EventRecord, 'id'>, existingId?: string) => Promise<void>;
  bookEventTicket: (event: EventRecord) => Promise<void>;
  adjustInventory: (item: InventoryItem, delta: number, wastageDelta?: number) => Promise<void>;
  addInventoryItem: (item: Omit<InventoryItem, 'id'>) => Promise<void>;
  addSupplier: (sup: Omit<SupplierRecord, 'id'>) => Promise<void>;
  createPurchaseOrder: (po: Omit<PurchaseOrderRecord, 'id' | 'createdAtIso'>) => Promise<void>;
  saveEmployee: (emp: Omit<EmployeeRecord, 'id'>, existingId?: string) => Promise<void>;
  updateUserRole: (uid: string, role: UserRole) => Promise<void>;
  addExpense: (exp: Omit<ExpenseRecord, 'id'>) => Promise<void>;
  togglePaymentReconciled: (payment: PaymentRecord) => Promise<void>;
  submitFeedback: (rating: number, comment: string, category: FeedbackRecord['category']) => Promise<void>;
  savePromotion: (promo: Omit<PromotionRecord, 'id'>) => Promise<void>;
  saveVenueSettings: (next: VenueSettings) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  saveAnalyticsReport: (report: Omit<AnalyticsReportRecord, 'id' | 'createdAtIso' | 'createdBy'>) => Promise<void>;
  logUploadedDatasetMeta: (meta: {
    fileName: string;
    fileFormat: string;
    fileSizeBytes: number;
    rowCount: number;
    columnCount: number;
    qualityScore: number;
  }) => Promise<void>;
}

const VenueContext = createContext<VenueContextValue | null>(null);

function makeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export const VenueProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { firebaseUser, profile, authReady } = useAuth();

  const [beverages, setBeverages] = useState<BeverageItem[]>(DEMO_BEVERAGES);
  const [foodItems, setFoodItems] = useState<FoodItem[]>(DEMO_FOOD_ITEMS);
  const [tables, setTables] = useState<TableRecord[]>(DEMO_TABLES);
  const [events, setEvents] = useState<EventRecord[]>(DEMO_EVENTS);
  const [promotions, setPromotions] = useState<PromotionRecord[]>(DEMO_PROMOTIONS);
  const [reservations, setReservations] = useState<ReservationRecord[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>(DEMO_INVENTORY);
  const [suppliers, setSuppliers] = useState<SupplierRecord[]>(DEMO_SUPPLIERS);
  const [purchases, setPurchases] = useState<PurchaseOrderRecord[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>(DEMO_EMPLOYEES);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [usersList, setUsersList] = useState<Array<{ uid: string; displayName: string; role: UserRole; loyaltyPoints: number; membershipLevel: string }>>([]);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(DEMO_EXPENSES);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [feedback, setFeedback] = useState<FeedbackRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [analyticsReports, setAnalyticsReports] = useState<AnalyticsReportRecord[]>([]);
  const [settings, setSettings] = useState<VenueSettings>(INITIAL_VENUE_SETTINGS);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isDemoFallback, setIsDemoFallback] = useState(true);
  const [loadingVenue, setLoadingVenue] = useState(false);
  const [guestAgeVerified, setGuestAgeVerified] = useState(false);

  const isStaff = profile?.role === 'STAFF' || profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';
  const isManager = profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';
  const isSuperAdmin = profile?.role === 'SUPER_ADMIN';

  const writeAuditLog = async (action: string, targetCollection: string, details: string) => {
    if (!firebaseUser || !firebaseUser.emailVerified || !isStaff) return;
    const logId = makeId('audit');
    try {
      await setDoc(doc(db, 'audit_logs', logId), {
        actorId: firebaseUser.uid,
        actorRole: profile?.role || 'STAFF',
        action: action.slice(0, 120),
        targetCollection: targetCollection.slice(0, 60),
        details: details.slice(0, 500),
        createdAt: serverTimestamp(),
      });
    } catch {
      // Non-blocking audit logging
    }
  };

  const refreshVenueData = useCallback(async () => {
    setLoadingVenue(true);
    try {
      const [bevSnap, foodSnap, tblSnap, evtSnap, promoSnap, fbSnap, setSnap] = await Promise.all([
        getDocs(query(collection(db, 'beverages'), limit(120))),
        getDocs(query(collection(db, 'food_items'), limit(120))),
        getDocs(query(collection(db, 'tables'), limit(60))),
        getDocs(query(collection(db, 'events'), limit(40))),
        getDocs(query(collection(db, 'promotions'), limit(40))),
        getDocs(query(collection(db, 'feedback'), orderBy('createdAt', 'desc'), limit(40))),
        getDocs(query(collection(db, 'settings'), limit(10))),
      ]);

      const hasLiveCatalog = !bevSnap.empty || !foodSnap.empty;
      setIsDemoFallback(!hasLiveCatalog);

      if (!bevSnap.empty) {
        setBeverages(bevSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BeverageItem, 'id'>) })));
      }
      if (!foodSnap.empty) {
        setFoodItems(foodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FoodItem, 'id'>) })));
      }
      if (!tblSnap.empty) {
        setTables(tblSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TableRecord, 'id'>) })));
      }
      if (!evtSnap.empty) {
        setEvents(evtSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EventRecord, 'id'>) })));
      }
      if (!promoSnap.empty) {
        setPromotions(promoSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PromotionRecord, 'id'>) })));
      }
      if (!fbSnap.empty) {
        setFeedback(
          fbSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              customerId: data.customerId,
              customerName: data.customerName,
              rating: data.rating,
              comment: data.comment,
              category: data.category || 'Ambiance',
              createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );
      }

      const venueDoc = setSnap.docs.find((d) => d.id === 'venue');
      if (venueDoc) {
        const s = venueDoc.data();
        setSettings({
          minimumDrinkingAge: s.minimumDrinkingAge ?? 21,
          alcoholServiceStart: s.alcoholServiceStart ?? '11:00',
          alcoholServiceEnd: s.alcoholServiceEnd ?? '01:30',
          enforceAlcoholHours: s.enforceAlcoholHours ?? true,
          exciseLicenseNumber: s.exciseLicenseNumber ?? INITIAL_VENUE_SETTINGS.exciseLicenseNumber,
          jurisdiction: s.jurisdiction ?? INITIAL_VENUE_SETTINGS.jurisdiction,
          gstFoodPercent: s.gstFoodPercent ?? 5,
          gstAlcoholPercent: s.gstAlcoholPercent ?? 18,
        });
      }

      if (authReady && firebaseUser) {
        const uid = firebaseUser.uid;
        const ordersQ = isStaff
          ? query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(60))
          : query(collection(db, 'orders'), where('customerId', '==', uid), orderBy('createdAt', 'desc'), limit(40));

        const resQ = isStaff
          ? query(collection(db, 'reservations'), orderBy('createdAt', 'desc'), limit(60))
          : query(collection(db, 'reservations'), where('customerId', '==', uid), orderBy('createdAt', 'desc'), limit(40));

        const notifQ = isStaff
          ? query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(30))
          : query(collection(db, 'notifications'), where('recipientId', '==', uid), orderBy('createdAt', 'desc'), limit(30));

        const reportsQ = isManager
          ? query(collection(db, 'analytics_reports'), orderBy('createdAt', 'desc'), limit(30))
          : query(collection(db, 'analytics_reports'), where('createdBy', '==', uid), orderBy('createdAt', 'desc'), limit(20));

        const [ordSnap, resSnap, notifSnap, repSnap] = await Promise.all([
          getDocs(ordersQ),
          getDocs(resQ),
          getDocs(notifQ),
          getDocs(reportsQ),
        ]);

        setOrders(
          ordSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<OrderRecord, 'id' | 'createdAtIso'>),
              createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );

        setReservations(
          resSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<ReservationRecord, 'id' | 'createdAtIso'>),
              createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );

        setNotifications(
          notifSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<NotificationRecord, 'id' | 'createdAtIso'>),
              createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );

        setAnalyticsReports(
          repSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: d.id,
              ...(data as Omit<AnalyticsReportRecord, 'id' | 'createdAtIso'>),
              createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
            };
          })
        );

        if (isStaff) {
          const invSnap = await getDocs(query(collection(db, 'inventory'), limit(100)));
          if (!invSnap.empty) {
            setInventory(invSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<InventoryItem, 'id'>) })));
          }
        }

        if (isManager) {
          const [supSnap, poSnap, empSnap, custSnap, usrSnap, expSnap, paySnap] = await Promise.all([
            getDocs(query(collection(db, 'suppliers'), limit(50))),
            getDocs(query(collection(db, 'purchases'), orderBy('createdAt', 'desc'), limit(40))),
            getDocs(query(collection(db, 'employees'), limit(60))),
            getDocs(query(collection(db, 'customers'), limit(80))),
            getDocs(query(collection(db, 'users'), limit(80))),
            getDocs(query(collection(db, 'expenses'), orderBy('createdAt', 'desc'), limit(60))),
            getDocs(query(collection(db, 'payments'), orderBy('createdAt', 'desc'), limit(60))),
          ]);

          if (!supSnap.empty) setSuppliers(supSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SupplierRecord, 'id'>) })));
          if (!poSnap.empty) {
            setPurchases(
              poSnap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ...(data as Omit<PurchaseOrderRecord, 'id' | 'createdAtIso'>),
                  createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
                };
              })
            );
          }
          if (!empSnap.empty) setEmployees(empSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<EmployeeRecord, 'id'>) })));
          if (!custSnap.empty) setCustomers(custSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerRecord, 'id'>) })));
          if (!usrSnap.empty) {
            setUsersList(
              usrSnap.docs.map((d) => {
                const u = d.data();
                return {
                  uid: d.id,
                  displayName: u.displayName || 'Member',
                  role: (u.role as UserRole) || 'CUSTOMER',
                  loyaltyPoints: u.loyaltyPoints || 0,
                  membershipLevel: u.membershipLevel || 'Bronze',
                };
              })
            );
          }
          if (!expSnap.empty) setExpenses(expSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ExpenseRecord, 'id'>) })));
          if (!paySnap.empty) {
            setPayments(
              paySnap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ...(data as Omit<PaymentRecord, 'id' | 'createdAtIso'>),
                  createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
                };
              })
            );
          }
        }

        if (isSuperAdmin) {
          const auditSnap = await getDocs(query(collection(db, 'audit_logs'), orderBy('createdAt', 'desc'), limit(50)));
          setAuditLogs(
            auditSnap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ...(data as Omit<AuditLogRecord, 'id' | 'createdAtIso'>),
                createdAtIso: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
              };
            })
          );
        }
      }
    } catch (err) {
      console.error('Venue refresh error:', err);
    } finally {
      setLoadingVenue(false);
    }
  }, [authReady, firebaseUser, isStaff, isManager, isSuperAdmin]);

  useEffect(() => {
    refreshVenueData();
  }, [refreshVenueData]);

  const isAlcoholServiceActiveNow = useCallback(() => {
    if (!settings.enforceAlcoholHours) {
      return { allowed: true, reason: 'Alcohol service is currently permitted under venue license.' };
    }
    const now = new Date();
    const currentMins = now.getHours() * 60 + now.getMinutes();
    const [sH, sM] = settings.alcoholServiceStart.split(':').map(Number);
    const [eH, eM] = settings.alcoholServiceEnd.split(':').map(Number);
    const startMins = sH * 60 + sM;
    const endMins = eH * 60 + eM;

    const allowed =
      startMins <= endMins
        ? currentMins >= startMins && currentMins <= endMins
        : currentMins >= startMins || currentMins <= endMins;

    if (allowed) {
      return {
        allowed: true,
        reason: `Permitted alcohol service window (${settings.alcoholServiceStart} – ${settings.alcoholServiceEnd}).`,
      };
    }
    return {
      allowed: false,
      reason: `Excise compliance: Alcohol service is restricted outside ${settings.alcoholServiceStart} – ${settings.alcoholServiceEnd}. Non-alcoholic mocktails & 24×7 dining remain available.`,
    };
  }, [settings]);

  const addToCart = (item: CartItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + item.quantity };
        return next;
      }
      return [...prev, item];
    });
  };

  const updateCartQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.id === id ? { ...c, quantity: c.quantity + delta } : c))
        .filter((c) => c.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((c) => c.id !== id));
  const clearCart = () => setCart([]);

  const syncDemoDataToFirestore = async () => {
    if (!firebaseUser || !isManager) {
      throw new Error('Only verified Managers or Super Admins can initialize Firestore venue records.');
    }
    try {
      const batch = writeBatch(db);
      if (isSuperAdmin) {
        batch.set(doc(db, 'settings', 'venue'), {
          ...settings,
          updatedAt: serverTimestamp(),
        });
      }
      DEMO_TABLES.forEach((t) => {
        batch.set(doc(db, 'tables', t.id), {
          tableNumber: t.tableNumber,
          category: t.category,
          capacity: t.capacity,
          status: t.status,
          minimumSpend: t.minimumSpend,
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_BEVERAGES.forEach((b) => {
        const { id, ...rest } = b;
        batch.set(doc(db, 'beverages', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_FOOD_ITEMS.forEach((f) => {
        const { id, ...rest } = f;
        batch.set(doc(db, 'food_items', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_EVENTS.forEach((e) => {
        const { id, ...rest } = e;
        batch.set(doc(db, 'events', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_PROMOTIONS.forEach((p) => {
        const { id, ...rest } = p;
        batch.set(doc(db, 'promotions', id), {
          ...rest,
          createdAt: serverTimestamp(),
        });
      });
      DEMO_INVENTORY.forEach((inv) => {
        const { id, ...rest } = inv;
        batch.set(doc(db, 'inventory', id), {
          ...rest,
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_SUPPLIERS.forEach((sup) => {
        const { id, ...rest } = sup;
        batch.set(doc(db, 'suppliers', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_EMPLOYEES.forEach((emp) => {
        const { id, ...rest } = emp;
        batch.set(doc(db, 'employees', id), {
          ...rest,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
      DEMO_EXPENSES.forEach((exp) => {
        const { id, ...rest } = exp;
        batch.set(doc(db, 'expenses', id), {
          ...rest,
          createdAt: serverTimestamp(),
        });
      });

      await batch.commit();
      await writeAuditLog('SYNC_DEMO_DATA', 'beverages,food_items,tables,inventory', 'Initialized sample demonstration catalog & venue operations in Firestore');
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_sync');
    }
  };

  const saveBeverage = async (bev: Omit<BeverageItem, 'id'>, existingId?: string) => {
    const id = existingId || makeId('bev');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'beverages', id), { ...bev, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'beverages', id), { ...bev, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await writeAuditLog(existingId ? 'UPDATE_BEVERAGE' : 'CREATE_BEVERAGE', 'beverages', bev.name);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `beverages/${id}`);
    }
  };

  const deleteBeverage = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'beverages', id));
      await writeAuditLog('DELETE_BEVERAGE', 'beverages', id);
      setBeverages((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `beverages/${id}`);
    }
  };

  const saveFoodItem = async (food: Omit<FoodItem, 'id'>, existingId?: string) => {
    const id = existingId || makeId('food');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'food_items', id), { ...food, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'food_items', id), { ...food, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await writeAuditLog(existingId ? 'UPDATE_FOOD' : 'CREATE_FOOD', 'food_items', food.name);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, existingId ? OperationType.UPDATE : OperationType.CREATE, `food_items/${id}`);
    }
  };

  const deleteFoodItem = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'food_items', id));
      await writeAuditLog('DELETE_FOOD', 'food_items', id);
      setFoodItems((prev) => prev.filter((f) => f.id !== id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `food_items/${id}`);
    }
  };

  const placeOrder: VenueContextValue['placeOrder'] = async ({
    customerName,
    tableNumber,
    channel,
    paymentMethod,
    discountPercent = 0,
    items,
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error('Please sign in with a verified account to place an order.');
    }
    if (items.length === 0) {
      throw new Error('Your order cart is empty.');
    }

    const containsAlcohol = items.some((i) => i.alcoholType === 'Alcoholic');
    const ageOk = Boolean(profile?.ageVerified || guestAgeVerified || isStaff);

    if (containsAlcohol) {
      if (!ageOk) {
        throw new Error(`Age verification (${settings.minimumDrinkingAge}+) is required before ordering alcoholic beverages.`);
      }
      const serviceCheck = isAlcoholServiceActiveNow();
      if (!serviceCheck.allowed) {
        throw new Error(serviceCheck.reason);
      }
    }

    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const discount = Math.round((subtotal * discountPercent) / 100);
    const alcoholSub = items
      .filter((i) => i.alcoholType === 'Alcoholic')
      .reduce((s, i) => s + i.price * i.quantity, 0);
    const nonAlcSub = subtotal - alcoholSub;
    const discountRatio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const taxAmount = Math.round(
      alcoholSub * discountRatio * (settings.gstAlcoholPercent / 100) +
        nonAlcSub * discountRatio * (settings.gstFoodPercent / 100)
    );
    const total = Math.max(0, subtotal - discount + taxAmount);

    const orderId = makeId('ord');
    const orderNumber = `247H-${String(Date.now()).slice(-6)}`;
    const itemsSummary = items.map((i) => `${i.quantity}x ${i.name}`).join(', ').slice(0, 980);
    const initialStatus: OrderStatus = channel === 'POS' ? 'Confirmed' : 'Placed';

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'orders', orderId), {
        orderNumber,
        customerId: firebaseUser.uid,
        customerName: (customerName || profile?.displayName || 'Guest').slice(0, 120),
        tableNumber: (tableNumber || 'Counter').slice(0, 40),
        channel,
        status: initialStatus,
        subtotal,
        discount,
        taxAmount,
        total,
        paymentMethod,
        containsAlcohol,
        ageVerifiedAtOrder: containsAlcohol ? ageOk : false,
        itemCount: items.reduce((s, i) => s + i.quantity, 0),
        itemsSummary,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      items.forEach((item, idx) => {
        const itemDocId = `${orderId}_item_${idx}`;
        batch.set(doc(db, 'order_items', itemDocId), {
          orderId,
          customerId: firebaseUser.uid,
          itemId: item.id,
          name: item.name.slice(0, 120),
          kind: item.kind,
          quantity: item.quantity,
          unitPrice: item.price,
          lineTotal: item.price * item.quantity,
          createdAt: serverTimestamp(),
        });
      });

      if (paymentMethod !== 'Pending') {
        const payId = makeId('pay');
        batch.set(doc(db, 'payments', payId), {
          orderId,
          customerId: firebaseUser.uid,
          amount: total,
          method: paymentMethod,
          type: 'Sale',
          reconciled: paymentMethod !== 'Cash',
          reference: `${paymentMethod.toUpperCase()}-${orderNumber}`,
          createdAt: serverTimestamp(),
        });
      }

      const earnedPts = Math.max(5, Math.floor(total / 100));
      batch.set(doc(db, 'loyalty_points', makeId('loy')), {
        customerId: firebaseUser.uid,
        points: earnedPts,
        reason: `Order ${orderNumber}`,
        type: 'Earned',
        createdAt: serverTimestamp(),
      });

      batch.set(doc(db, 'notifications', makeId('notif')), {
        recipientId: firebaseUser.uid,
        title: `Order ${orderNumber} ${initialStatus}`,
        message: `Total ₹${total.toLocaleString()} · ${itemsSummary.slice(0, 120)}`,
        category: 'Order',
        read: false,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      await writeAuditLog('CREATE_ORDER', 'orders', `${orderNumber} (${channel}) ₹${total}`);

      const newOrder: OrderRecord = {
        id: orderId,
        orderNumber,
        customerId: firebaseUser.uid,
        customerName: customerName || profile?.displayName || 'Guest',
        tableNumber: tableNumber || 'Counter',
        channel,
        status: initialStatus,
        subtotal,
        discount,
        taxAmount,
        total,
        paymentMethod,
        containsAlcohol,
        ageVerifiedAtOrder: containsAlcohol ? ageOk : false,
        itemCount: items.reduce((s, i) => s + i.quantity, 0),
        itemsSummary,
        items: items.map((i) => ({
          itemId: i.id,
          name: i.name,
          kind: i.kind,
          alcoholType: i.alcoholType,
          quantity: i.quantity,
          unitPrice: i.price,
        })),
        createdAtIso: new Date().toISOString(),
      };

      setOrders((prev) => [newOrder, ...prev]);
      if (channel === 'CustomerApp') clearCart();
      await refreshVenueData();
      return newOrder;
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `orders/${orderId}`);
    }
  };

  const updateOrderStatus = async (order: OrderRecord, nextStatus: OrderStatus) => {
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      // Automatically deduct stock when order moves to Completed
      if (nextStatus === 'Completed' && order.status !== 'Completed') {
        const itemsSnap = await getDocs(
          query(collection(db, 'order_items'), where('orderId', '==', order.id), limit(40))
        );
        for (const itemDoc of itemsSnap.docs) {
          const item = itemDoc.data();
          const colName = item.kind === 'Food' ? 'food_items' : 'beverages';
          const ref = doc(db, colName, item.itemId);
          try {
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(ref);
              if (snap.exists()) {
                const curr = Number(snap.data().stockQuantity || 0);
                const nextQty = Math.max(0, curr - Number(item.quantity || 1));
                tx.update(ref, {
                  stockQuantity: nextQty,
                  available: nextQty > 0,
                  updatedAt: serverTimestamp(),
                });
              }
            });
          } catch {
            // Item may be demo-only if catalog wasn't synced yet
          }
        }
      }

      await writeAuditLog('ORDER_STATUS', 'orders', `${order.orderNumber} → ${nextStatus}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const cancelOrderWithRefund = async (order: OrderRecord, reason: string) => {
    if (!isManager) {
      throw new Error('Manager or Super Admin authorization is required to cancel and refund orders.');
    }
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'orders', order.id), {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });
      if (order.paymentMethod !== 'Pending' && order.total > 0) {
        batch.set(doc(db, 'payments', makeId('ref')), {
          orderId: order.id,
          customerId: order.customerId,
          amount: order.total,
          method: order.paymentMethod,
          type: 'Refund',
          reconciled: true,
          reference: `REFUND-${order.orderNumber}-${reason.slice(0, 30)}`,
          createdAt: serverTimestamp(),
        });
      }
      await batch.commit();
      await writeAuditLog('CANCEL_REFUND_ORDER', 'orders', `${order.orderNumber}: ${reason}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const createReservation: VenueContextValue['createReservation'] = async ({
    table,
    date,
    timeSlot,
    guests,
    specialRequests,
    customerName,
  }) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error('Please sign in with a verified account to reserve a table.');
    }
    const slotLockKey = `${table.id}_${date}_${timeSlot.replace(/[^a-zA-Z0-9]/g, '')}`;
    const resId = `res_${slotLockKey}`;

    try {
      await runTransaction(db, async (tx) => {
        const tableRef = doc(db, 'tables', table.id);
        const tableSnap = await tx.get(tableRef);
        if (!tableSnap.exists()) {
          throw new Error('Tables have not been initialized in Firestore yet. Please ask an admin to click "Initialize Venue Data" first.');
        }

        const resRef = doc(db, 'reservations', resId);
        const existingRes = await tx.get(resRef);
        if (existingRes.exists() && existingRes.data().status !== 'Cancelled') {
          throw new Error(`Table ${table.tableNumber} is already booked for ${date} at ${timeSlot}. Please choose another slot or table.`);
        }

        tx.set(resRef, {
          customerId: firebaseUser.uid,
          customerName: (customerName || profile?.displayName || 'Guest').slice(0, 120),
          tableId: table.id,
          tableNumber: table.tableNumber,
          tableCategory: table.category,
          date,
          timeSlot,
          slotLockKey,
          guests,
          specialRequests: specialRequests.slice(0, 400),
          status: 'Confirmed',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'notifications', makeId('notif')), {
          recipientId: firebaseUser.uid,
          title: `Table ${table.tableNumber} Confirmed`,
          message: `Reserved for ${guests} guests on ${date} at ${timeSlot}.`,
          category: 'Reservation',
          read: false,
          createdAt: serverTimestamp(),
        });
      });

      await writeAuditLog('CREATE_RESERVATION', 'reservations', `${table.tableNumber} ${date} ${timeSlot}`);
      await refreshVenueData();
    } catch (err) {
      if (err instanceof Error && (err.message.includes('already booked') || err.message.includes('not been initialized'))) {
        throw err;
      }
      handleFirestoreError(err, OperationType.WRITE, `reservations/${resId}`);
    }
  };

  const updateReservationStatus = async (resId: string, status: ReservationRecord['status']) => {
    try {
      await updateDoc(doc(db, 'reservations', resId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('UPDATE_RESERVATION', 'reservations', `${resId} → ${status}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `reservations/${resId}`);
    }
  };

  const updateTableStatus = async (tableId: string, status: TableRecord['status']) => {
    try {
      await updateDoc(doc(db, 'tables', tableId), {
        status,
        updatedAt: serverTimestamp(),
      });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `tables/${tableId}`);
    }
  };

  const saveEvent = async (evt: Omit<EventRecord, 'id'>, existingId?: string) => {
    const id = existingId || makeId('evt');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'events', id), { ...evt, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'events', id), { ...evt, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await writeAuditLog(existingId ? 'UPDATE_EVENT' : 'CREATE_EVENT', 'events', evt.name);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `events/${id}`);
    }
  };

  const bookEventTicket = async (event: EventRecord) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error('Please sign in with a verified account to reserve an event pass.');
    }
    try {
      await updateDoc(doc(db, 'events', event.id), {
        bookedCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await setDoc(doc(db, 'notifications', makeId('notif')), {
        recipientId: firebaseUser.uid,
        title: `Event Pass Reserved: ${event.name}`,
        message: `${event.date} · ${event.timing}`,
        category: 'Promotion',
        read: false,
        createdAt: serverTimestamp(),
      });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `events/${event.id}`);
    }
  };

  const adjustInventory = async (item: InventoryItem, delta: number, wastageDelta = 0) => {
    try {
      const nextQty = Math.max(0, item.quantity + delta);
      await updateDoc(doc(db, 'inventory', item.id), {
        quantity: nextQty,
        wastageCount: item.wastageCount + wastageDelta,
        updatedAt: serverTimestamp(),
      });
      if (nextQty <= item.minStock && firebaseUser) {
        await setDoc(doc(db, 'notifications', makeId('notif')), {
          recipientId: firebaseUser.uid,
          title: `Low Stock Alert: ${item.name}`,
          message: `Remaining: ${nextQty} ${item.unit} (Minimum threshold: ${item.minStock} ${item.unit})`,
          category: 'LowStock',
          read: false,
          createdAt: serverTimestamp(),
        });
      }
      await writeAuditLog('ADJUST_INVENTORY', 'inventory', `${item.name}: delta ${delta}, wastage ${wastageDelta}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `inventory/${item.id}`);
    }
  };

  const addInventoryItem = async (item: Omit<InventoryItem, 'id'>) => {
    const id = makeId('inv');
    try {
      await setDoc(doc(db, 'inventory', id), { ...item, updatedAt: serverTimestamp() });
      await writeAuditLog('CREATE_INVENTORY', 'inventory', item.name);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `inventory/${id}`);
    }
  };

  const addSupplier = async (sup: Omit<SupplierRecord, 'id'>) => {
    const id = makeId('sup');
    try {
      await setDoc(doc(db, 'suppliers', id), { ...sup, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `suppliers/${id}`);
    }
  };

  const createPurchaseOrder = async (po: Omit<PurchaseOrderRecord, 'id' | 'createdAtIso'>) => {
    const id = makeId('po');
    try {
      await setDoc(doc(db, 'purchases', id), { ...po, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      await writeAuditLog('CREATE_PO', 'purchases', `${po.poNumber} ₹${po.totalAmount}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `purchases/${id}`);
    }
  };

  const saveEmployee = async (emp: Omit<EmployeeRecord, 'id'>, existingId?: string) => {
    const id = existingId || makeId('emp');
    try {
      if (existingId) {
        await updateDoc(doc(db, 'employees', id), { ...emp, updatedAt: serverTimestamp() });
      } else {
        await setDoc(doc(db, 'employees', id), { ...emp, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await writeAuditLog(existingId ? 'UPDATE_EMPLOYEE' : 'CREATE_EMPLOYEE', 'employees', emp.name);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `employees/${id}`);
    }
  };

  const updateUserRole = async (uid: string, role: UserRole) => {
    if (!isSuperAdmin) throw new Error('Only Super Admin can assign privileged roles.');
    try {
      await updateDoc(doc(db, 'users', uid), {
        role,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('ASSIGN_ROLE', 'users', `Assigned ${role} to ${uid}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const addExpense = async (exp: Omit<ExpenseRecord, 'id'>) => {
    const id = makeId('exp');
    try {
      await setDoc(doc(db, 'expenses', id), { ...exp, createdAt: serverTimestamp() });
      await writeAuditLog('CREATE_EXPENSE', 'expenses', `${exp.title} ₹${exp.amount}`);
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `expenses/${id}`);
    }
  };

  const togglePaymentReconciled = async (payment: PaymentRecord) => {
    try {
      await updateDoc(doc(db, 'payments', payment.id), {
        reconciled: !payment.reconciled,
        reference: payment.reference,
      });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `payments/${payment.id}`);
    }
  };

  const submitFeedback = async (
    rating: number,
    comment: string,
    category: FeedbackRecord['category']
  ) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error('Please sign in with a verified account to submit feedback.');
    }
    const id = makeId('fb');
    try {
      await setDoc(doc(db, 'feedback', id), {
        customerId: firebaseUser.uid,
        customerName: (profile?.displayName || 'Guest').slice(0, 100),
        rating,
        comment: comment.slice(0, 600),
        category,
        createdAt: serverTimestamp(),
      });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `feedback/${id}`);
    }
  };

  const savePromotion = async (promo: Omit<PromotionRecord, 'id'>) => {
    const id = makeId('promo');
    try {
      await setDoc(doc(db, 'promotions', id), { ...promo, createdAt: serverTimestamp() });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `promotions/${id}`);
    }
  };

  const saveVenueSettings = async (next: VenueSettings) => {
    if (!isSuperAdmin) throw new Error('Only Super Admin can update compliance settings.');
    try {
      await setDoc(doc(db, 'settings', 'venue'), {
        ...next,
        updatedAt: serverTimestamp(),
      });
      await writeAuditLog('UPDATE_SETTINGS', 'settings/venue', `Min Age: ${next.minimumDrinkingAge}, Hours: ${next.alcoholServiceStart}-${next.alcoholServiceEnd}`);
      setSettings(next);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/venue');
    }
  };

  const markNotificationRead = async (id: string) => {
    try {
      await updateDoc(doc(db, 'notifications', id), { read: true });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `notifications/${id}`);
    }
  };

  const saveAnalyticsReport: VenueContextValue['saveAnalyticsReport'] = async (report) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      throw new Error('Sign in with a verified account to save analytics reports to Firestore.');
    }
    const id = makeId('rep');
    try {
      await setDoc(doc(db, 'analytics_reports', id), {
        createdBy: firebaseUser.uid,
        datasetName: report.datasetName.slice(0, 200),
        rowCount: report.rowCount,
        columnCount: report.columnCount,
        primaryObjective: report.primaryObjective.slice(0, 300),
        topAlgorithm: report.topAlgorithm.slice(0, 120),
        executiveSummary: report.executiveSummary.slice(0, 2000),
        createdAt: serverTimestamp(),
      });
      await refreshVenueData();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `analytics_reports/${id}`);
    }
  };

  const logUploadedDatasetMeta: VenueContextValue['logUploadedDatasetMeta'] = async (meta) => {
    if (!firebaseUser || !firebaseUser.emailVerified) return;
    const id = makeId('ds');
    try {
      await setDoc(doc(db, 'uploaded_datasets', id), {
        createdBy: firebaseUser.uid,
        fileName: meta.fileName.slice(0, 200),
        fileFormat: meta.fileFormat.slice(0, 20),
        fileSizeBytes: meta.fileSizeBytes,
        rowCount: meta.rowCount,
        columnCount: meta.columnCount,
        qualityScore: meta.qualityScore,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Optional telemetry log when signed in
    }
  };

  return (
    <VenueContext.Provider
      value={{
        beverages,
        foodItems,
        tables,
        reservations,
        orders,
        events,
        inventory,
        suppliers,
        purchases,
        employees,
        customers,
        usersList,
        expenses,
        payments,
        feedback,
        promotions,
        notifications,
        auditLogs,
        analyticsReports,
        settings,
        cart,
        isDemoFallback,
        loadingVenue,
        guestAgeVerified,
        setGuestAgeVerified,
        isAlcoholServiceActiveNow,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        refreshVenueData,
        syncDemoDataToFirestore,
        saveBeverage,
        deleteBeverage,
        saveFoodItem,
        deleteFoodItem,
        placeOrder,
        updateOrderStatus,
        cancelOrderWithRefund,
        createReservation,
        updateReservationStatus,
        updateTableStatus,
        saveEvent,
        bookEventTicket,
        adjustInventory,
        addInventoryItem,
        addSupplier,
        createPurchaseOrder,
        saveEmployee,
        updateUserRole,
        addExpense,
        togglePaymentReconciled,
        submitFeedback,
        savePromotion,
        saveVenueSettings,
        markNotificationRead,
        saveAnalyticsReport,
        logUploadedDatasetMeta,
      }}
    >
      {children}
    </VenueContext.Provider>
  );
};

export function useVenue() {
  const ctx = useContext(VenueContext);
  if (!ctx) throw new Error('useVenue must be used inside VenueProvider');
  return ctx;
}
