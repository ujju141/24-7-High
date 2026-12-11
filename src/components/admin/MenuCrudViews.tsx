import React, { useState } from 'react';
import { Plus, Trash2, Edit3, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useVenue } from '../../context/VenueContext';
import { useAuth } from '../../context/AuthContext';
import { ALCOHOLIC_TAXONOMY, NON_ALCOHOLIC_TAXONOMY, BRAND_IMAGES } from '../../data/catalogData';
import { BeverageItem, DietaryType, FoodCategory, FoodItem } from '../../types';

export const MenuOverviewView: React.FC<{ onNavigate: (m: 'beverages' | 'food' | 'settings') => void }> = ({
  onNavigate,
}) => {
  const { beverages, foodItems, settings } = useVenue();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-zinc-100">Unified Menu Architecture</h1>
          <p className="text-xs text-zinc-400 mt-1">
            Configure alcoholic spirits, zero-proof beverages, culinary courses, and tax rates.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="px-4 py-2 rounded-lg border border-zinc-700 hover:border-amber-500 text-xs font-medium text-zinc-200 cursor-pointer"
        >
          Configure GST & Service Hours
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs text-amber-400">Alcoholic Cellar</div>
            <div className="mt-1 text-3xl font-mono font-semibold text-zinc-100 tabular-nums">
              {beverages.filter((b) => b.alcoholType === 'Alcoholic').length}
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Whisky, Vodka, Rum, Gin, Tequila, Cognac, Beer, Wine, Cocktails & Shots. GST {settings.gstAlcoholPercent}%.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('beverages')}
            className="mt-5 px-4 py-2 rounded-lg bg-amber-500 text-zinc-950 font-semibold text-xs self-start cursor-pointer"
          >
            Manage Beverages
          </button>
        </div>

        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs text-purple-300">Non-Alcoholic & Zero-Proof</div>
            <div className="mt-1 text-3xl font-mono font-semibold text-zinc-100 tabular-nums">
              {beverages.filter((b) => b.alcoholType === 'Non-Alcoholic').length}
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Mocktails, Soft Drinks, Cold-Pressed Juices, Specialty Coffee, Tea & Non-Alcoholic Beer. GST {settings.gstFoodPercent}%.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('beverages')}
            className="mt-5 px-4 py-2 rounded-lg border border-zinc-700 hover:border-amber-500 text-zinc-200 font-semibold text-xs self-start cursor-pointer"
          >
            Edit Zero-Proof List
          </button>
        </div>

        <div className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <div className="text-xs text-emerald-400">24×7 Culinary Kitchen</div>
            <div className="mt-1 text-3xl font-mono font-semibold text-zinc-100 tabular-nums">
              {foodItems.length}
            </div>
            <p className="mt-2 text-xs text-zinc-400">
              Starters, Main Course, Bar Snacks & Desserts with Veg / Non-Veg / Vegan & Allergen tagging.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('food')}
            className="mt-5 px-4 py-2 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-zinc-950 text-zinc-100 font-semibold text-xs self-start cursor-pointer"
          >
            Manage Food Menu
          </button>
        </div>
      </div>
    </div>
  );
};

