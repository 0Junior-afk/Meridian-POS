import React, { useMemo, useState } from 'react';
import { Barcode, Plus, Search, X } from 'lucide-react';
import { CartItem, RetailItem } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface RetailRegisterViewProps {
  items: RetailItem[];
  onAddToCart: (item: Omit<CartItem, 'id'>) => void;
}

const CATEGORIES = [
  'All',
  'Apparel',
  'Equipment',
  'Footwear',
  'Accessories',
  'Sundries',
] as const;

export const RetailRegisterView: React.FC<RetailRegisterViewProps> = ({
  items,
  onAddToCart,
}) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [scanFeedback, setScanFeedback] = useState<string | null>(null);
  const [variantItem, setVariantItem] = useState<RetailItem | null>(null);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      const matchesCat = category === 'All' || item.category === category;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.brand.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.barcode.includes(q)
      );
    });
  }, [items, search, category]);

  const handleProductClick = (item: RetailItem) => {
    if (item.stock <= 0) return;
    if (item.variants && item.variants.length > 0) {
      setVariantItem(item);
      return;
    }
    onAddToCart({
      sourceVertical: 'retail',
      sourceRefId: item.id,
      name: item.name,
      unitPrice: item.price,
      quantity: 1,
      taxable: item.taxable,
    });
  };

  const handleVariantSelect = (variant: string) => {
    if (!variantItem) return;
    onAddToCart({
      sourceVertical: 'retail',
      sourceRefId: variantItem.id,
      name: `${variantItem.name} (${variant})`,
      unitPrice: variantItem.price,
      quantity: 1,
      note: `SKU ${variantItem.sku}`,
      taxable: variantItem.taxable,
    });
    setVariantItem(null);
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const match = items.find(
      (i) => i.barcode.toLowerCase() === code || i.sku.toLowerCase() === code
    );
    if (!match) {
      setScanFeedback(`No SKU found for "${barcodeInput.trim()}"`);
      return;
    }
    if (match.stock <= 0) {
      setScanFeedback(`${match.name} is out of stock`);
      return;
    }
    const defaultVariant = match.variants?.[0];
    onAddToCart({
      sourceVertical: 'retail',
      sourceRefId: match.id,
      name: defaultVariant ? `${match.name} (${defaultVariant})` : match.name,
      unitPrice: match.price,
      quantity: 1,
      note: `Scanned ${match.sku}`,
      taxable: match.taxable,
    });
    setScanFeedback(`Added ${match.name} (${match.sku})`);
    setBarcodeInput('');
  };

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(customPrice);
    if (!customName.trim() || Number.isNaN(price) || price <= 0) return;
    onAddToCart({
      sourceVertical: 'retail',
      sourceRefId: `custom-${Date.now()}`,
      name: customName.trim(),
      unitPrice: price,
      quantity: 1,
      note: 'Custom Retail Entry',
      taxable: true,
    });
    setCustomName('');
    setCustomPrice('');
    setShowCustomModal(false);
  };

  return (
    <div className="p-6 space-y-5">
      {/* Toolbar: Search, Barcode Scanner & Custom Item */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search merchandise, brand, or SKU..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <form
            onSubmit={handleBarcodeSubmit}
            className="flex items-center gap-2"
          >
            <div className="relative">
              <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={barcodeInput}
                onChange={(e) => {
                  setBarcodeInput(e.target.value);
                  setScanFeedback(null);
                }}
                placeholder="Scan SKU (e.g. PS-2088)"
                className="w-48 pl-9 pr-3 py-2 text-sm font-mono bg-white border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>
            <button
              type="submit"
              className="px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Scan
            </button>
          </form>
        </div>

        <button
          type="button"
          onClick={() => setShowCustomModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 text-slate-500" />
          <span>Custom Item</span>
        </button>
      </div>

      {scanFeedback && (
        <div className="flex items-center justify-between px-4 py-2 bg-slate-100 border border-slate-200 rounded-lg text-xs text-slate-700">
          <span>{scanFeedback}</span>
          <button
            type="button"
            onClick={() => setScanFeedback(null)}
            className="text-slate-400 hover:text-slate-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit overflow-x-auto max-w-full">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              category === cat
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Product SKU Grid */}
      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <p className="text-sm font-medium text-slate-900">
            No retail items match your search
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Try clearing the filter or entering a custom item charge.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => {
            const outOfStock = item.stock <= 0;
            const lowStock = item.stock > 0 && item.stock <= 5;
            return (
              <button
                key={item.id}
                type="button"
                disabled={outOfStock}
                onClick={() => handleProductClick(item)}
                className={`text-left bg-white border rounded-xl p-4 flex flex-col justify-between gap-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  outOfStock
                    ? 'border-slate-200 opacity-55 cursor-not-allowed'
                    : 'border-slate-200 hover:border-slate-400 hover:bg-slate-50/60 cursor-pointer'
                }`}
              >
                <div>
                  <p className="text-xs text-slate-500 font-mono truncate">
                    {item.sku} · {item.brand}
                  </p>
                  <h3 className="text-sm font-semibold text-slate-900 mt-1 leading-snug">
                    {item.name}
                  </h3>
                  {item.variants && item.variants.length > 0 && (
                    <p className="text-xs text-slate-500 mt-1.5 truncate">
                      {item.variants.length} options · Select on tap
                    </p>
                  )}
                </div>

                <div className="flex items-baseline justify-between pt-3 border-t border-slate-100">
                  <span className="text-base font-mono font-semibold tabular-nums text-slate-900">
                    {formatCurrency(item.price)}
                  </span>
                  <span
                    className={`text-xs font-mono tabular-nums ${
                      outOfStock
                        ? 'text-rose-600 font-medium'
                        : lowStock
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500'
                    }`}
                  >
                    {outOfStock ? 'Out of stock' : `${item.stock} in stock`}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Variant Selector Modal */}
      {variantItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {variantItem.sku} · {variantItem.brand}
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                  {variantItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVariantItem(null)}
                aria-label="Close variant selector"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-500">
              Select size or finish to add to order (
              <span className="font-mono text-slate-900">
                {formatCurrency(variantItem.price)}
              </span>
              )
            </p>

            <div className="grid grid-cols-2 gap-2.5">
              {variantItem.variants?.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => handleVariantSelect(variant)}
                  className="px-4 py-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 transition-colors text-left"
                >
                  {variant}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Custom Retail Item Modal */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCustomSubmit}
            className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-slate-900">
                Custom Retail Charge
              </h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                aria-label="Close modal"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Item Description
                </label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="e.g. Custom Club Regrip (Set of 8)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Unit Price ($)
                </label>
                <input
                  type="number"
                  required
                  min={0.5}
                  step={0.01}
                  value={customPrice}
                  onChange={(e) => setCustomPrice(e.target.value)}
                  placeholder="120.00"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
              >
                Add to Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
