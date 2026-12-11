import React, { useState } from 'react';
import {
  LayoutDashboard,
  CreditCard,
  BookOpen,
  Wine,
  UtensilsCrossed,
  CalendarCheck,
  Grid,
  Music,
  Boxes,
  Truck,
  Users,
  HeartHandshake,
  IndianRupee,
  Megaphone,
  BrainCircuit,
  FileBarChart,
  Settings,
  ArrowLeft,
  Menu,
  X,
  Lock,
} from 'lucide-react';
import { AdminModuleKey } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { AdminOverview } from './AdminOverview';
import { PosOrdersView } from './PosOrdersView';
import { MenuOverviewView, BeverageManagerView, FoodManagerView } from './MenuCrudViews';
import {
  ReservationsAdminView,
  TableManagementView,
  EventsManagementView,
  InventoryManagementView,
  SuppliersView,
} from './OperationsViews';
import {
  EmployeesManagementView,
  CustomersCrmView,
  FinanceAccountingView,
  MarketingPromosView,
  ReportsArchiveView,
  VenueSettingsView,
} from './PeopleFinanceViews';
import { AiBusinessIntelligence } from './AiBusinessIntelligence';

interface AdminLayoutProps {
  initialModule?: AdminModuleKey;
  onExitToCustomer: () => void;
  onOpenAuth: () => void;
}

const SIDEBAR_ITEMS: Array<{
  key: AdminModuleKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  minRole: 'PUBLIC_BI' | 'STAFF' | 'MANAGER' | 'SUPER_ADMIN';
}> = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard, minRole: 'STAFF' },
  { key: 'pos', label: 'POS & Orders', icon: CreditCard, minRole: 'STAFF' },
  { key: 'menu', label: 'Menu Management', icon: BookOpen, minRole: 'MANAGER' },
  { key: 'beverages', label: 'Beverage Management', icon: Wine, minRole: 'MANAGER' },
  { key: 'food', label: 'Food Management', icon: UtensilsCrossed, minRole: 'MANAGER' },
  { key: 'reservations', label: 'Reservations', icon: CalendarCheck, minRole: 'STAFF' },
  { key: 'tables', label: 'Table Management', icon: Grid, minRole: 'STAFF' },
  { key: 'events', label: 'Events', icon: Music, minRole: 'MANAGER' },
  { key: 'inventory', label: 'Inventory', icon: Boxes, minRole: 'STAFF' },
  { key: 'suppliers', label: 'Suppliers', icon: Truck, minRole: 'MANAGER' },
  { key: 'employees', label: 'Employees', icon: Users, minRole: 'MANAGER' },
  { key: 'customers', label: 'Customers', icon: HeartHandshake, minRole: 'MANAGER' },
  { key: 'finance', label: 'Finance', icon: IndianRupee, minRole: 'MANAGER' },
  { key: 'marketing', label: 'Marketing', icon: Megaphone, minRole: 'MANAGER' },
  { key: 'ai-bi', label: 'AI Business Intelligence', icon: BrainCircuit, minRole: 'PUBLIC_BI' },
  { key: 'reports', label: 'Reports', icon: FileBarChart, minRole: 'MANAGER' },
  { key: 'settings', label: 'Settings', icon: Settings, minRole: 'SUPER_ADMIN' },
];