export const BeverageManagerView: React.FC = () => {
  const { profile } = useAuth();
  const { beverages, saveBeverage, deleteBeverage } = useVenue();
  const isManager = profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [alcoholType, setAlcoholType] = useState<'Alcoholic' | 'Non-Alcoholic'>('Alcoholic');
  const [category, setCategory] = useState('COCKTAILS');
  const [subcategory, setSubcategory] = useState('Old Fashioned');
  const [price, setPrice] = useState(850);
  const [size, setSize] = useState('120 ml');
  const [abv, setAbv] = useState(24);
  const [stockQuantity, setStockQuantity] = useState(30);
  const [ingredients, setIngredients] = useState('');
  const [allergens, setAllergens] = useState('None');
  const [description, setDescription] = useState('');
  const [bestseller, setBestseller] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const taxonomy = alcoholType === 'Alcoholic' ? ALCOHOLIC_TAXONOMY : NON_ALCOHOLIC_TAXONOMY;
  const catOptions = Object.keys(taxonomy);
  const subOptions = taxonomy[category] || taxonomy[catOptions[0]] || [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!isManager) {
      setStatusMsg({ type: 'err', text: 'Manager or Super Admin access required to modify beverages.' });
      return;
    }
    try {
      await saveBeverage(
        {
          name: name.trim(),
          alcoholType,
          category,
          subcategory,
          description: description.trim() || `${name} crafted at 24×7 HIGH.`,
          price: Number(price),
          size,
          abv: alcoholType === 'Alcoholic' ? Number(abv) : 0,
          ingredients: ingredients.trim() || 'Artisanal House Blend',
          allergens: allergens.trim() || 'None',
          stockQuantity: Number(stockQuantity),
          available: Number(stockQuantity) > 0,
          bestseller,
          trending: bestseller,
          imageUrl: alcoholType === 'Alcoholic' ? BRAND_IMAGES.cocktail : BRAND_IMAGES.zeroProof,
        },
        editingId
      );
      setStatusMsg({ type: 'ok', text: editingId ? 'Beverage updated in Firestore.' : 'Beverage added to Firestore.' });
      setEditingId(undefined);
      setName('');
      setDescription('');
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    }
  };

  const startEdit = (b: BeverageItem) => {
    setEditingId(b.id);
    setName(b.name);
    setAlcoholType(b.alcoholType);
    setCategory(b.category);
    setSubcategory(b.subcategory);
    setPrice(b.price);
    setSize(b.size);
    setAbv(b.abv);
    setStockQuantity(b.stockQuantity);
    setIngredients(b.ingredients);
    setAllergens(b.allergens);
    setDescription(b.description);
    setBestseller(b.bestseller);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Beverage Catalog Management</h1>

      {statusMsg && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            statusMsg.type === 'ok' ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200' : 'bg-red-950/40 border-red-800 text-red-200'
          }`}
        >
          {statusMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-4">
        <div className="text-sm font-semibold text-zinc-100">
          {editingId ? 'Edit Beverage Item' : 'Add New Beverage'}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Beverage Name"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <select
            value={alcoholType}
            onChange={(e) => {
              const t = e.target.value as 'Alcoholic' | 'Non-Alcoholic';
              setAlcoholType(t);
              const firstCat = Object.keys(t === 'Alcoholic' ? ALCOHOLIC_TAXONOMY : NON_ALCOHOLIC_TAXONOMY)[0];
              setCategory(firstCat);
              setSubcategory((t === 'Alcoholic' ? ALCOHOLIC_TAXONOMY : NON_ALCOHOLIC_TAXONOMY)[firstCat][0]);
            }}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          >
            <option value="Alcoholic">Alcoholic</option>
            <option value="Non-Alcoholic">Non-Alcoholic</option>
          </select>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSubcategory((taxonomy[e.target.value] || ['House'])[0]);
            }}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          >
            {catOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <select
            value={subcategory}
            onChange={(e) => setSubcategory(e.target.value)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          >
            {subOptions.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <input
            type="number"
            required
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            placeholder="Price (₹)"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono"
          />
          <input
            type="text"
            required
            value={size}
            onChange={(e) => setSize(e.target.value)}
            placeholder="Size (e.g. 60 ml)"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <input
            type="number"
            min={0}
            step="0.1"
            value={abv}
            onChange={(e) => setAbv(Number(e.target.value))}
            placeholder="ABV %"
            disabled={alcoholType === 'Non-Alcoholic'}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono disabled:opacity-40"
          />
          <input
            type="number"
            min={0}
            value={stockQuantity}
            onChange={(e) => setStockQuantity(Number(e.target.value))}
            placeholder="Stock Qty"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            type="text"
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            placeholder="Ingredients"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <input
            type="text"
            value={allergens}
            onChange={(e) => setAllergens(e.target.value)}
            placeholder="Allergens (e.g. Sulfites, Barley)"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Tasting description"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input type="checkbox" checked={bestseller} onChange={(e) => setBestseller(e.target.checked)} className="accent-amber-500" />
            Mark as Bestseller / Featured
          </label>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(undefined);
                  setName('');
                }}
                className="px-3 py-2 rounded-lg border border-zinc-700 text-xs text-zinc-300 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {editingId ? 'Update Beverage' : 'Add Beverage'}
            </button>
          </div>
        </div>
      </form>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Beverage</th>
              <th className="py-3 px-4">Type / Category</th>
              <th className="py-3 px-4">Size / ABV</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4 text-right">Price</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {beverages.map((b) => (
              <tr key={b.id} className="hover:bg-zinc-900/40">
                <td className="py-3 px-4 font-medium text-zinc-100">{b.name}</td>
                <td className="py-3 px-4 text-zinc-400">{b.alcoholType} · {b.category} · {b.subcategory}</td>
                <td className="py-3 px-4 font-mono text-zinc-400">{b.size} · {b.abv}%</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-200">{b.stockQuantity}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-400">₹{b.price.toLocaleString()}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => startEdit(b)}
                    className="p-1.5 rounded border border-zinc-700 text-zinc-300 hover:border-amber-500 cursor-pointer"
                    title="Edit"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => isManager && deleteBeverage(b.id)}
                    className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-red-400 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const FoodManagerView: React.FC = () => {
  const { profile } = useAuth();
  const { foodItems, saveFoodItem, deleteFoodItem } = useVenue();
  const isManager = profile?.role === 'MANAGER' || profile?.role === 'SUPER_ADMIN';

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [category, setCategory] = useState<FoodCategory>('STARTERS');
  const [dietary, setDietary] = useState<DietaryType>('Vegetarian');
  const [price, setPrice] = useState(550);
  const [stockQuantity, setStockQuantity] = useState(30);
  const [allergens, setAllergens] = useState('Dairy');
  const [description, setDescription] = useState('');
  const [todaysSpecial, setTodaysSpecial] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    if (!isManager) {
      setStatusMsg({ type: 'err', text: 'Manager or Super Admin access required to modify dishes.' });
      return;
    }
    try {
      await saveFoodItem(
        {
          name: name.trim(),
          category,
          dietary,
          description: description.trim() || `${name} prepared fresh in our 24×7 kitchen.`,
          price: Number(price),
          allergens: allergens.trim() || 'None',
          stockQuantity: Number(stockQuantity),
          available: Number(stockQuantity) > 0,
          bestseller: todaysSpecial,
          todaysSpecial,
          imageUrl: BRAND_IMAGES.foodPlatter,
        },
        editingId
      );
      setStatusMsg({ type: 'ok', text: editingId ? 'Dish updated.' : 'Dish added to menu.' });
      setEditingId(undefined);
      setName('');
      setDescription('');
    } catch (err) {
      setStatusMsg({ type: 'err', text: err instanceof Error ? err.message : 'Save failed.' });
    }
  };

  const startEdit = (f: FoodItem) => {
    setEditingId(f.id);
    setName(f.name);
    setCategory(f.category);
    setDietary(f.dietary);
    setPrice(f.price);
    setStockQuantity(f.stockQuantity);
    setAllergens(f.allergens);
    setDescription(f.description);
    setTodaysSpecial(f.todaysSpecial);
  };

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-zinc-100">Culinary Menu Management</h1>

      {statusMsg && (
        <div
          className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
            statusMsg.type === 'ok' ? 'bg-emerald-950/40 border-emerald-800 text-emerald-200' : 'bg-red-950/40 border-red-800 text-red-200'
          }`}
        >
          <span>{statusMsg.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="bg-[#121216] border border-zinc-800/90 rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dish Name"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FoodCategory)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          >
            <option value="STARTERS">STARTERS</option>
            <option value="MAIN COURSE">MAIN COURSE</option>
            <option value="SNACKS">SNACKS</option>
            <option value="DESSERTS">DESSERTS</option>
          </select>
          <select
            value={dietary}
            onChange={(e) => setDietary(e.target.value as DietaryType)}
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          >
            <option value="Vegetarian">Vegetarian</option>
            <option value="Non-Vegetarian">Non-Vegetarian</option>
            <option value="Vegan">Vegan</option>
          </select>
          <input
            type="number"
            required
            min={0}
            value={price}
            onChange={(e) => setPrice(Number(e.target.value))}
            placeholder="Price (₹)"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono"
          />
          <input
            type="number"
            min={0}
            value={stockQuantity}
            onChange={(e) => setStockQuantity(Number(e.target.value))}
            placeholder="Portions Stock"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100 font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            type="text"
            value={allergens}
            onChange={(e) => setAllergens(e.target.value)}
            placeholder="Allergens (Dairy, Gluten, Peanuts...)"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Chef description"
            className="px-3 py-2 bg-zinc-950 border border-zinc-800 rounded-lg text-xs text-zinc-100"
          />
        </div>

        <div className="flex items-center justify-between">
          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
            <input type="checkbox" checked={todaysSpecial} onChange={(e) => setTodaysSpecial(e.target.checked)} className="accent-amber-500" />
            Highlight as Today’s Special
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {editingId ? 'Update Dish' : 'Add Dish'}
          </button>
        </div>
      </form>

      <div className="bg-[#121216] border border-zinc-800/90 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
            <tr>
              <th className="py-3 px-4">Dish</th>
              <th className="py-3 px-4">Course · Dietary</th>
              <th className="py-3 px-4">Allergens</th>
              <th className="py-3 px-4 text-right">Stock</th>
              <th className="py-3 px-4 text-right">Price</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-800/70">
            {foodItems.map((f) => (
              <tr key={f.id} className="hover:bg-zinc-900/40">
                <td className="py-3 px-4 font-medium text-zinc-100">{f.name}</td>
                <td className="py-3 px-4 text-zinc-400">{f.category} · {f.dietary}</td>
                <td className="py-3 px-4 text-zinc-400">{f.allergens}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-zinc-200">{f.stockQuantity}</td>
                <td className="py-3 px-4 text-right font-mono tabular-nums text-amber-400">₹{f.price.toLocaleString()}</td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  <button type="button" onClick={() => startEdit(f)} className="p-1.5 rounded border border-zinc-700 text-zinc-300 hover:border-amber-500 cursor-pointer">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => isManager && deleteFoodItem(f.id)} className="p-1.5 rounded border border-zinc-800 text-zinc-400 hover:text-red-400 cursor-pointer">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
