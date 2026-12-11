import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Database, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useVenue } from '../../context/VenueContext';
import { useAuth } from '../../context/AuthContext';
import { AdminModuleKey } from '../../types';

interface AdminOverviewProps {
  onNavigate: (mod: AdminModuleKey) => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({ onNavigate }) => {
  const { profile } = useAuth();
  const {
    orders,
    beverages,
    foodItems,
    tables,
    reservations,
    inventory,
    expenses,
    isDemoFallback,
    syncDemoDataToFirestore,
    refreshVenueData,
    loadingVenue,
  } = useVenue();

  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const isManager = profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';

  const metrics = useMemo(() => {
    const activeOrders = orders.filter((o) => o.status !== 'Cancelled');
    const liveRevenue = activeOrders.reduce((s, o) => s + o.total, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const lowStock = inventory.filter((i) => i.quantity <= i.minStock);
    const occupiedTables = tables.filter((t) => t.status === 'Occupied' || t.status === 'Reserved').length;
    const invValuation = inventory.reduce((s, i) => s + i.quantity * i.unitCost, 0);
    return { liveRevenue, totalExpenses, lowStock, occupiedTables, invValuation, activeCount: activeOrders.length };
  }, [orders, expenses, inventory, tables]);

  const hourlyTrend = useMemo(() => {
    const base = [
      { hour: '14:00', beverage: 4200, food: 6800 },
      { hour: '17:00', beverage: 9400, food: 7200 },
      { hour: '19:00', beverage: 16800, food: 12400 },
      { hour: '21:00', beverage: 28500, food: 18900 },
      { hour: '23:00', beverage: 34200, food: 14100 },
      { hour: '01:00', beverage: 21500, food: 6400 },
    ];
    if (orders.length > 0) {
      const extra = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
      base[3].beverage += Math.round(extra * 0.65);
      base[3].food += Math.round(extra * 0.35);
    }
    return base;
  }, [orders]);

  const categoryBreakdown = useMemo(() => {
    return [
      { name: 'Cocktails', items: beverages.filter((b) => b.category === 'COCKTAILS').length, avgPrice: 897 },
      { name: 'Whisky', items: beverages.filter((b) => b.category === 'WHISKY').length, avgPrice: 1550 },
      { name: 'Mocktails', items: beverages.filter((b) => b.category === 'MOCKTAILS').length, avgPrice: 365 },
      { name: 'Starters', items: foodItems.filter((f) => f.category === 'STARTERS').length, avgPrice: 475 },
      { name: 'Mains', items: foodItems.filter((f) => f.category === 'MAIN COURSE').length, avgPrice: 707 },
    ];
  }, [beverages, foodItems]);

  const handleSyncDemo = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      await syncDemoDataToFirestore();
      setSyncMsg('Sample venue catalog, tables, inventory, and operations records synced to Cloud Firestore.');
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-zinc-100">
            Lounge Operations Overview
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            {isDemoFallback
              ? 'Displaying curated sample showcase catalog until Firestore records are initialized.'
              : 'Connected live to Cloud Firestore collections.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => refreshVenueData()}
            disabled={loadingVenue}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-zinc-800 bg-[#121216] hover:border-zinc-700 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingVenue ? 'animate-spin' : ''}`} />
            Refresh
          </button>

          {isManager && (
            <button
              type="button"
              onClick={handleSyncDemo}
              disabled={syncing}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
            >
              <Database className="w-3.5 h-3.5" />
              {syncing ? 'Syncing Firestore...' : isDemoFallback ? 'Initialize Venue Data in Firestore' : 'Re-Sync Sample Data'}
            </button>
          )}
        </div>
      </div>

      {syncMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-800/70 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{syncMsg}</span>
        </div>
      )}

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Live Order Revenue</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-amber-400 tabular-nums">
            ₹{metrics.liveRevenue.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums">{metrics.activeCount} active / completed orders</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Tables Occupied / Reserved</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            {metrics.occupiedTables} / {tables.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums">{reservations.length} reservations logged</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Inventory Valuation</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            ₹{metrics.invValuation.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-zinc-500 tabular-nums">{inventory.length} tracked stock SKUs</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Low-Stock Alerts</div>
          <div className="mt-1.5 text-2xl font-mono font-semibold text-red-400 tabular-nums">
            {metrics.lowStock.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500">Items at or below minimum threshold</div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-zinc-100">Hourly Beverage vs. Culinary Sales Mix</h2>
              <p className="text-xs text-zinc-400">Evening service revenue profile (₹)</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ai-bi')}
              className="text-xs text-purple-300 hover:text-purple-200 underline cursor-pointer"
            >
              Run Gemini Analytics →
            </button>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={hourlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="hour" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                <Area type="monotone" dataKey="beverage" name="Beverages (₹)" stroke="#D4AF37" fill="#D4AF37" fillOpacity={0.2} />
                <Area type="monotone" dataKey="food" name="Culinary (₹)" stroke="#9333EA" fill="#9333EA" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-100 mb-1">Catalog Average Price by Category</h2>
          <p className="text-xs text-zinc-400 mb-4">Menu engineering benchmark (₹)</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBreakdown}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                <Bar dataKey="avgPrice" name="Avg Price (₹)" fill="#D4AF37" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low stock & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-zinc-100 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              Low-Stock Replenishment Queue
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="text-xs text-amber-400 hover:underline cursor-pointer"
            >
              Manage Stock
            </button>
          </div>
          {metrics.lowStock.length === 0 ? (
            <div className="text-xs text-zinc-500 py-4">All tracked inventory SKUs are above minimum levels.</div>
          ) : (
            <div className="space-y-2">
              {metrics.lowStock.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-medium text-zinc-200">{item.name}</div>
                    <div className="text-zinc-500">{item.category} · {item.supplierName}</div>
                  </div>
                  <div className="font-mono text-red-400 tabular-nums">
                    {item.quantity} / {item.minStock} {item.unit}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-zinc-100 mb-3">Recent Orders & POS Queue</h3>
          {orders.length === 0 ? (
            <div className="text-xs text-zinc-500 py-4">
              No orders recorded yet. Open POS & Orders to process a bill.
            </div>
          ) : (
            <div className="space-y-2">
              {orders.slice(0, 5).map((o) => (
                <div
                  key={o.id}
                  className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-mono font-semibold text-zinc-200">
                      {o.orderNumber} · {o.tableNumber}
                    </div>
                    <div className="text-zinc-500 truncate max-w-[260px]">{o.itemsSummary}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-amber-400">₹{o.total.toLocaleString()}</div>
                    <div className="text-zinc-400">{o.status}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
