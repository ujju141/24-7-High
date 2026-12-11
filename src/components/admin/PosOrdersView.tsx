import React, { useMemo, useState } from 'react';
import { Plus, Minus, Trash2, Printer, Search, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useVenue } from '../../context/VenueContext';
import { useAuth } from '../../context/AuthContext';
import { CartItem, OrderRecord, OrderStatus, PaymentMethod } from '../../types';

const STATUS_FLOW: OrderStatus[] = ['Placed', 'Confirmed', 'Preparing', 'Ready', 'Served', 'Completed'];

export const PosOrdersView: React.FC = () => {
  const { profile } = useAuth();
  const {
    beverages,
    foodItems,
    tables,
    orders,
    settings,
    isAlcoholServiceActiveNow,
    placeOrder,
    updateOrderStatus,
    cancelOrderWithRefund,
  } = useVenue();

  const [catalogFilter, setCatalogFilter] = useState<'all' | 'beverages' | 'food'>('all');
  const [search, setSearch] = useState('');
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [guestName, setGuestName] = useState('Walk-In Guest');
  const [tableNo, setTableNo] = useState(tables[0]?.tableNumber || 'R-01');
  const [discountPct, setDiscountPct] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Card');
  const [posStatus, setPosStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);

  const isManager = profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';
  const alcoholStatus = isAlcoholServiceActiveNow();

  const combinedCatalog = useMemo(() => {
    const bevList = beverages.map((b) => ({
      id: b.id,
      name: b.name,
      kind: 'Beverage' as const,
      alcoholType: b.alcoholType,
      price: b.price,
      tag: `${b.category} · ${b.size}`,
      available: b.available && b.stockQuantity > 0,
    }));
    const foodList = foodItems.map((f) => ({
      id: f.id,
      name: f.name,
      kind: 'Food' as const,
      alcoholType: undefined,
      price: f.price,
      tag: `${f.category} · ${f.dietary}`,
      available: f.available && f.stockQuantity > 0,
    }));

    const base = catalogFilter === 'beverages' ? bevList : catalogFilter === 'food' ? foodList : [...bevList, ...foodList];
    if (!search.trim()) return base;
    const q = search.toLowerCase();
    return base.filter((i) => i.name.toLowerCase().includes(q) || i.tag.toLowerCase().includes(q));
  }, [beverages, foodItems, catalogFilter, search]);

  const addPosItem = (item: (typeof combinedCatalog)[number]) => {
    if (!item.available) return;
    if (item.alcoholType === 'Alcoholic' && !alcoholStatus.allowed) {
      setPosStatus({ type: 'err', text: alcoholStatus.reason });
      return;
    }
    setPosCart((prev) => {
      const idx = prev.findIndex((c) => c.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [
        ...prev,
        {
          id: item.id,
          name: item.name,
          kind: item.kind,
          alcoholType: item.alcoholType,
          price: item.price,
          quantity: 1,
        },
      ];
    });
  };

  const totals = useMemo(() => {
    const subtotal = posCart.reduce((s, c) => s + c.price * c.quantity, 0);
    const discount = Math.round((subtotal * discountPct) / 100);
    const alcSub = posCart.filter((c) => c.alcoholType === 'Alcoholic').reduce((s, c) => s + c.price * c.quantity, 0);
    const nonAlcSub = subtotal - alcSub;
    const ratio = subtotal > 0 ? (subtotal - discount) / subtotal : 1;
    const tax = Math.round(alcSub * ratio * (settings.gstAlcoholPercent / 100) + nonAlcSub * ratio * (settings.gstFoodPercent / 100));
    return { subtotal, discount, tax, total: Math.max(0, subtotal - discount + tax) };
  }, [posCart, discountPct, settings]);

  const handleSubmitPosOrder = async () => {
    setPosStatus(null);
    if (posCart.length === 0) return;
    setSubmitting(true);
    try {
      const created = await placeOrder({
        customerName: guestName,
        tableNumber: `Table ${tableNo}`,
        channel: 'POS',
        paymentMethod: payMethod,
        discountPercent: discountPct,
        items: posCart,
      });
      setPosCart([]);
      setDiscountPct(0);
      setInvoiceOrder(created);
      setPosStatus({ type: 'ok', text: `POS Order ${created.orderNumber} billed & synced (₹${created.total.toLocaleString()}).` });
    } catch (err) {
      setPosStatus({ type: 'err', text: err instanceof Error ? err.message : 'POS billing failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextStep = async (order: OrderRecord) => {
    const idx = STATUS_FLOW.indexOf(order.status);
    if (idx < 0 || idx >= STATUS_FLOW.length - 1) return;
    const next = STATUS_FLOW[idx + 1];
    try {
      await updateOrderStatus(order, next);
      setPosStatus({
        type: 'ok',
        text: `Order ${order.orderNumber} moved to ${next}${next === 'Completed' ? ' (Inventory automatically deducted)' : ''}.`,
      });
    } catch (err) {
      setPosStatus({ type: 'err', text: err instanceof Error ? err.message : 'Failed updating order.' });
    }
  };

  const handleCancelRefund = async (order: OrderRecord) => {
    try {
      await cancelOrderWithRefund(order, 'Authorized POS cancellation');
      setPosStatus({ type: 'ok', text: `Order ${order.orderNumber} cancelled and refund logged in payments.` });
    } catch (err) {
      setPosStatus({ type: 'err', text: err instanceof Error ? err.message : 'Authorization denied.' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-100">POS Terminal & Live Order Kitchen</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Placed → Confirmed → Preparing → Ready → Served → Completed (Auto Stock Deduction)
          </p>
        </div>
        <div className="text-xs font-mono text-zinc-400">
          GST: Food {settings.gstFoodPercent}% · Alcohol {settings.gstAlcoholPercent}%
        </div>
      </div>

      {posStatus && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            posStatus.type === 'ok'
              ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200'
              : 'bg-red-950/40 border-red-800 text-red-200'
          }`}
        >
          {posStatus.type === 'ok' ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <AlertTriangle className="w-4 h-4 text-red-400" />}
          <span>{posStatus.text}</span>
        </div>
      )}

      {/* POS Split: Left Catalog, Right Bill */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Quick search drink or dish..."
                className="w-full pl-9 pr-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 focus:outline-none focus:border-amber-500"
              />
            </div>
            <div className="flex items-center gap-1 p-1 bg-zinc-950 border border-zinc-800 rounded-lg">
              {(['all', 'beverages', 'food'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setCatalogFilter(t)}
                  className={`px-3 py-1.5 rounded text-xs font-medium capitalize cursor-pointer ${
                    catalogFilter === t ? 'bg-amber-500 text-zinc-950 font-semibold' : 'text-zinc-400'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {combinedCatalog.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.available}
                onClick={() => addPosItem(item)}
                className="p-3.5 rounded-xl bg-zinc-950/80 border border-zinc-800 hover:border-amber-500/60 text-left transition-colors disabled:opacity-45 cursor-pointer"
              >
                <div className="text-xs text-zinc-500">{item.tag}</div>
                <div className="text-sm font-medium text-zinc-100 mt-0.5 truncate">{item.name}</div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-amber-400">₹{item.price}</span>
                  <span className="text-xs text-zinc-400">+ Add</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <h2 className="text-sm font-semibold text-zinc-100">Active POS Ticket</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Guest Name</label>
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Table</label>
                <select
                  value={tableNo}
                  onChange={(e) => setTableNo(e.target.value)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
                >
                  {tables.map((t) => (
                    <option key={t.id} value={t.tableNumber}>
                      {t.tableNumber} ({t.category})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2 max-h-52 overflow-y-auto">
              {posCart.length === 0 ? (
                <div className="py-8 text-center text-xs text-zinc-500">Tap catalog items to build a ticket.</div>
              ) : (
                posCart.map((c) => (
                  <div key={c.id} className="p-2.5 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <div className="text-zinc-200 truncate">{c.name}</div>
                      <div className="font-mono text-zinc-500">₹{c.price} × {c.quantity}</div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setPosCart((prev) =>
                            prev.map((x) => (x.id === c.id ? { ...x, quantity: x.quantity - 1 } : x)).filter((x) => x.quantity > 0)
                          )
                        }
                        className="p-1 bg-zinc-900 rounded border border-zinc-700 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPosCart((prev) => prev.map((x) => (x.id === c.id ? { ...x, quantity: x.quantity + 1 } : x)))
                        }
                        className="p-1 bg-zinc-900 rounded border border-zinc-700 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPosCart((prev) => prev.filter((x) => x.id !== c.id))}
                        className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Discount %</label>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={discountPct}
                  onChange={(e) => setDiscountPct(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Payment Mode</label>
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
                >
                  <option value="Card">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="Cash">Cash</option>
                  <option value="Online Gateway">Online Gateway</option>
                </select>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-800 space-y-1.5 text-xs">
            <div className="flex justify-between text-zinc-400">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">₹{totals.subtotal.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>Discount</span>
              <span className="font-mono tabular-nums">-₹{totals.discount.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-zinc-400">
              <span>GST Tax</span>
              <span className="font-mono tabular-nums">₹{totals.tax.toLocaleString()}</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-zinc-100 pt-1">
              <span>Grand Total</span>
              <span className="font-mono text-amber-400 tabular-nums">₹{totals.total.toLocaleString()}</span>
            </div>
            <button
              type="button"
              disabled={posCart.length === 0 || submitting}
              onClick={handleSubmitPosOrder}
              className="mt-2 w-full py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 font-semibold text-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Generating Invoice...' : 'Settle Bill & Generate Invoice'}
            </button>
          </div>
        </div>
      </div>

      {/* Live Order Queue */}
      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-zinc-100">Active & Completed Order Ledger</h2>
          <span className="text-xs font-mono text-zinc-400">{orders.length} records</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-3 px-4 font-medium">Order #</th>
                <th className="py-3 px-4 font-medium">Guest / Table</th>
                <th className="py-3 px-4 font-medium">Items</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium text-right">Total</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {orders.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-zinc-500">
                    No live orders in Firestore yet. Create a ticket above to test POS billing.
                  </td>
                </tr>
              ) : (
                orders.map((ord) => {
                  const idx = STATUS_FLOW.indexOf(ord.status);
                  const nextStatus = idx >= 0 && idx < STATUS_FLOW.length - 1 ? STATUS_FLOW[idx + 1] : null;
                  return (
                    <tr key={ord.id} className="hover:bg-zinc-900/40">
                      <td className="py-3 px-4 font-mono text-zinc-200">{ord.orderNumber}</td>
                      <td className="py-3 px-4">
                        <div className="text-zinc-200">{ord.customerName}</div>
                        <div className="text-zinc-500">{ord.tableNumber}</div>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 max-w-[240px] truncate">{ord.itemsSummary}</td>
                      <td className="py-3 px-4 text-zinc-400">{ord.paymentMethod}</td>
                      <td className="py-3 px-4 text-right font-mono text-amber-400 tabular-nums">
                        ₹{ord.total.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 font-medium text-zinc-200">{ord.status}</td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setInvoiceOrder(ord)}
                          className="px-2.5 py-1 rounded border border-zinc-700 text-zinc-300 hover:border-amber-500 cursor-pointer"
                        >
                          <Printer className="w-3 h-3 inline mr-1" />
                          Invoice
                        </button>
                        {nextStatus && (
                          <button
                            type="button"
                            onClick={() => handleNextStep(ord)}
                            className="px-2.5 py-1 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500 hover:text-zinc-950 cursor-pointer"
                          >
                            Mark {nextStatus}
                          </button>
                        )}
                        {isManager && ord.status !== 'Cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleCancelRefund(ord)}
                            className="px-2.5 py-1 rounded border border-red-800/70 text-red-300 hover:bg-red-950/60 cursor-pointer"
                          >
                            <XCircle className="w-3 h-3 inline mr-1" />
                            Refund
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Modal */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#111115] border border-zinc-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <div className="font-display text-lg font-bold text-amber-400">24×7 HIGH</div>
                <div className="text-xs text-zinc-400">Tax Invoice · {invoiceOrder.orderNumber}</div>
              </div>
              <button type="button" onClick={() => setInvoiceOrder(null)} className="text-xs text-zinc-400 hover:text-white cursor-pointer">
                Close
              </button>
            </div>
            <div className="text-xs space-y-1 text-zinc-300">
              <div>Guest: {invoiceOrder.customerName}</div>
              <div>Location: {invoiceOrder.tableNumber} · Payment: {invoiceOrder.paymentMethod}</div>
              <div>Items: {invoiceOrder.itemsSummary}</div>
            </div>
            <div className="pt-3 border-t border-zinc-800 text-xs space-y-1">
              <div className="flex justify-between text-zinc-400">
                <span>Subtotal</span>
                <span className="font-mono">₹{invoiceOrder.subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Discount</span>
                <span className="font-mono">-₹{invoiceOrder.discount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>GST</span>
                <span className="font-mono">₹{invoiceOrder.taxAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-amber-400 pt-2 border-t border-zinc-800">
                <span>Total Paid</span>
                <span className="font-mono">₹{invoiceOrder.total.toLocaleString()}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer"
            >
              Print Invoice
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
