import React, { useMemo, useState } from 'react';
import {
  ShoppingBag,
  Search,
  Calendar,
  Sparkles,
  User as UserIcon,
  Bell,
  ShieldCheck,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Minus,
  Trash2,
  X,
  Star,
  LayoutDashboard,
  BrainCircuit,
  Wine,
  UtensilsCrossed,
  LogOut,
  MailCheck,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useVenue } from '../../context/VenueContext';
import { BRAND_IMAGES, ALCOHOLIC_TAXONOMY, NON_ALCOHOLIC_TAXONOMY } from '../../data/catalogData';
import { BrandImage } from '../BrandImage';
import { BeverageItem, FoodItem, PaymentMethod, TableCategory } from '../../types';

interface CustomerHomeProps {
  onOpenAuth: () => void;
  onEnterAdmin: (initialModule?: 'overview' | 'ai-bi') => void;
}

const TIME_SLOTS = ['13:00', '15:00', '18:00', '19:30', '21:00', '22:30', '23:45'];
const TABLE_ZONES: Array<'All' | TableCategory> = [
  'All',
  'Regular',
  'Premium',
  'VIP',
  'Couple Seating',
  'Group Seating',
  'Private Party',
  'Outdoor Seating',
  'Rooftop Seating',
];

export const CustomerHome: React.FC<CustomerHomeProps> = ({ onOpenAuth, onEnterAdmin }) => {
  const { firebaseUser, profile, logout, verifyAge, resendVerification, refreshProfile } = useAuth();
  const {
    beverages,
    foodItems,
    tables,
    reservations,
    orders,
    events,
    promotions,
    feedback,
    notifications,
    settings,
    cart,
    isDemoFallback,
    guestAgeVerified,
    setGuestAgeVerified,
    isAlcoholServiceActiveNow,
    addToCart,
    updateCartQty,
    removeFromCart,
    placeOrder,
    createReservation,
    updateReservationStatus,
    bookEventTicket,
    submitFeedback,
    markNotificationRead,
  } = useVenue();

  // Menu filters
  const [menuTab, setMenuTab] = useState<'alcoholic' | 'non-alcoholic' | 'food'>('alcoholic');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedSubcategory, setSelectedSubcategory] = useState('All');
  const [maxPrice, setMaxPrice] = useState(2500);
  const [dietaryFilter, setDietaryFilter] = useState<'All' | 'Vegetarian' | 'Non-Vegetarian' | 'Vegan'>('All');
  const [excludeAllergen, setExcludeAllergen] = useState('None');

  // Modals & Drawers
  const [cartOpen, setCartOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [ageModalOpen, setAgeModalOpen] = useState(false);
  const [pendingAlcoholItem, setPendingAlcoholItem] = useState<BeverageItem | null>(null);
  const [birthYearInput, setBirthYearInput] = useState('');
  const [ageError, setAgeError] = useState<string | null>(null);
  const [detailItem, setDetailItem] = useState<{ kind: 'Beverage'; item: BeverageItem } | { kind: 'Food'; item: FoodItem } | null>(null);

  // Cart checkout state
  const [promoInput, setPromoInput] = useState('');
  const [appliedDiscountPct, setAppliedDiscountPct] = useState(0);
  const [checkoutTable, setCheckoutTable] = useState('Table R-01');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [checkoutMsg, setCheckoutMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Reservation state
  const [resDate, setResDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [resSlot, setResSlot] = useState('21:00');
  const [resZone, setResZone] = useState<'All' | TableCategory>('All');
  const [resGuests, setResGuests] = useState(4);
  const [resTableId, setResTableId] = useState(tables[0]?.id || 'tbl_r1');
  const [resRequests, setResRequests] = useState('');
  const [resMessage, setResMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [resLoading, setResLoading] = useState(false);

  // Feedback form
  const [fbRating, setFbRating] = useState(5);
  const [fbCategory, setFbCategory] = useState<'Beverages' | 'Food' | 'Ambiance' | 'Service' | 'Events'>('Ambiance');
  const [fbComment, setFbComment] = useState('');
  const [fbStatus, setFbStatus] = useState<string | null>(null);

  // Event feedback
  const [eventStatusMsg, setEventStatusMsg] = useState<string | null>(null);

  const alcoholServiceStatus = isAlcoholServiceActiveNow();
  const isStaffOrAdmin = profile?.role === 'STAFF' || profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';
  const isAgeCleared = Boolean(profile?.ageVerified || guestAgeVerified);
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const activeCategories = useMemo(() => {
    if (menuTab === 'alcoholic') return ['All', ...Object.keys(ALCOHOLIC_TAXONOMY)];
    if (menuTab === 'non-alcoholic') return ['All', ...Object.keys(NON_ALCOHOLIC_TAXONOMY)];
    return ['All', 'STARTERS', 'MAIN COURSE', 'SNACKS', 'DESSERTS'];
  }, [menuTab]);

  const activeSubcategories = useMemo(() => {
    if (selectedCategory === 'All' || menuTab === 'food') return [];
    if (menuTab === 'alcoholic') return ['All', ...(ALCOHOLIC_TAXONOMY[selectedCategory] || [])];
    return ['All', ...(NON_ALCOHOLIC_TAXONOMY[selectedCategory] || [])];
  }, [menuTab, selectedCategory]);

  const filteredBeverages = useMemo(() => {
    const targetType = menuTab === 'alcoholic' ? 'Alcoholic' : 'Non-Alcoholic';
    return beverages.filter((b) => {
      if (b.alcoholType !== targetType) return false;
      if (selectedCategory !== 'All' && b.category !== selectedCategory) return false;
      if (selectedSubcategory !== 'All' && b.subcategory !== selectedSubcategory) return false;
      if (b.price > maxPrice) return false;
      if (excludeAllergen !== 'None' && b.allergens.toLowerCase().includes(excludeAllergen.toLowerCase())) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          b.name.toLowerCase().includes(q) ||
          b.category.toLowerCase().includes(q) ||
          b.subcategory.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [beverages, menuTab, selectedCategory, selectedSubcategory, maxPrice, excludeAllergen, searchQuery]);

  const filteredFood = useMemo(() => {
    return foodItems.filter((f) => {
      if (selectedCategory !== 'All' && f.category !== selectedCategory) return false;
      if (dietaryFilter !== 'All' && f.dietary !== dietaryFilter) return false;
      if (f.price > maxPrice) return false;
      if (excludeAllergen !== 'None' && f.allergens.toLowerCase().includes(excludeAllergen.toLowerCase())) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          f.name.toLowerCase().includes(q) ||
          f.category.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [foodItems, selectedCategory, dietaryFilter, maxPrice, excludeAllergen, searchQuery]);

  const featuredDrinks = useMemo(() => beverages.filter((b) => b.bestseller || b.trending).slice(0, 3), [beverages]);
  const todaysSpecials = useMemo(() => foodItems.filter((f) => f.todaysSpecial).slice(0, 3), [foodItems]);

  const filteredTables = useMemo(() => {
    return tables.filter((t) => (resZone === 'All' ? true : t.category === resZone) && t.capacity >= Math.min(resGuests, 2));
  }, [tables, resZone, resGuests]);

  const handleAddBeverage = (bev: BeverageItem) => {
    if (!bev.available || bev.stockQuantity <= 0) return;
    if (bev.alcoholType === 'Alcoholic') {
      if (!alcoholServiceStatus.allowed) {
        setCheckoutMsg({ type: 'err', text: alcoholServiceStatus.reason });
        setCartOpen(true);
        return;
      }
      if (!isAgeCleared) {
        setPendingAlcoholItem(bev);
        setAgeError(null);
        setAgeModalOpen(true);
        return;
      }
    }
    addToCart({
      id: bev.id,
      name: bev.name,
      kind: 'Beverage',
      alcoholType: bev.alcoholType,
      price: bev.price,
      quantity: 1,
      sizeOrDietary: bev.size,
    });
  };

  const handleAddFood = (food: FoodItem) => {
    if (!food.available || food.stockQuantity <= 0) return;
    addToCart({
      id: food.id,
      name: food.name,
      kind: 'Food',
      price: food.price,
      quantity: 1,
      sizeOrDietary: food.dietary,
    });
  };

  const handleVerifyAgeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const yr = Number(birthYearInput);
    const res = await verifyAge(yr, settings.minimumDrinkingAge);
    if (!res.ok) {
      setAgeError(res.message);
      return;
    }
    setGuestAgeVerified(true);
    setAgeModalOpen(false);
    if (pendingAlcoholItem) {
      addToCart({
        id: pendingAlcoholItem.id,
        name: pendingAlcoholItem.name,
        kind: 'Beverage',
        alcoholType: pendingAlcoholItem.alcoholType,
        price: pendingAlcoholItem.price,
        quantity: 1,
        sizeOrDietary: pendingAlcoholItem.size,
      });
      setPendingAlcoholItem(null);
    }
  };

  const applyPromoCode = () => {
    const match = promotions.find((p) => p.active && p.code.toUpperCase() === promoInput.trim().toUpperCase());
    if (match) {
      setAppliedDiscountPct(match.discountPercent);
      setCheckoutMsg({ type: 'ok', text: `Applied ${match.code} (${match.discountPercent}% privilege).` });
    } else {
      setAppliedDiscountPct(0);
      setCheckoutMsg({ type: 'err', text: 'Promo code not recognized or inactive.' });
    }
  };

  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce((s, c) => s + c.price * c.quantity, 0);
    const discount = Math.round((subtotal * appliedDiscountPct) / 100);
    const alcSub = cart.filter((c) => c.alcoholType === 'Alcoholic').reduce((s, c) => s + c.price * c.quantity, 0);
    const nonAlcSub = subtotal - alcSub;
    const ratio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const tax = Math.round(alcSub * ratio * (settings.gstAlcoholPercent / 100) + nonAlcSub * ratio * (settings.gstFoodPercent / 100));
    return {
      subtotal,
      discount,
      tax,
      total: Math.max(0, subtotal - discount + tax),
      count: cart.reduce((s, c) => s + c.quantity, 0),
    };
  }, [cart, appliedDiscountPct, settings]);

  const handleCheckout = async () => {
    setCheckoutMsg(null);
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    if (!firebaseUser.emailVerified) {
      setCheckoutMsg({ type: 'err', text: 'Please verify your email address in your Account panel before placing orders.' });
      return;
    }
    setSubmittingOrder(true);
    try {
      const created = await placeOrder({
        customerName: profile?.displayName || 'Guest',
        tableNumber: checkoutTable,
        channel: 'CustomerApp',
        paymentMethod,
        discountPercent: appliedDiscountPct,
        items: cart,
      });
      setCheckoutMsg({
        type: 'ok',
        text: `Order ${created.orderNumber} placed (₹${created.total.toLocaleString()}). Track live status in your Account panel.`,
      });
      setAppliedDiscountPct(0);
      setPromoInput('');
    } catch (err) {
      setCheckoutMsg({ type: 'err', text: err instanceof Error ? err.message : 'Unable to complete order.' });
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleReservationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setResMessage(null);
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    const chosenTable = tables.find((t) => t.id === resTableId) || filteredTables[0];
    if (!chosenTable) {
      setResMessage({ type: 'err', text: 'Please select an available table.' });
      return;
    }
    setResLoading(true);
    try {
      await createReservation({
        table: chosenTable,
        date: resDate,
        timeSlot: resSlot,
        guests: resGuests,
        specialRequests: resRequests,
      });
      setResMessage({
        type: 'ok',
        text: `Confirmed ${chosenTable.tableNumber} (${chosenTable.category}) on ${resDate} at ${resSlot}.`,
      });
      setResRequests('');
    } catch (err) {
      setResMessage({ type: 'err', text: err instanceof Error ? err.message : 'Could not book table.' });
    } finally {
      setResLoading(false);
    }
  };

  const handleEventPass = async (evtId: string) => {
    const evt = events.find((e) => e.id === evtId);
    if (!evt) return;
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    try {
      await bookEventTicket(evt);
      setEventStatusMsg(`Pass reserved for "${evt.name}". View confirmation in notifications.`);
    } catch (err) {
      setEventStatusMsg(err instanceof Error ? err.message : 'Unable to reserve pass.');
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    if (!fbComment.trim()) return;
    try {
      await submitFeedback(fbRating, fbComment, fbCategory);
      setFbComment('');
      setFbStatus('Thank you for sharing your evening experience with 24×7 HIGH.');
    } catch (err) {
      setFbStatus(err instanceof Error ? err.message : 'Could not submit review.');
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100">
      {/* 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="font-display text-xl font-bold tracking-tight text-amber-400 whitespace-nowrap shrink-0">
            24×7 HIGH
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-300">
            <a href="#menu" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">Menu</a>
            <a href="#reserve" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">Reservations</a>
            <a href="#events" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">Events</a>
            <a href="#offers" className="hover:text-amber-300 transition-colors whitespace-nowrap shrink-0">Offers</a>
            <button
              type="button"
              onClick={() => onEnterAdmin('ai-bi')}
              className="hover:text-purple-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              AI Intelligence
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-800 bg-[#121216] hover:border-amber-500/60 text-xs font-medium text-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-amber-400" />
              <span className="tabular-nums">Bag ({cartTotals.count})</span>
            </button>

            {firebaseUser ? (
              <div className="flex items-center gap-2">
                {isStaffOrAdmin && (
                  <button
                    type="button"
                    onClick={() => onEnterAdmin('overview')}
                    className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-purple-600/20 border border-purple-500/40 hover:bg-purple-600/30 text-xs font-medium text-purple-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    Operations
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setAccountOpen(true)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[100px]">{profile?.displayName?.split(' ')[0] || 'Account'}</span>
                  {unreadNotifs > 0 && <span className="font-mono">({unreadNotifs})</span>}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Email verification reminder banner if unverified */}
      {firebaseUser && !firebaseUser.emailVerified && (
        <div className="bg-amber-950/60 border-b border-amber-700/50 px-4 py-2.5 text-xs text-amber-200 flex flex-wrap items-center justify-center gap-4">
          <span>Your email is not verified yet. Verify your email to enable live orders, table bookings, and reviews.</span>
          <button
            type="button"
            onClick={() => resendVerification()}
            className="underline font-semibold hover:text-white cursor-pointer"
          >
            Resend Verification Email
          </button>
          <button
            type="button"
            onClick={() => refreshProfile()}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 text-zinc-950 font-semibold cursor-pointer"
          >
            <MailCheck className="w-3.5 h-3.5" />
            I Verified
          </button>
        </div>
      )}

      {/* Hero Split */}
      <section id="top" className="max-w-7xl mx-auto px-4 sm:px-8 pt-10 pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center bg-[#121216] border border-zinc-800/90 rounded-2xl p-8 sm:p-10">
            <div className="text-xs font-medium tracking-widest uppercase text-amber-400 mb-4">
              Luxury Lounge · Culinary Dining · Smart Hospitality
            </div>
            <h1 className="font-display text-4xl sm:text-5xl font-semibold text-zinc-50 leading-[1.12] [text-wrap:balance]">
              Where Every Hour Becomes an Experience.
            </h1>
            <p className="mt-5 text-base text-zinc-400 leading-relaxed max-w-xl">
              Discover rare single malts, barrel-aged cocktails, botanical zero-proof infusions, and wood-fired gastronomy—paired with real-time table reservations and Gemini-powered business intelligence.
            </p>

            <div className="mt-6 p-4 rounded-xl bg-[#0B0B0E] border border-zinc-800/80 text-xs text-zinc-300 flex items-start gap-3">
              <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-medium text-zinc-100">
                  {alcoholServiceStatus.allowed ? 'Licensed Bar Service Active' : 'Zero-Proof & 24×7 Kitchen Service Active'}
                </div>
                <div className="text-zinc-400 mt-0.5">
                  Kitchen & Non-Alcoholic Dining: 24×7 · Alcohol Service Hours: {settings.alcoholServiceStart} – {settings.alcoholServiceEnd} ({settings.minimumDrinkingAge}+ Legal Drinking Age Enforced)
                </div>
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href="#menu"
                className="px-6 py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors whitespace-nowrap"
              >
                Explore Digital Menu
              </a>
              <a
                href="#reserve"
                className="px-6 py-3 rounded-lg border border-zinc-700 hover:border-amber-500/60 text-zinc-100 font-medium text-sm transition-colors whitespace-nowrap"
              >
                Reserve a Table
              </a>
              <button
                type="button"
                onClick={() => onEnterAdmin('ai-bi')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-purple-500/40 bg-purple-950/30 hover:bg-purple-900/40 text-purple-200 font-medium text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <BrainCircuit className="w-4 h-4 text-purple-400" />
                AI Business Intelligence
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-zinc-800/90 min-h-[340px]">
            <BrandImage
              src={BRAND_IMAGES.heroLounge}
              alt="24x7 HIGH luxury obsidian marble cocktail bar and velvet lounge"
              kind="hero"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
            <div className="absolute bottom-6 left-6 right-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-amber-300">Tonight at the Flagship Lounge</div>
                <div className="text-lg font-display font-semibold text-white mt-0.5">
                  Obsidian Cellar & Rooftop Terrace
                </div>
              </div>
              <div className="text-xs text-zinc-300 font-mono tabular-nums">
                License {settings.exciseLicenseNumber}
              </div>
            </div>
          </div>
        </div>

        {/* 4-column Strip Below Hero */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#121216] border border-zinc-800/80 rounded-xl p-5">
            <div className="text-xs text-zinc-400">Beverage Cellar</div>
            <div className="mt-1 text-2xl font-semibold text-zinc-100 font-mono tabular-nums">{beverages.length} Selections</div>
            <div className="mt-1 text-xs text-zinc-500">10 Alcoholic · 5 Zero-Proof Categories</div>
          </div>
          <div className="bg-[#121216] border border-zinc-800/80 rounded-xl p-5">
            <div className="text-xs text-zinc-400">Culinary Kitchen</div>
            <div className="mt-1 text-2xl font-semibold text-zinc-100 font-mono tabular-nums">{foodItems.length} Plates</div>
            <div className="mt-1 text-xs text-zinc-500">Veg · Non-Veg · Vegan Options</div>
          </div>
          <div className="bg-[#121216] border border-zinc-800/80 rounded-xl p-5">
            <div className="text-xs text-zinc-400">Lounge Seating</div>
            <div className="mt-1 text-2xl font-semibold text-zinc-100 font-mono tabular-nums">{tables.length} Zones</div>
            <div className="mt-1 text-xs text-zinc-500">VIP, Rooftop, Couple & Private</div>
          </div>
          <div className="bg-[#121216] border border-zinc-800/80 rounded-xl p-5">
            <div className="text-xs text-zinc-400">Catalog Source</div>
            <div className="mt-1 text-lg font-semibold text-amber-400">
              {isDemoFallback ? 'Curated Showcase' : 'Live Cloud Firestore'}
            </div>
            <div className="mt-1 text-xs text-zinc-500">Real-time POS & Inventory Sync</div>
          </div>
        </div>
      </section>

      {/* Featured & Today's Specials */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 border-t border-zinc-900">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-medium text-amber-400 mb-1">Curated Highlights</div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100">
              Featured Pours & Chef’s Specials
            </h2>
          </div>
          <div className="text-xs text-zinc-400">
            Smoked Signature Cocktails · Artisanal Dining
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredDrinks.map((drink) => (
            <div
              key={drink.id}
              className="group bg-[#121216] border border-zinc-800/90 rounded-2xl overflow-hidden hover:border-amber-500/40 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] overflow-hidden bg-zinc-950">
                <BrandImage
                  src={drink.imageUrl}
                  alt={drink.name}
                  kind="beverage"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-xs text-zinc-400">
                    {drink.category} · {drink.subcategory} · {drink.abv > 0 ? `${drink.abv}% ABV` : 'Zero-Proof'}
                  </div>
                  <h3 className="mt-1.5 text-lg font-semibold text-zinc-100">{drink.name}</h3>
                  <p className="mt-1.5 text-sm text-zinc-400 line-clamp-2">{drink.description}</p>
                </div>
                <div className="mt-4 pt-4 border-t border-zinc-800/70 flex items-center justify-between">
                  <span className="font-mono text-base font-semibold text-amber-400 tabular-nums">
                    ₹{drink.price.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleAddBeverage(drink)}
                    className="px-3.5 py-2 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer"
                  >
                    Add to Bag
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Today's Special Kitchen Strip */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {todaysSpecials.map((dish) => (
            <div
              key={dish.id}
              className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex items-center justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="text-xs text-purple-300">Today’s Special · {dish.dietary}</div>
                <div className="text-base font-semibold text-zinc-100 truncate mt-0.5">{dish.name}</div>
                <div className="text-xs text-zinc-400 mt-1 line-clamp-1">{dish.description}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="font-mono text-sm font-semibold text-amber-400 tabular-nums">
                  ₹{dish.price.toLocaleString()}
                </div>
                <button
                  type="button"
                  onClick={() => handleAddFood(dish)}
                  className="mt-2 px-3 py-1.5 rounded-lg border border-zinc-700 hover:border-amber-500 text-xs font-medium text-zinc-200 cursor-pointer"
                >
                  Add
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Digital Menu */}
      <section id="menu" className="max-w-7xl mx-auto px-4 sm:px-8 py-12 border-t border-zinc-900">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <div className="text-xs font-medium text-amber-400 mb-1">Interactive Cellar & Kitchen</div>
            <h2 className="font-display text-3xl font-semibold text-zinc-100">
              Complete Beverage & Culinary Menu
            </h2>
          </div>

          {/* Segmented Main Filter */}
          <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-xl self-start">
            <button
              type="button"
              onClick={() => {
                setMenuTab('alcoholic');
                setSelectedCategory('All');
                setSelectedSubcategory('All');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                menuTab === 'alcoholic' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Wine className="w-3.5 h-3.5" />
              Alcoholic Spirits & Cocktails
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuTab('non-alcoholic');
                setSelectedCategory('All');
                setSelectedSubcategory('All');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                menuTab === 'non-alcoholic' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Non-Alcoholic & Mocktails
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuTab('food');
                setSelectedCategory('All');
                setSelectedSubcategory('All');
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                menuTab === 'food' ? 'bg-amber-500 text-zinc-950' : 'text-zinc-400 hover:text-zinc-100'
              }`}
            >
              <UtensilsCrossed className="w-3.5 h-3.5" />
              Culinary Kitchen
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="bg-[#121216] border border-zinc-800/90 rounded-2xl p-4 sm:p-5 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search whisky, espresso martini, tikka, allergen..."
              className="w-full pl-10 pr-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setSelectedSubcategory('All');
            }}
            aria-label="Category filter"
            className="px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
          >
            {activeCategories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          {menuTab === 'food' ? (
            <select
              value={dietaryFilter}
              onChange={(e) => setDietaryFilter(e.target.value as typeof dietaryFilter)}
              aria-label="Dietary filter"
              className="px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
            >
              <option value="All">All Dietary Preferences</option>
              <option value="Vegetarian">Vegetarian</option>
              <option value="Non-Vegetarian">Non-Vegetarian</option>
              <option value="Vegan">Vegan</option>
            </select>
          ) : (
            <select
              value={selectedSubcategory}
              onChange={(e) => setSelectedSubcategory(e.target.value)}
              disabled={activeSubcategories.length === 0}
              aria-label="Subcategory filter"
              className="px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500 disabled:opacity-50"
            >
              {activeSubcategories.length === 0 ? (
                <option value="All">Select Category for Variety</option>
              ) : (
                activeSubcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub === 'All' ? 'All Varieties' : sub}
                  </option>
                ))
              )}
            </select>
          )}

          <div className="flex flex-col justify-center">
            <div className="flex items-center justify-between text-xs text-zinc-400 mb-1">
              <span>Max Price</span>
              <span className="font-mono text-amber-400 tabular-nums">₹{maxPrice.toLocaleString()}</span>
            </div>
            <input
              type="range"
              min={200}
              max={3000}
              step={50}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        {/* Allergen exclusion & Age status strip */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2 text-zinc-400">
            <span>Exclude Allergen:</span>
            {['None', 'Dairy', 'Gluten', 'Peanuts', 'Sulfites', 'Barley'].map((alg) => (
              <button
                key={alg}
                type="button"
                onClick={() => setExcludeAllergen(alg)}
                className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                  excludeAllergen === alg
                    ? 'border-amber-500 bg-amber-500/15 text-amber-300'
                    : 'border-zinc-800 text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {alg}
              </button>
            ))}
          </div>

          {menuTab === 'alcoholic' && (
            <div className="flex items-center gap-2 text-zinc-400">
              <ShieldCheck className={`w-4 h-4 ${isAgeCleared ? 'text-emerald-400' : 'text-amber-400'}`} />
              <span>
                {isAgeCleared
                  ? `Legal Age (${settings.minimumDrinkingAge}+) Verified`
                  : `Age Verification (${settings.minimumDrinkingAge}+) required at order`}
              </span>
            </div>
          )}
        </div>

        {/* Menu Grid */}
        {menuTab !== 'food' ? (
          filteredBeverages.length === 0 ? (
            <div className="bg-[#121216] border border-zinc-800 rounded-2xl p-12 text-center text-zinc-400 text-sm">
              No beverages match your active search or price filters.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredBeverages.map((bev) => (
                <div
                  key={bev.id}
                  className="bg-[#121216] border border-zinc-800/90 rounded-2xl overflow-hidden flex flex-col hover:border-zinc-700 transition-colors"
                >
                  <div
                    onClick={() => setDetailItem({ kind: 'Beverage', item: bev })}
                    className="aspect-[4/3] bg-zinc-950 overflow-hidden cursor-pointer"
                  >
                    <BrandImage src={bev.imageUrl} alt={bev.name} kind="beverage" />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-zinc-400">
                        {bev.category} · {bev.subcategory} · {bev.size}
                        {bev.abv > 0 ? ` · ${bev.abv}% ABV` : ''}
                      </div>
                      <h3
                        onClick={() => setDetailItem({ kind: 'Beverage', item: bev })}
                        className="mt-1.5 text-base font-semibold text-zinc-100 cursor-pointer hover:text-amber-300"
                      >
                        {bev.name}
                      </h3>
                      <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                        {bev.description}
                      </p>
                      <div className="mt-2 text-xs text-zinc-500">
                        {bev.available && bev.stockQuantity > 0
                          ? `In Stock (${bev.stockQuantity})${bev.bestseller ? ' · Bestseller' : ''}`
                          : 'Currently Unavailable'}
                        {bev.allergens && bev.allergens !== 'None' ? ` · Allergens: ${bev.allergens}` : ''}
                      </div>
                    </div>
                    <div className="mt-4 pt-3.5 border-t border-zinc-800/70 flex items-center justify-between">
                      <span className="font-mono text-base font-semibold text-amber-400 tabular-nums">
                        ₹{bev.price.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        disabled={!bev.available || bev.stockQuantity <= 0}
                        onClick={() => handleAddBeverage(bev)}
                        className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {bev.available && bev.stockQuantity > 0 ? 'Add to Order' : 'Sold Out'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : filteredFood.length === 0 ? (
          <div className="bg-[#121216] border border-zinc-800 rounded-2xl p-12 text-center text-zinc-400 text-sm">
            No dishes match your active dietary or allergen filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredFood.map((food) => (
              <div
                key={food.id}
                className="bg-[#121216] border border-zinc-800/90 rounded-2xl overflow-hidden flex flex-col hover:border-zinc-700 transition-colors"
              >
                <div
                  onClick={() => setDetailItem({ kind: 'Food', item: food })}
                  className="aspect-[4/3] bg-zinc-950 overflow-hidden cursor-pointer"
                >
                  <BrandImage src={food.imageUrl} alt={food.name} kind="food" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-zinc-400">
                      {food.category} · {food.dietary}
                      {food.todaysSpecial ? ' · Today’s Special' : ''}
                    </div>
                    <h3
                      onClick={() => setDetailItem({ kind: 'Food', item: food })}
                      className="mt-1.5 text-base font-semibold text-zinc-100 cursor-pointer hover:text-amber-300"
                    >
                      {food.name}
                    </h3>
                    <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                      {food.description}
                    </p>
                    <div className="mt-2 text-xs text-zinc-500">
                      Allergens: {food.allergens} · {food.available ? `Available (${food.stockQuantity})` : 'Sold Out'}
                    </div>
                  </div>
                  <div className="mt-4 pt-3.5 border-t border-zinc-800/70 flex items-center justify-between">
                    <span className="font-mono text-base font-semibold text-amber-400 tabular-nums">
                      ₹{food.price.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      disabled={!food.available || food.stockQuantity <= 0}
                      onClick={() => handleAddFood(food)}
                      className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {food.available ? 'Add Dish' : 'Unavailable'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Table Reservation System */}
      <section id="reserve" className="max-w-7xl mx-auto px-4 sm:px-8 py-12 border-t border-zinc-900">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <div className="text-xs font-medium text-amber-400 mb-1">Transactional Seating</div>
            <h2 className="font-display text-3xl font-semibold text-zinc-100">
              Reserve Your Table
            </h2>
            <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
              Choose across 8 signature seating environments—from intimate couple alcoves to VIP cabanas and rooftop skyline decks. Real-time transactional locking prevents double bookings.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {tables.map((tbl) => (
                <button
                  key={tbl.id}
                  type="button"
                  onClick={() => setResTableId(tbl.id)}
                  className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                    resTableId === tbl.id
                      ? 'bg-amber-500/10 border-amber-500 text-zinc-100'
                      : 'bg-[#121216] border-zinc-800 text-zinc-300 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-semibold">{tbl.tableNumber}</span>
                    <span className="text-xs text-zinc-400">{tbl.capacity} Guests</span>
                  </div>
                  <div className="text-xs text-amber-400 mt-1">{tbl.category}</div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    {tbl.status} · Min ₹{tbl.minimumSpend.toLocaleString()}
                  </div>
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={handleReservationSubmit}
            className="lg:col-span-7 bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 sm:p-8 space-y-5"
          >
            <h3 className="text-lg font-semibold text-zinc-100">Reservation Details</h3>

            {resMessage && (
              <div
                className={`p-3.5 rounded-lg border text-xs flex items-start gap-2.5 ${
                  resMessage.type === 'ok'
                    ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                    : 'bg-red-950/50 border-red-800 text-red-200'
                }`}
              >
                {resMessage.type === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                )}
                <span>{resMessage.text}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Date</label>
                <input
                  type="date"
                  required
                  value={resDate}
                  onChange={(e) => setResDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Time Slot</label>
                <select
                  value={resSlot}
                  onChange={(e) => setResSlot(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                >
                  {TIME_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Seating Preference</label>
                <select
                  value={resZone}
                  onChange={(e) => setResZone(e.target.value as 'All' | TableCategory)}
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
                >
                  {TABLE_ZONES.map((z) => (
                    <option key={z} value={z}>
                      {z === 'All' ? 'Any Zone' : z}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Party Size (Guests)</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={resGuests}
                  onChange={(e) => setResGuests(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Selected Table</label>
              <select
                value={resTableId}
                onChange={(e) => setResTableId(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 focus:outline-none focus:border-amber-500"
              >
                {(filteredTables.length > 0 ? filteredTables : tables).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.tableNumber} — {t.category} (Up to {t.capacity} guests · Min ₹{t.minimumSpend.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Special Requests</label>
              <textarea
                rows={2}
                value={resRequests}
                onChange={(e) => setResRequests(e.target.value)}
                placeholder="Birthday celebration, rooftop corner preference, dietary allergies..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
            </div>

            <button
              type="submit"
              disabled={resLoading}
              className="w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors disabled:opacity-60 cursor-pointer"
            >
              {resLoading ? 'Validating Availability...' : firebaseUser ? 'Confirm Table Reservation' : 'Sign In to Reserve Table'}
            </button>
          </form>
        </div>
      </section>

      {/* Events & Nightlife */}
      <section id="events" className="max-w-7xl mx-auto px-4 sm:px-8 py-12 border-t border-zinc-900">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-medium text-purple-300 mb-1">Curated Nightlife</div>
            <h2 className="font-display text-3xl font-semibold text-zinc-100">Upcoming Lounge Events</h2>
          </div>
          {eventStatusMsg && (
            <div className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-800 px-3 py-1.5 rounded-lg">
              {eventStatusMsg}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((evt) => {
            const seatsLeft = Math.max(0, evt.capacity - evt.bookedCount);
            return (
              <div
                key={evt.id}
                className="bg-[#121216] border border-zinc-800/90 rounded-2xl overflow-hidden grid grid-cols-1 sm:grid-cols-12"
              >
                <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-zinc-950">
                  <BrandImage src={evt.imageUrl} alt={evt.name} kind="event" />
                </div>
                <div className="sm:col-span-7 p-5 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-purple-300">
                      {evt.category} · {evt.status}
                    </div>
                    <h3 className="mt-1 text-lg font-semibold text-zinc-100">{evt.name}</h3>
                    <p className="mt-1.5 text-xs text-zinc-400 line-clamp-2">{evt.description}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-300 font-mono">
                      <Calendar className="w-3.5 h-3.5 text-amber-400" />
                      <span>{evt.date} · {evt.timing}</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                    <div>
                      <div className="font-mono text-sm font-semibold text-amber-400">
                        {evt.entryPrice === 0 ? 'Complimentary' : `₹${evt.entryPrice.toLocaleString()}`}
                      </div>
                      <div className="text-xs text-zinc-500 tabular-nums">{seatsLeft} passes remaining</div>
                    </div>
                    <button
                      type="button"
                      disabled={seatsLeft <= 0}
                      onClick={() => handleEventPass(evt.id)}
                      className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-xs font-semibold text-zinc-100 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {seatsLeft > 0 ? 'Reserve Pass' : 'Sold Out'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Happy-Hour Offers & Guest Reviews */}
      <section id="offers" className="max-w-7xl mx-auto px-4 sm:px-8 py-12 border-t border-zinc-900">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-6 space-y-4">
            <div className="text-xs font-medium text-amber-400">Member Privileges</div>
            <h2 className="font-display text-2xl font-semibold text-zinc-100">Happy-Hour & Lounge Offers</h2>
            {promotions.map((promo) => (
              <div
                key={promo.id}
                className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="text-xs text-zinc-400">{promo.schedule}</div>
                  <div className="text-base font-semibold text-zinc-100 mt-0.5">{promo.title}</div>
                  <p className="text-xs text-zinc-400 mt-1">{promo.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPromoInput(promo.code);
                    setAppliedDiscountPct(promo.discountPercent);
                    setCartOpen(true);
                  }}
                  className="shrink-0 px-3.5 py-2 rounded-lg border border-amber-500/50 bg-amber-500/10 text-amber-300 font-mono text-xs font-semibold hover:bg-amber-500 hover:text-zinc-950 transition-colors cursor-pointer"
                >
                  Use {promo.code}
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-6 bg-[#121216] border border-zinc-800/90 rounded-2xl p-6 space-y-4">
            <div className="text-xs font-medium text-amber-400">Guest Reflections</div>
            <h2 className="font-display text-2xl font-semibold text-zinc-100">Share Your Feedback</h2>

            <form onSubmit={handleFeedbackSubmit} className="space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={fbCategory}
                  onChange={(e) => setFbCategory(e.target.value as typeof fbCategory)}
                  className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-200"
                >
                  <option value="Ambiance">Ambiance</option>
                  <option value="Beverages">Beverages</option>
                  <option value="Food">Food</option>
                  <option value="Service">Service</option>
                  <option value="Events">Events</option>
                </select>

                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setFbRating(star)}
                      className="p-1 cursor-pointer"
                      aria-label={`Rate ${star} stars`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          star <= fbRating ? 'text-amber-400 fill-amber-400' : 'text-zinc-600'
                        }`}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                rows={2}
                value={fbComment}
                onChange={(e) => setFbComment(e.target.value)}
                placeholder="Tell us about your cocktails, cuisine, or table service..."
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-amber-500"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                {firebaseUser ? 'Submit Review' : 'Sign In to Review'}
              </button>
              {fbStatus && <div className="text-xs text-emerald-300">{fbStatus}</div>}
            </form>

            {feedback.length > 0 && (
              <div className="pt-3 border-t border-zinc-800 space-y-2.5 max-h-48 overflow-y-auto">
                {feedback.slice(0, 4).map((f) => (
                  <div key={f.id} className="text-xs bg-zinc-950/70 border border-zinc-800/70 rounded-lg p-3">
                    <div className="flex items-center justify-between text-zinc-300">
                      <span className="font-semibold">{f.customerName} · {f.category}</span>
                      <span className="font-mono text-amber-400">{f.rating}/5</span>
                    </div>
                    <p className="text-zinc-400 mt-1">{f.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-zinc-900 py-8 px-4 sm:px-8 text-xs text-zinc-500">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-display text-zinc-200 font-semibold">24×7 HIGH</span> · Where Every Hour Becomes an Experience
          </div>
          <div>
            Drink Responsibly · {settings.minimumDrinkingAge}+ Legal Drinking Age · Alcohol Service {settings.alcoholServiceStart}–{settings.alcoholServiceEnd}
          </div>
        </div>
      </footer>

      {/* Item Detail Modal */}
      {detailItem && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#121216] border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="aspect-[16/9] bg-zinc-950 relative">
              <BrandImage
                src={detailItem.item.imageUrl}
                alt={detailItem.item.name}
                kind={detailItem.kind === 'Beverage' ? 'beverage' : 'food'}
              />
              <button
                type="button"
                onClick={() => setDetailItem(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-black/70 text-zinc-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3">
              <div className="text-xs text-amber-400">
                {detailItem.kind === 'Beverage'
                  ? `${detailItem.item.alcoholType} · ${detailItem.item.category} · ${detailItem.item.subcategory}`
                  : `${detailItem.item.category} · ${detailItem.item.dietary}`}
              </div>
              <h3 className="text-2xl font-display font-semibold text-zinc-100">{detailItem.item.name}</h3>
              <p className="text-sm text-zinc-400 leading-relaxed">{detailItem.item.description}</p>
              {detailItem.kind === 'Beverage' && (
                <div className="text-xs text-zinc-400 space-y-1 pt-2 border-t border-zinc-800">
                  <div>Serving Size: {detailItem.item.size} · ABV: {detailItem.item.abv}%</div>
                  <div>Ingredients: {detailItem.item.ingredients}</div>
                  <div>Allergens: {detailItem.item.allergens}</div>
                </div>
              )}
              {detailItem.kind === 'Food' && (
                <div className="text-xs text-zinc-400 pt-2 border-t border-zinc-800">
                  Allergens: {detailItem.item.allergens}
                </div>
              )}
              <div className="pt-4 flex items-center justify-between">
                <span className="font-mono text-xl font-semibold text-amber-400">
                  ₹{detailItem.item.price.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (detailItem.kind === 'Beverage') handleAddBeverage(detailItem.item);
                    else handleAddFood(detailItem.item);
                    setDetailItem(null);
                  }}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
                >
                  Add to Bag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Age Verification Modal */}
      {ageModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleVerifyAgeSubmit}
            className="w-full max-w-md bg-[#121216] border border-zinc-800 rounded-2xl p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400">
                <ShieldCheck className="w-5 h-5" />
                <span className="text-sm font-semibold">Legal Drinking Age Verification</span>
              </div>
              <button type="button" onClick={() => setAgeModalOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Under {settings.jurisdiction} regulations, you must be at least {settings.minimumDrinkingAge} years old to order alcoholic beverages.
            </p>
            {ageError && (
              <div className="p-3 rounded-lg bg-red-950/60 border border-red-800 text-xs text-red-200">
                {ageError}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">Enter Birth Year (YYYY)</label>
              <input
                type="number"
                required
                min={1920}
                max={2026}
                value={birthYearInput}
                onChange={(e) => setBirthYearInput(e.target.value)}
                placeholder="1998"
                className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono focus:outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm cursor-pointer"
            >
              Verify Age & Continue
            </button>
          </form>
        </div>
      )}

      {/* Shopping Bag Drawer */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-[#111115] border-l border-zinc-800 h-full flex flex-col">
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
              <h3 className="text-lg font-display font-semibold text-zinc-100">Your Lounge Order</h3>
              <button type="button" onClick={() => setCartOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {checkoutMsg && (
                <div
                  className={`p-3 rounded-lg border text-xs ${
                    checkoutMsg.type === 'ok'
                      ? 'bg-emerald-950/50 border-emerald-800 text-emerald-200'
                      : 'bg-red-950/50 border-red-800 text-red-200'
                  }`}
                >
                  {checkoutMsg.text}
                </div>
              )}

              {cart.length === 0 ? (
                <div className="py-16 text-center text-sm text-zinc-500">
                  Your bag is empty. Select cocktails, zero-proof pours, or dining plates from the menu.
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.id}
                    className="p-3.5 rounded-xl bg-[#18181D] border border-zinc-800/80 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-100 truncate">{item.name}</div>
                      <div className="text-xs text-zinc-400">
                        {item.kind}{item.alcoholType ? ` · ${item.alcoholType}` : ''} · ₹{item.price.toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, -1)}
                        className="p-1.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-xs w-5 text-center tabular-nums">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(item.id, 1)}
                        className="p-1.5 rounded bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}

              {cart.length > 0 && (
                <div className="space-y-3 pt-4 border-t border-zinc-800">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Promo code (e.g. GOLDEN20)"
                      className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 uppercase font-mono"
                    />
                    <button
                      type="button"
                      onClick={applyPromoCode}
                      className="px-3.5 py-2 rounded-lg border border-zinc-700 text-xs font-medium text-zinc-200 hover:border-amber-500 cursor-pointer"
                    >
                      Apply
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Table / Pickup</label>
                      <select
                        value={checkoutTable}
                        onChange={(e) => setCheckoutTable(e.target.value)}
                        className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
                      >
                        <option value="Counter Pickup">Bar Counter</option>
                        {tables.map((t) => (
                          <option key={t.id} value={`Table ${t.tableNumber}`}>
                            Table {t.tableNumber} ({t.category})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-zinc-400 mb-1">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                        className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
                      >
                        <option value="UPI">UPI</option>
                        <option value="Card">Card</option>
                        <option value="Online Gateway">Online Gateway</option>
                        <option value="Cash">Cash at Table</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-zinc-800 bg-[#0D0D11] space-y-2 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">₹{cartTotals.subtotal.toLocaleString()}</span>
                </div>
                {cartTotals.discount > 0 && (
                  <div className="flex justify-between text-emerald-400">
                    <span>Promo Discount ({appliedDiscountPct}%)</span>
                    <span className="font-mono tabular-nums">-₹{cartTotals.discount.toLocaleString()}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-400">
                  <span>GST (Food {settings.gstFoodPercent}% / Alcohol {settings.gstAlcoholPercent}%)</span>
                  <span className="font-mono tabular-nums">₹{cartTotals.tax.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-base font-semibold text-zinc-100 pt-2 border-t border-zinc-800">
                  <span>Total Payable</span>
                  <span className="font-mono text-amber-400 tabular-nums">₹{cartTotals.total.toLocaleString()}</span>
                </div>
                <button
                  type="button"
                  disabled={submittingOrder}
                  onClick={handleCheckout}
                  className="mt-3 w-full py-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-sm transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submittingOrder ? 'Processing Order...' : firebaseUser ? 'Place Order' : 'Sign In to Checkout'}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customer Account, Orders, Reservations & Notifications Drawer */}
      {accountOpen && firebaseUser && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-lg bg-[#111115] border-l border-zinc-800 h-full flex flex-col">
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-display font-semibold text-zinc-100">
                  {profile?.displayName || 'Member Profile'}
                </h3>
                <div className="text-xs text-amber-400">
                  {profile?.membershipLevel || 'Bronze'} Tier · {profile?.loyaltyPoints || 0} Loyalty Points · Role: {profile?.role}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setAccountOpen(false);
                  }}
                  className="p-2 rounded-lg border border-zinc-800 text-zinc-400 hover:text-red-300 cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => setAccountOpen(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {isStaffOrAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setAccountOpen(false);
                    onEnterAdmin('overview');
                  }}
                  className="w-full py-2.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <LayoutDashboard className="w-4 h-4" />
                  Open 24×7 HIGH Management & POS Dashboard
                </button>
              )}

              {/* Notifications */}
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-300 mb-2">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  Notifications ({unreadNotifs} unread)
                </div>
                {notifications.length === 0 ? (
                  <div className="text-xs text-zinc-500">No alerts right now.</div>
                ) : (
                  <div className="space-y-2 max-h-40 overflow-y-auto">
                    {notifications.slice(0, 8).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => !n.read && markNotificationRead(n.id)}
                        className={`p-3 rounded-lg border text-xs cursor-pointer ${
                          n.read ? 'bg-zinc-950/60 border-zinc-800/70 text-zinc-400' : 'bg-amber-950/20 border-amber-500/40 text-zinc-200'
                        }`}
                      >
                        <div className="font-semibold">{n.title}</div>
                        <div className="mt-0.5 text-zinc-400">{n.message}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Order History */}
              <div>
                <div className="text-xs font-semibold text-zinc-300 mb-2">Recent Orders</div>
                {orders.length === 0 ? (
                  <div className="text-xs text-zinc-500">You have not placed any orders yet.</div>
                ) : (
                  <div className="space-y-2.5">
                    {orders.slice(0, 8).map((o) => (
                      <div key={o.id} className="p-3.5 rounded-xl bg-[#18181D] border border-zinc-800 text-xs">
                        <div className="flex items-center justify-between font-semibold text-zinc-100">
                          <span className="font-mono">{o.orderNumber}</span>
                          <span className="text-amber-400">{o.status}</span>
                        </div>
                        <div className="text-zinc-400 mt-1">{o.itemsSummary}</div>
                        <div className="flex items-center justify-between mt-2 text-zinc-500 font-mono">
                          <span>{o.tableNumber} · {o.paymentMethod}</span>
                          <span className="text-zinc-200">₹{o.total.toLocaleString()}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Reservations */}
              <div>
                <div className="text-xs font-semibold text-zinc-300 mb-2">Your Table Reservations</div>
                {reservations.length === 0 ? (
                  <div className="text-xs text-zinc-500">No table reservations recorded.</div>
                ) : (
                  <div className="space-y-2.5">
                    {reservations.slice(0, 8).map((r) => (
                      <div key={r.id} className="p-3.5 rounded-xl bg-[#18181D] border border-zinc-800 text-xs flex items-center justify-between">
                        <div>
                          <div className="font-semibold text-zinc-100">
                            {r.tableNumber} ({r.tableCategory}) · {r.status}
                          </div>
                          <div className="text-zinc-400 mt-0.5 font-mono">
                            {r.date} at {r.timeSlot} · {r.guests} Guests
                          </div>
                        </div>
                        {r.status === 'Confirmed' && (
                          <button
                            type="button"
                            onClick={() => updateReservationStatus(r.id, 'Cancelled')}
                            className="px-2.5 py-1 rounded border border-red-800 text-red-300 hover:bg-red-950/60 cursor-pointer"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
