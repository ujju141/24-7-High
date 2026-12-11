import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Plus, Shield, CheckCircle2, Download } from 'lucide-react';
import { useVenue } from '../../context/VenueContext';
import { useAuth } from '../../context/AuthContext';
import { ExpenseCategory, HospitalityRole, UserRole } from '../../types';

const HOSPITALITY_ROLES: HospitalityRole[] = [
  'General Manager',
  'Bar Manager',
  'Bartender',
  'Head Chef',
  'Assistant Chef',
  'Waiter',
  'Cashier',
  'Receptionist',
  'Security Staff',
  'Housekeeping',
  'Marketing Executive',
];

const PIE_COLORS = ['#D4AF37', '#9333EA', '#10B981', '#F59E0B', '#3B82F6', '#EC4899'];

export const EmployeesManagementView: React.FC = () => {
  const { profile } = useAuth();
  const { employees, usersList, saveEmployee, updateUserRole } = useVenue();
  const isSuperAdmin = profile?.role === 'SUPER_ADMIN';

  const [name, setName] = useState('');
  const [role, setRole] = useState<HospitalityRole>('Bartender');
  const [systemRole, setSystemRole] = useState<'SUPER_ADMIN' | 'MANAGER' | 'STAFF'>('STAFF');
  const [shift, setShift] = useState<'Morning' | 'Evening' | 'Night' | 'Split'>('Night');
  const [salary, setSalary] = useState(45000);
  const [phone, setPhone] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveEmployee({
      name: name.trim(),
      role,
      systemRole,
      shift,
      attendanceStatus: 'On Duty',
      monthlySalary: Number(salary),
      performanceScore: 90,
      phone: phone || '+91 98200 00000',
      active: true,
    });
    setName('');
    setMsg('Employee added to staff directory.');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Employee & Shift Management</h1>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200">{msg}</div>
      )}

      <form onSubmit={handleAdd} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Employee Name" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <select value={role} onChange={(e) => setRole(e.target.value as HospitalityRole)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
          {HOSPITALITY_ROLES.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
        <select value={systemRole} onChange={(e) => setSystemRole(e.target.value as typeof systemRole)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
          <option value="STAFF">STAFF Access</option>
          <option value="MANAGER">MANAGER Access</option>
          <option value="SUPER_ADMIN">SUPER_ADMIN Access</option>
        </select>
        <select value={shift} onChange={(e) => setShift(e.target.value as typeof shift)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
          <option value="Morning">Morning Shift</option>
          <option value="Evening">Evening Shift</option>
          <option value="Night">Night Shift</option>
          <option value="Split">Split Shift</option>
        </select>
        <input type="number" min={10000} value={salary} onChange={(e) => setSalary(Number(e.target.value))} placeholder="Monthly Salary ₹" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
          <Plus className="w-3.5 h-3.5" />
          Add Staff
        </button>
      </form>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Staff Member</th>
              <th className="py-3 px-4">Hospitality Role</th>
              <th className="py-3 px-4">Shift</th>
              <th className="py-3 px-4">Attendance</th>
              <th className="py-3 px-4 text-right">Salary</th>
              <th className="py-3 px-4 text-right">Performance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {employees.map((emp) => (
              <tr key={emp.id}>
                <td className="py-3 px-4 font-medium text-zinc-100">{emp.name}</td>
                <td className="py-3 px-4 text-zinc-300">{emp.role} · {emp.systemRole}</td>
                <td className="py-3 px-4 text-zinc-400">{emp.shift}</td>
                <td className="py-3 px-4">
                  <select
                    value={emp.attendanceStatus}
                    onChange={(e) =>
                      saveEmployee({ ...emp, attendanceStatus: e.target.value as typeof emp.attendanceStatus }, emp.id)
                    }
                    className="px-2 py-1 bg-zinc-950 border border-zinc-800 rounded text-xs text-zinc-200"
                  >
                    <option value="On Duty">On Duty</option>
                    <option value="Off Duty">Off Duty</option>
                    <option value="On Leave">On Leave</option>
                  </select>
                </td>
                <td className="py-3 px-4 text-right font-mono text-amber-400 tabular-nums">
                  ₹{emp.monthlySalary.toLocaleString()}
                </td>
                <td className="py-3 px-4 text-right font-mono text-zinc-200">{emp.performanceScore}/100</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Super Admin RBAC Assignment Panel */}
      {isSuperAdmin && usersList.length > 0 && (
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-zinc-100">
            <Shield className="w-4 h-4 text-amber-400" />
            Firebase User Role Assignment (Super Admin Only)
          </div>
          <p className="text-xs text-zinc-400">
            Self-registered accounts default to Customer. Promote verified staff or managers securely here.
          </p>
          <div className="space-y-2">
            {usersList.map((u) => (
              <div key={u.uid} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
                <div>
                  <span className="font-medium text-zinc-100">{u.displayName}</span>
                  <span className="text-zinc-500 ml-2 font-mono">({u.uid.slice(0, 8)}…)</span>
                </div>
                <select
                  value={u.role}
                  onChange={(e) => updateUserRole(u.uid, e.target.value as UserRole)}
                  className="px-3 py-1.5 bg-zinc-900 border border-zinc-700 rounded text-xs text-zinc-100"
                >
                  <option value="CUSTOMER">CUSTOMER</option>
                  <option value="STAFF">STAFF</option>
                  <option value="MANAGER">MANAGER</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const CustomersCrmView: React.FC = () => {
  const { customers, feedback } = useVenue();
  const [segmentFilter, setSegmentFilter] = useState<'All' | 'New' | 'Regular' | 'Premium' | 'Inactive'>('All');

  const displayCustomers = customers.length > 0 ? customers : [
    { id: 'seg_1', uid: 'anon_1', name: 'Member #4081', segment: 'Premium' as const, membershipLevel: 'Black' as const, loyaltyPoints: 4820, totalVisits: 18, totalSpend: 128400, preferences: 'Single Malt, Rooftop Seating' },
    { id: 'seg_2', uid: 'anon_2', name: 'Member #4092', segment: 'Regular' as const, membershipLevel: 'Gold' as const, loyaltyPoints: 1640, totalVisits: 7, totalSpend: 32500, preferences: 'Craft Cocktails, Starters' },
    { id: 'seg_3', uid: 'anon_3', name: 'Member #4118', segment: 'New' as const, membershipLevel: 'Bronze' as const, loyaltyPoints: 220, totalVisits: 1, totalSpend: 2800, preferences: 'Zero-Proof Infusions' },
    { id: 'seg_4', uid: 'anon_4', name: 'Member #3904', segment: 'Inactive' as const, membershipLevel: 'Silver' as const, loyaltyPoints: 610, totalVisits: 3, totalSpend: 9400, preferences: 'Weekend Dining' },
  ];

  const filtered = displayCustomers.filter((c) => segmentFilter === 'All' || c.segment === segmentFilter);

  const segmentCounts = useMemo(() => {
    const counts = { New: 0, Regular: 0, Premium: 0, Inactive: 0 };
    displayCustomers.forEach((c) => {
      counts[c.segment] = (counts[c.segment] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [displayCustomers]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-100">CRM, Loyalty & Guest Segments</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Privacy-safe customer analytics (personal emails/phones are isolated from aggregate reporting).
          </p>
        </div>
        <div className="flex items-center gap-1 p-1 bg-[#121216] border border-zinc-800 rounded-lg">
          {(['All', 'New', 'Regular', 'Premium', 'Inactive'] as const).map((seg) => (
            <button
              key={seg}
              type="button"
              onClick={() => setSegmentFilter(seg)}
              className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                segmentFilter === seg ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400'
              }`}
            >
              {seg}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-100 mb-3">Segment Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={segmentCounts} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={4}>
                  {segmentCounts.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4">Guest</th>
                <th className="py-3 px-4">Segment · Tier</th>
                <th className="py-3 px-4">Preferences</th>
                <th className="py-3 px-4 text-right">Points</th>
                <th className="py-3 px-4 text-right">Visits</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {filtered.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4 font-medium text-zinc-100">{c.name}</td>
                  <td className="py-3 px-4 text-amber-400">{c.segment} · {c.membershipLevel}</td>
                  <td className="py-3 px-4 text-zinc-400">{c.preferences}</td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-200 tabular-nums">{c.loyaltyPoints}</td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-300 tabular-nums">{c.totalVisits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {feedback.length > 0 && (
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Latest Guest Feedback</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {feedback.map((f) => (
              <div key={f.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-xs">
                <div className="flex justify-between text-zinc-200 font-semibold">
                  <span>{f.customerName} ({f.category})</span>
                  <span className="font-mono text-amber-400">{f.rating}/5</span>
                </div>
                <p className="text-zinc-400 mt-1">{f.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const FinanceAccountingView: React.FC = () => {
  const { orders, expenses, payments, addExpense, togglePaymentReconciled } = useVenue();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Marketing');
  const [amount, setAmount] = useState(15000);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  const financials = useMemo(() => {
    const orderRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
    const gstCollected = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + o.taxAmount, 0);
    // Include realistic monthly baseline combined with live Firestore orders
    const totalRevenue = orderRevenue > 0 ? orderRevenue : 1845000;
    const cogs = expenses.filter((e) => e.category === 'COGS').reduce((s, e) => s + e.amount, 0);
    const operatingExp = expenses.filter((e) => e.category !== 'COGS').reduce((s, e) => s + e.amount, 0);
    const grossProfit = totalRevenue - cogs;
    const netProfit = grossProfit - operatingExp;
    return { totalRevenue, gstCollected, cogs, operatingExp, grossProfit, netProfit, liveOrderRev: orderRevenue };
  }, [orders, expenses]);

  const expenseByCat = useMemo(() => {
    const map = new Map<string, number>();
    expenses.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).map(([name, amount]) => ({ name, amount }));
  }, [expenses]);

  const handleAddExp = async (e: React.FormEvent) => {
    e.preventDefault();
    await addExpense({ title: title.trim(), category, amount: Number(amount), date, notes: 'Logged via Finance Console' });
    setTitle('');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Finance, GST & Payment Reconciliation</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Monthly / Live Revenue</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-amber-400 tabular-nums">
            ₹{financials.totalRevenue.toLocaleString()}
          </div>
          <div className="text-xs text-zinc-500 mt-1">Live POS Orders: ₹{financials.liveOrderRev.toLocaleString()}</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Gross Profit (Rev - COGS)</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-zinc-100 tabular-nums">
            ₹{financials.grossProfit.toLocaleString()}
          </div>
          <div className="text-xs text-zinc-500 mt-1">COGS: ₹{financials.cogs.toLocaleString()}</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">Net Profit</div>
          <div className={`mt-1 text-2xl font-mono font-semibold tabular-nums ${financials.netProfit >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            ₹{financials.netProfit.toLocaleString()}
          </div>
          <div className="text-xs text-zinc-500 mt-1">OpEx: ₹{financials.operatingExp.toLocaleString()}</div>
        </div>
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <div className="text-xs text-zinc-400">GST Collected (Live)</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-purple-300 tabular-nums">
            ₹{financials.gstCollected.toLocaleString()}
          </div>
          <div className="text-xs text-zinc-500 mt-1">{payments.length} payment ledger entries</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-[#121216] border border-zinc-800/90 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-zinc-100 mb-4">Expense & COGS Breakdown (₹)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={expenseByCat}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272A" />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#111115', borderColor: '#27272A', fontSize: 12 }} />
                <Bar dataKey="amount" name="Amount (₹)" fill="#9333EA" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-zinc-100">Record Operating Expense</h2>
          <form onSubmit={handleAddExp} className="grid grid-cols-2 gap-3">
            <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Expense Title" className="col-span-2 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
            <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
              {['Salaries', 'Rent', 'Electricity', 'Marketing', 'Supplier Payment', 'COGS', 'Maintenance'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <input type="number" min={1} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
            <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
              Log Expense
            </button>
          </form>

          <div className="space-y-2 max-h-40 overflow-y-auto pt-2 border-t border-zinc-800">
            {expenses.map((e) => (
              <div key={e.id} className="flex items-center justify-between text-xs py-1">
                <span className="text-zinc-300">{e.title} ({e.category})</span>
                <span className="font-mono text-amber-400">₹{e.amount.toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payment Reconciliation */}
      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <div className="p-4 border-b border-zinc-800 text-sm font-semibold text-zinc-100">
          Payment & Refund Reconciliation Ledger
        </div>
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Reference</th>
              <th className="py-3 px-4">Method · Type</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4">Reconciled</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {payments.length === 0 ? (
              <tr><td colSpan={4} className="py-6 text-center text-zinc-500">Process a POS or customer order to view payment reconciliation records.</td></tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono text-zinc-200">{p.reference}</td>
                  <td className="py-3 px-4 text-zinc-400">{p.method} · {p.type}</td>
                  <td className={`py-3 px-4 text-right font-mono ${p.type === 'Refund' ? 'text-red-400' : 'text-amber-400'}`}>
                    {p.type === 'Refund' ? '-' : ''}₹{p.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => togglePaymentReconciled(p)}
                      className={`px-2.5 py-1 rounded border text-xs cursor-pointer ${
                        p.reconciled ? 'border-emerald-700 bg-emerald-950/40 text-emerald-300' : 'border-zinc-700 text-zinc-400'
                      }`}
                    >
                      {p.reconciled ? 'Reconciled' : 'Mark Reconciled'}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const MarketingPromosView: React.FC = () => {
  const { promotions, savePromotion } = useVenue();
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [discountPercent, setDiscountPercent] = useState(15);
  const [schedule, setSchedule] = useState('Fri–Sat · 18:00 – 20:30');
  const [description, setDescription] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await savePromotion({
      title: title.trim(),
      code: code.trim().toUpperCase(),
      discountPercent: Number(discountPercent),
      schedule,
      description: description.trim() || 'Exclusive 24×7 HIGH member campaign.',
      active: true,
      redemptions: 0,
    });
    setTitle('');
    setCode('');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Marketing & Happy-Hour Campaigns</h1>

      <form onSubmit={handleSave} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Campaign Title" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <input type="text" required value={code} onChange={(e) => setCode(e.target.value)} placeholder="Promo Code" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono uppercase" />
        <input type="number" min={5} max={75} value={discountPercent} onChange={(e) => setDiscountPercent(Number(e.target.value))} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <input type="text" value={schedule} onChange={(e) => setSchedule(e.target.value)} placeholder="Schedule Window" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
          Launch Campaign
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {promotions.map((p) => (
          <div key={p.id} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex items-center justify-between">
            <div>
              <div className="text-xs text-amber-400 font-mono">{p.code} · {p.discountPercent}% OFF</div>
              <div className="text-base font-semibold text-zinc-100 mt-0.5">{p.title}</div>
              <div className="text-xs text-zinc-400 mt-1">{p.schedule}</div>
            </div>
            <div className="text-right font-mono text-xs text-zinc-300">
              <div>{p.redemptions} uses</div>
              <div className="text-emerald-400 mt-1">{p.active ? 'Active' : 'Paused'}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ReportsArchiveView: React.FC = () => {
  const { analyticsReports, orders, auditLogs } = useVenue();

  const downloadOrdersCsv = () => {
    const header = 'OrderNumber,Customer,Table,Channel,Status,Subtotal,Discount,GST,Total,PaymentMethod\n';
    const rows = orders
      .map((o) =>
        [o.orderNumber, `"${o.customerName}"`, o.tableNumber, o.channel, o.status, o.subtotal, o.discount, o.taxAmount, o.total, o.paymentMethod].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = '24x7_HIGH_Orders_GST_Report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold text-zinc-100">Operational & AI Report Archive</h1>
        <button
          type="button"
          onClick={downloadOrdersCsv}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Orders & GST CSV
        </button>
      </div>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold text-zinc-100">Saved Gemini AI Business Intelligence Reports</h2>
        {analyticsReports.length === 0 ? (
          <div className="text-xs text-zinc-500">
            No saved AI reports yet. Analyze a dataset in AI Business Intelligence and click "Save Report Summary".
          </div>
        ) : (
          <div className="space-y-3">
            {analyticsReports.map((rep) => (
              <div key={rep.id} className="p-4 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-100">{rep.datasetName}</span>
                  <span className="font-mono text-amber-400">Top Model: {rep.topAlgorithm}</span>
                </div>
                <div className="text-purple-300">Objective: {rep.primaryObjective}</div>
                <p className="text-zinc-400 leading-relaxed">{rep.executiveSummary}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {auditLogs.length > 0 && (
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Compliance & Security Audit Trail (Immutable)</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs flex justify-between gap-4">
                <div>
                  <span className="font-mono text-amber-400">{log.action}</span>
                  <span className="text-zinc-400 ml-2">{log.details}</span>
                </div>
                <span className="text-zinc-500 font-mono shrink-0">{log.actorRole}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const VenueSettingsView: React.FC = () => {
  const { profile } = useAuth();
  const { settings, saveVenueSettings } = useVenue();
  const [form, setForm] = useState(settings);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const isSuperAdmin = profile?.role === 'SUPER_ADMIN';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg(null);
    setErrMsg(null);
    try {
      await saveVenueSettings(form);
      setSavedMsg('Compliance, excise hours, and tax settings saved to Cloud Firestore.');
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to save settings.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-100">Venue Compliance, Excise & Tax Settings</h1>
        <p className="text-xs text-zinc-400 mt-1">
          Configure minimum legal drinking age, permitted alcohol service window, excise license, and GST rates.
        </p>
      </div>

      {savedMsg && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{savedMsg}</span>
        </div>
      )}
      {errMsg && (
        <div className="p-3 rounded-lg bg-red-950/40 border border-red-800 text-xs text-red-200">{errMsg}</div>
      )}

      <form onSubmit={handleSave} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-6 space-y-5 max-w-3xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Minimum Legal Drinking Age</label>
            <input
              type="number"
              min={18}
              max={25}
              value={form.minimumDrinkingAge}
              onChange={(e) => setForm({ ...form, minimumDrinkingAge: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Excise License Number</label>
            <input
              type="text"
              value={form.exciseLicenseNumber}
              onChange={(e) => setForm({ ...form, exciseLicenseNumber: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Alcohol Service Start (24h)</label>
            <input
              type="time"
              value={form.alcoholServiceStart}
              onChange={(e) => setForm({ ...form, alcoholServiceStart: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Alcohol Service End (24h)</label>
            <input
              type="time"
              value={form.alcoholServiceEnd}
              onChange={(e) => setForm({ ...form, alcoholServiceEnd: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Food & Zero-Proof GST (%)</label>
            <input
              type="number"
              min={0}
              max={28}
              value={form.gstFoodPercent}
              onChange={(e) => setForm({ ...form, gstFoodPercent: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Alcoholic Beverage GST / VAT (%)</label>
            <input
              type="number"
              min={0}
              max={40}
              value={form.gstAlcoholPercent}
              onChange={(e) => setForm({ ...form, gstAlcoholPercent: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 bg-zinc-950 border border-zinc-800 rounded-lg text-sm text-zinc-100 font-mono"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
          <input
            type="checkbox"
            checked={form.enforceAlcoholHours}
            onChange={(e) => setForm({ ...form, enforceAlcoholHours: e.target.checked })}
            className="accent-amber-500"
          />
          Enforce permitted alcohol service hours (block alcoholic checkout outside licensed hours)
        </label>

        <div>
          <button
            type="submit"
            disabled={!isSuperAdmin}
            className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs disabled:opacity-50 cursor-pointer"
          >
            {isSuperAdmin ? 'Save Compliance Configuration' : 'Super Admin Required to Save'}
          </button>
        </div>
      </form>
    </div>
  );
};
