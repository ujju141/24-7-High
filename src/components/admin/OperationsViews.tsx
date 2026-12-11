import React, { useState } from 'react';
import { Plus, AlertTriangle, CheckCircle2, PackagePlus, Trash } from 'lucide-react';
import { useVenue } from '../../context/VenueContext';
import { BRAND_IMAGES } from '../../data/catalogData';
import { InventoryCategory, TableRecord } from '../../types';

export const ReservationsAdminView: React.FC = () => {
  const { reservations, tables, createReservation, updateReservationStatus } = useVenue();
  const [guestName, setGuestName] = useState('');
  const [tableId, setTableId] = useState(tables[0]?.id || 'tbl_r1');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [slot, setSlot] = useState('21:00');
  const [guests, setGuests] = useState(4);
  const [msg, setMsg] = useState<string | null>(null);

  const handleWalkInBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const tbl = tables.find((t) => t.id === tableId);
    if (!tbl) return;
    try {
      await createReservation({
        table: tbl,
        date,
        timeSlot: slot,
        guests,
        specialRequests: 'Booked via Admin Host Desk',
        customerName: guestName || 'VIP Host Booking',
      });
      setMsg(`Confirmed ${tbl.tableNumber} for ${date} at ${slot}.`);
      setGuestName('');
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Booking failed.');
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Table Reservations</h1>

      {msg && (
        <div className="p-3 rounded-lg bg-zinc-900 border border-amber-500/40 text-xs text-amber-200">{msg}</div>
      )}

      <form onSubmit={handleWalkInBooking} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
        <input
          type="text"
          required
          value={guestName}
          onChange={(e) => setGuestName(e.target.value)}
          placeholder="Guest Name"
          className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
        />
        <select
          value={tableId}
          onChange={(e) => setTableId(e.target.value)}
          className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
        >
          {tables.map((t) => (
            <option key={t.id} value={t.id}>{t.tableNumber} ({t.category})</option>
          ))}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <input type="text" value={slot} onChange={(e) => setSlot(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <input type="number" min={1} max={20} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
          Book Table
        </button>
      </form>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Guest</th>
              <th className="py-3 px-4">Table & Zone</th>
              <th className="py-3 px-4">Date & Slot</th>
              <th className="py-3 px-4">Party</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {reservations.length === 0 ? (
              <tr><td colSpan={6} className="py-8 text-center text-zinc-500">No reservations logged yet.</td></tr>
            ) : (
              reservations.map((r) => (
                <tr key={r.id}>
                  <td className="py-3 px-4 text-zinc-100 font-medium">{r.customerName}</td>
                  <td className="py-3 px-4 text-zinc-300">{r.tableNumber} · {r.tableCategory}</td>
                  <td className="py-3 px-4 font-mono text-zinc-300">{r.date} · {r.timeSlot}</td>
                  <td className="py-3 px-4 font-mono text-zinc-400">{r.guests}</td>
                  <td className="py-3 px-4 text-amber-400">{r.status}</td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    {r.status === 'Confirmed' && (
                      <button type="button" onClick={() => updateReservationStatus(r.id, 'Seated')} className="px-2.5 py-1 rounded bg-emerald-600/20 border border-emerald-600/50 text-emerald-300 cursor-pointer">
                        Seat Guest
                      </button>
                    )}
                    {r.status === 'Seated' && (
                      <button type="button" onClick={() => updateReservationStatus(r.id, 'Completed')} className="px-2.5 py-1 rounded bg-amber-500/20 border border-amber-500/50 text-amber-300 cursor-pointer">
                        Complete
                      </button>
                    )}
                    {r.status !== 'Cancelled' && r.status !== 'Completed' && (
                      <button type="button" onClick={() => updateReservationStatus(r.id, 'Cancelled')} className="px-2.5 py-1 rounded border border-red-800 text-red-300 cursor-pointer">
                        Cancel
                      </button>
                    )}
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

export const TableManagementView: React.FC = () => {
  const { tables, updateTableStatus } = useVenue();
  const statuses: TableRecord['status'][] = ['Available', 'Reserved', 'Occupied', 'Cleaning'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold text-zinc-100">Floor Plan & Seating Zones</h1>
        <p className="text-xs text-zinc-400 mt-1">Manage live occupancy across all 8 lounge zones.</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {tables.map((t) => (
          <div key={t.id} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-lg font-bold text-zinc-100">{t.tableNumber}</span>
              <span className="text-xs font-medium text-amber-400">{t.status}</span>
            </div>
            <div className="text-xs text-zinc-300">{t.category} · {t.capacity} Seats</div>
            <div className="text-xs font-mono text-zinc-500">Min Spend ₹{t.minimumSpend.toLocaleString()}</div>
            <select
              value={t.status}
              onChange={(e) => updateTableStatus(t.id, e.target.value as TableRecord['status'])}
              className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-200"
            >
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        ))}
      </div>
    </div>
  );
};

export const EventsManagementView: React.FC = () => {
  const { events, saveEvent } = useVenue();
  const [name, setName] = useState('');
  const [category, setCategory] = useState('DJ Nights');
  const [date, setDate] = useState('2026-12-25');
  const [timing, setTiming] = useState('21:00 – 01:30');
  const [entryPrice, setEntryPrice] = useState(1500);
  const [capacity, setCapacity] = useState(150);
  const [description, setDescription] = useState('');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveEvent({
      name: name.trim(),
      category,
      description: description.trim() || 'Curated nightlife showcase at 24×7 HIGH.',
      date,
      timing,
      entryPrice: Number(entryPrice),
      capacity: Number(capacity),
      bookedCount: 0,
      status: 'Upcoming',
      imageUrl: BRAND_IMAGES.eventDj,
    });
    setName('');
    setDescription('');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Nightlife & Event Management</h1>

      <form onSubmit={handleCreate} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Event Name" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
            {['DJ Nights', 'Live Music', 'Bollywood Nights', 'EDM Nights', 'Karaoke', "Ladies' Night", 'Weekend Parties', 'New Year Celebrations', 'Birthday Parties', 'Corporate Events', 'Private Parties', 'Sports Screenings'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          <input type="text" value={timing} onChange={(e) => setTiming(e.target.value)} placeholder="Timing" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          <input type="number" min={0} value={entryPrice} onChange={(e) => setEntryPrice(Number(e.target.value))} placeholder="Entry ₹" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
          <input type="number" min={10} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} placeholder="Capacity" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        </div>
        <div className="flex gap-3">
          <input type="text" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Event description..." className="flex-1 px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
            <Plus className="w-3.5 h-3.5" />
            Publish Event
          </button>
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {events.map((evt) => (
          <div key={evt.id} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex items-center justify-between gap-4">
            <div>
              <div className="text-xs text-purple-300">{evt.category} · {evt.status}</div>
              <div className="text-base font-semibold text-zinc-100 mt-0.5">{evt.name}</div>
              <div className="text-xs text-zinc-400 font-mono mt-1">{evt.date} · {evt.timing}</div>
            </div>
            <div className="text-right font-mono text-xs">
              <div className="text-amber-400 font-semibold">₹{evt.entryPrice.toLocaleString()}</div>
              <div className="text-zinc-400 mt-1">{evt.bookedCount} / {evt.capacity} booked</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const InventoryManagementView: React.FC = () => {
  const { inventory, adjustInventory, addInventoryItem } = useVenue();
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('Alcoholic Beverages');
  const [unit, setUnit] = useState('Bottles');
  const [quantity, setQuantity] = useState(20);
  const [minStock, setMinStock] = useState(8);
  const [unitCost, setUnitCost] = useState(2200);
  const [expiryDate, setExpiryDate] = useState('2028-12-31');
  const [supplierName, setSupplierName] = useState('Heritage Spirits Co.');

  const totalValuation = inventory.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const lowCount = inventory.filter((i) => i.quantity <= i.minStock).length;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    await addInventoryItem({
      name: name.trim(),
      category,
      unit,
      quantity: Number(quantity),
      minStock: Number(minStock),
      unitCost: Number(unitCost),
      expiryDate,
      wastageCount: 0,
      supplierName,
    });
    setName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-100">Inventory & Bar Stock Control</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Total Valuation: <span className="font-mono text-amber-400">₹{totalValuation.toLocaleString()}</span> · Low Stock Alerts: <span className="font-mono text-red-400">{lowCount}</span>
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="SKU Name" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <select value={category} onChange={(e) => setCategory(e.target.value as InventoryCategory)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
          {['Alcoholic Beverages', 'Non-Alcoholic Beverages', 'Food Ingredients', 'Cocktail Ingredients', 'Mocktail Ingredients', 'Bottles', 'Bar Equipment', 'Packaging Materials'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <input type="text" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Unit (Bottles, Kg)" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
        <input type="number" min={0} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} placeholder="Qty" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <input type="number" min={0} value={minStock} onChange={(e) => setMinStock(Number(e.target.value))} placeholder="Min Alert Qty" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <input type="number" min={0} value={unitCost} onChange={(e) => setUnitCost(Number(e.target.value))} placeholder="Unit Cost ₹" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <input type="text" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} placeholder="Expiry YYYY-MM-DD" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs cursor-pointer">
          <PackagePlus className="w-3.5 h-3.5" />
          Add Stock Item
        </button>
      </form>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Item</th>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4 text-right">Min</th>
              <th className="py-3 px-4 text-right">Valuation</th>
              <th className="py-3 px-4">Expiry · Wastage</th>
              <th className="py-3 px-4 text-right">Adjust</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {inventory.map((item) => {
              const isLow = item.quantity <= item.minStock;
              return (
                <tr key={item.id} className="hover:bg-zinc-900/40">
                  <td className="py-3 px-4">
                    <div className="font-medium text-zinc-100">{item.name}</div>
                    <div className="text-zinc-500">{item.supplierName}</div>
                  </td>
                  <td className="py-3 px-4 text-zinc-400">{item.category}</td>
                  <td className={`py-3 px-4 text-right font-mono tabular-nums ${isLow ? 'text-red-400 font-semibold' : 'text-zinc-100'}`}>
                    {item.quantity} {item.unit}
                    {isLow && <AlertTriangle className="w-3.5 h-3.5 inline ml-1" />}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-400">{item.minStock}</td>
                  <td className="py-3 px-4 text-right font-mono text-amber-400 tabular-nums">
                    ₹{(item.quantity * item.unitCost).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-mono text-zinc-400">
                    {item.expiryDate || 'N/A'} · Wastage {item.wastageCount}
                  </td>
                  <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                    <button type="button" onClick={() => adjustInventory(item, 5, 0)} className="px-2 py-1 rounded bg-emerald-950/60 border border-emerald-800 text-emerald-300 cursor-pointer">+5</button>
                    <button type="button" onClick={() => adjustInventory(item, -1, 0)} className="px-2 py-1 rounded bg-zinc-900 border border-zinc-700 text-zinc-300 cursor-pointer">-1</button>
                    <button type="button" onClick={() => adjustInventory(item, -1, 1)} className="px-2 py-1 rounded border border-red-900 text-red-300 cursor-pointer" title="Log Wastage">
                      <Trash className="w-3 h-3 inline" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const SuppliersView: React.FC = () => {
  const { suppliers, purchases, addSupplier, createPurchaseOrder } = useVenue();
  const [supName, setSupName] = useState('');
  const [supCat, setSupCat] = useState('Spirits & Wine');
  const [contact, setContact] = useState('');
  const [phone, setPhone] = useState('');

  const [poSup, setPoSup] = useState(suppliers[0]?.name || 'Heritage Spirits Co.');
  const [poItems, setPoItems] = useState('12x Highland 18Y Single Malt, 24x Bourbon');
  const [poAmount, setPoAmount] = useState(96000);
  const [msg, setMsg] = useState<string | null>(null);

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    await addSupplier({
      name: supName.trim(),
      category: supCat,
      contactName: contact || 'Account Desk',
      phone: phone || '+91 98000 00000',
      email: 'vendor@247high.example',
      outstandingBalance: 0,
      status: 'Active',
    });
    setSupName('');
    setMsg('Supplier added.');
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    await createPurchaseOrder({
      poNumber: `PO-${String(Date.now()).slice(-5)}`,
      supplierName: poSup,
      itemsSummary: poItems,
      totalAmount: Number(poAmount),
      status: 'Ordered',
    });
    setMsg('Purchase Order issued to supplier.');
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Suppliers & Purchase Orders</h1>

      {msg && (
        <div className="p-3 rounded-lg bg-emerald-950/40 border border-emerald-800 text-xs text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4" />
          <span>{msg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleAddSupplier} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Register Vendor</h2>
          <div className="grid grid-cols-2 gap-3">
            <input type="text" required value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="Supplier Name" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
            <input type="text" value={supCat} onChange={(e) => setSupCat(e.target.value)} placeholder="Category" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
            <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Contact Person" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone" className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-xs font-semibold text-zinc-100 cursor-pointer">
            Add Supplier
          </button>
        </form>

        <form onSubmit={handleCreatePo} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-zinc-100">Issue Purchase Order</h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={poSup} onChange={(e) => setPoSup(e.target.value)} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100">
              {suppliers.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
            <input type="number" min={100} value={poAmount} onChange={(e) => setPoAmount(Number(e.target.value))} className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono" />
          </div>
          <input type="text" value={poItems} onChange={(e) => setPoItems(e.target.value)} placeholder="Order Items Summary" className="w-full px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100" />
          <button type="submit" className="px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 text-xs font-semibold cursor-pointer">
            Create Purchase Order
          </button>
        </form>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-100">Active Suppliers</h3>
          {suppliers.map((s) => (
            <div key={s.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
              <div>
                <div className="font-semibold text-zinc-100">{s.name}</div>
                <div className="text-zinc-500">{s.category} · {s.contactName}</div>
              </div>
              <div className="font-mono text-amber-400">Bal ₹{s.outstandingBalance.toLocaleString()}</div>
            </div>
          ))}
        </div>

        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-100">Recent Purchase Orders</h3>
          {purchases.length === 0 ? (
            <div className="text-xs text-zinc-500">No purchase orders issued yet.</div>
          ) : (
            purchases.map((p) => (
              <div key={p.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono font-semibold text-zinc-100">{p.poNumber} · {p.supplierName}</div>
                  <div className="text-zinc-500">{p.itemsSummary}</div>
                </div>
                <div className="text-right font-mono">
                  <div className="text-amber-400">₹{p.totalAmount.toLocaleString()}</div>
                  <div className="text-zinc-400">{p.status}</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