export const AdminLayout: React.FC<AdminLayoutProps> = ({
  initialModule = 'overview',
  onExitToCustomer,
  onOpenAuth,
}) => {
  const { firebaseUser, profile } = useAuth();
  const [activeModule, setActiveModule] = useState<AdminModuleKey>(initialModule);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const role = profile?.role || 'CUSTOMER';

  const canAccess = (minRole: (typeof SIDEBAR_ITEMS)[number]['minRole']): boolean => {
    if (minRole === 'PUBLIC_BI') return true;
    if (role === 'SUPER_ADMIN') return true;
    if (role === 'MANAGER') return minRole !== 'SUPER_ADMIN';
    if (role === 'STAFF') return minRole === 'STAFF';
    return false;
  };

  const activeItem = SIDEBAR_ITEMS.find((i) => i.key === activeModule) || SIDEBAR_ITEMS[0];
  const hasAccessToActive = canAccess(activeItem.minRole);

  const renderModule = () => {
    if (!hasAccessToActive) {
      return (
        <div className="max-w-lg mx-auto my-16 bg-[#121216] border border-zinc-800 rounded-2xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5 text-amber-400" />
          </div>
          <h2 className="font-display text-xl font-semibold text-zinc-100">
            Protected Operations Module ({activeItem.label})
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            {firebaseUser
              ? `Your current role (${role}) does not include ${activeItem.minRole} privileges. You can use AI Business Intelligence or return to the Customer Lounge.`
              : 'Sign in with an authorized Staff, Manager, or Super Admin account to access internal hospitality operations.'}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            {!firebaseUser && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer"
              >
                Sign In
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveModule('ai-bi')}
              className="px-4 py-2 rounded-lg bg-purple-600/20 border border-purple-500/40 text-purple-200 font-semibold text-xs cursor-pointer"
            >
              Open AI Business Intelligence
            </button>
            <button
              type="button"
              onClick={onExitToCustomer}
              className="px-4 py-2 rounded-lg border border-zinc-700 text-zinc-300 text-xs cursor-pointer"
            >
              Return to Lounge
            </button>
          </div>
        </div>
      );
    }

    switch (activeModule) {
      case 'overview':
        return <AdminOverview onNavigate={setActiveModule} />;
      case 'pos':
        return <PosOrdersView />;
      case 'menu':
        return <MenuOverviewView onNavigate={setActiveModule} />;
      case 'beverages':
        return <BeverageManagerView />;
      case 'food':
        return <FoodManagerView />;
      case 'reservations':
        return <ReservationsAdminView />;
      case 'tables':
        return <TableManagementView />;
      case 'events':
        return <EventsManagementView />;
      case 'inventory':
        return <InventoryManagementView />;
      case 'suppliers':
        return <SuppliersView />;
      case 'employees':
        return <EmployeesManagementView />;
      case 'customers':
        return <CustomersCrmView />;
      case 'finance':
        return <FinanceAccountingView />;
      case 'marketing':
        return <MarketingPromosView />;
      case 'ai-bi':
        return <AiBusinessIntelligence />;
      case 'reports':
        return <ReportsArchiveView />;
      case 'settings':
        return <VenueSettingsView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-zinc-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#0D0D11] border-r border-zinc-800/80 h-screen sticky top-0">
        <div className="h-16 px-5 border-b border-zinc-800/80 flex items-center justify-between">
          <span className="font-display text-lg font-bold text-amber-400">24×7 HIGH</span>
          <span className="text-[11px] font-mono text-zinc-400">{role}</span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.key;
            const unlocked = canAccess(item.minRole);
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveModule(item.key)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900/60'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`w-4 h-4 shrink-0 ${item.key === 'ai-bi' ? 'text-purple-400' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {!unlocked && <Lock className="w-3 h-3 text-zinc-600 shrink-0" />}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-zinc-800/80">
          <button
            type="button"
            onClick={onExitToCustomer}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-zinc-800 hover:border-amber-500/50 text-xs font-medium text-zinc-300 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Customer Lounge View
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Breadcrumb Bar */}
        <header className="h-16 px-4 sm:px-8 border-b border-zinc-800/80 bg-[#09090B]/95 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-zinc-800 text-zinc-300 cursor-pointer"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-zinc-400 truncate">
              <span>24×7 HIGH Operations</span>
              <span className="mx-2">/</span>
              <span className="text-zinc-100 font-medium">{activeItem.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExitToCustomer}
              className="lg:hidden px-3 py-1.5 rounded-lg border border-zinc-800 text-xs text-zinc-300 cursor-pointer"
            >
              Lounge
            </button>
            {!firebaseUser ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            ) : (
              <div className="text-xs text-zinc-300 font-medium truncate max-w-[160px]">
                {profile?.displayName}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">
          {renderModule()}
        </main>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm lg:hidden flex">
          <div className="w-72 bg-[#0D0D11] border-r border-zinc-800 h-full flex flex-col">
            <div className="h-16 px-4 border-b border-zinc-800 flex items-center justify-between">
              <span className="font-display text-lg font-bold text-amber-400">24×7 HIGH</span>
              <button type="button" onClick={() => setMobileMenuOpen(false)} className="text-zinc-400 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {SIDEBAR_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setActiveModule(item.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium cursor-pointer ${
                      active ? 'bg-amber-500/15 text-amber-300' : 'text-zinc-400'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </div>
  );
};
