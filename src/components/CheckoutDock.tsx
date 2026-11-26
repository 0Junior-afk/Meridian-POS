import React, { useMemo, useState } from 'react';
import {
  Minus,
  Plus,
  Search,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import { CartItem, MemberAccount, Vertical } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface CheckoutDockProps {
  items: CartItem[];
  members: MemberAccount[];
  selectedMemberId: string | null;
  onSelectMember: (id: string | null) => void;
  applyMemberDiscount: boolean;
  onToggleMemberDiscount: () => void;
  tipPercent: number | 'custom';
  customTip: number;
  onSelectTipPercent: (pct: number | 'custom') => void;
  onChangeCustomTip: (amount: number) => void;
  taxRate: number;
  activeTableLabel?: string | null;
  onUpdateQty: (id: string, delta: number) => void;
  onRemoveItem: (id: string) => void;
  onClearCart: () => void;
  onOpenPayment: () => void;
}

const VERTICAL_LABEL: Record<Vertical, string> = {
  retail: 'Retail',
  hospitality: 'Dining',
  golf: 'Golf',
};

export const CheckoutDock: React.FC<CheckoutDockProps> = ({
  items,
  members,
  selectedMemberId,
  onSelectMember,
  applyMemberDiscount,
  onToggleMemberDiscount,
  tipPercent,
  customTip,
  onSelectTipPercent,
  onChangeCustomTip,
  taxRate,
  activeTableLabel,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOpenPayment,
}) => {
  const [memberSearch, setMemberSearch] = useState('');
  const [showMemberPicker, setShowMemberPicker] = useState(false);

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.memberNumber.toLowerCase().includes(q)
    );
  }, [members, memberSearch]);

  const totals = useMemo(() => {
    const subtotal = items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const discountRate =
      selectedMember && applyMemberDiscount
        ? selectedMember.discountPercent / 100
        : 0;
    const retailAndFoodSubtotal = items
      .filter((i) => i.sourceVertical !== 'golf')
      .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const discountAmount = Number((retailAndFoodSubtotal * discountRate).toFixed(2));

    const taxableAmount = items
      .filter((i) => i.taxable)
      .reduce((sum, i) => {
        const line = i.unitPrice * i.quantity;
        const discounted =
          i.sourceVertical !== 'golf' ? line * (1 - discountRate) : line;
        return sum + discounted;
      }, 0);

    const taxAmount = Number((taxableAmount * taxRate).toFixed(2));
    const netBeforeTip = Math.max(0, subtotal - discountAmount);
    const tipAmount =
      tipPercent === 'custom'
        ? Math.max(0, customTip)
        : Number((netBeforeTip * (tipPercent / 100)).toFixed(2));
    const total = Number((netBeforeTip + taxAmount + tipAmount).toFixed(2));

    return {
      subtotal,
      discountAmount,
      taxAmount,
      tipAmount,
      total,
    };
  }, [items, selectedMember, applyMemberDiscount, taxRate, tipPercent, customTip]);

  const activeChannels = useMemo(() => {
    const unique = Array.from(new Set(items.map((i) => VERTICAL_LABEL[i.sourceVertical])));
    return unique.join(' · ');
  }, [items]);

  return (
    <aside className="w-[380px] xl:w-[400px] shrink-0 bg-white border-l border-slate-200 flex flex-col h-[calc(100vh-4rem)] sticky top-16">
      {/* Order Header */}
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900 truncate">
            {activeTableLabel ? `Check · ${activeTableLabel}` : 'Unified Order'}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 truncate">
            {items.length === 0
              ? 'Ready for Retail, Dining, or Golf items'
              : `${items.reduce((s, i) => s + i.quantity, 0)} items · ${activeChannels}`}
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors whitespace-nowrap shrink-0 px-2 py-1 rounded hover:bg-rose-50"
          >
            Clear
          </button>
        )}
      </div>

      {/* Member / Guest Attachment */}
      <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70">
        {selectedMember ? (
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <UserCheck className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {selectedMember.name}
                </p>
                <p className="text-xs text-slate-500 font-mono truncate">
                  {selectedMember.memberNumber} · {selectedMember.tier} · Folio{' '}
                  {formatCurrency(selectedMember.houseBalance)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onSelectMember(null)}
              aria-label="Detach member"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md hover:bg-slate-200/70 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setShowMemberPicker((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2 text-sm text-slate-700 bg-white border border-slate-200 rounded-lg hover:border-slate-300 transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <UserX className="w-4 h-4 text-slate-400 shrink-0" />
                <span>Walk-in Guest</span>
              </span>
              <span className="text-xs font-medium text-emerald-700 whitespace-nowrap shrink-0">
                Attach Member
              </span>
            </button>

            {showMemberPicker && (
              <div className="mt-2 bg-white border border-slate-200 rounded-lg p-2 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Search name or member #..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto pos-scroll divide-y divide-slate-100">
                  {filteredMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        onSelectMember(m.id);
                        setShowMemberPicker(false);
                        setMemberSearch('');
                      }}
                      className="w-full text-left px-2 py-2 hover:bg-slate-50 flex items-center justify-between gap-2 rounded"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-slate-900 truncate">
                          {m.name}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono truncate">
                          {m.memberNumber} · {m.tier}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono text-emerald-700 shrink-0">
                        {m.discountPercent > 0 ? `${m.discountPercent}% off` : 'Folio'}
                      </span>
                    </button>
                  ))}
                  {filteredMembers.length === 0 && (
                    <p className="text-xs text-slate-400 py-3 text-center">
                      No matching member
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Line Items */}
      <div className="flex-1 overflow-y-auto pos-scroll px-5 py-3 divide-y divide-slate-100">
        {items.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
            <p className="text-sm font-medium text-slate-700">
              No items on current order
            </p>
            <p className="text-xs text-slate-500 mt-1 max-w-[240px]">
              Add Pro Shop merchandise, load an open dining check, or check in a
              golf foursome to begin settlement.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div key={item.id} className="py-3 flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900 leading-snug">
                  {item.name}
                </p>
                <p className="text-xs text-slate-500 mt-0.5">
                  {VERTICAL_LABEL[item.sourceVertical]}
                  {item.note ? ` · ${item.note}` : ''}
                </p>
                <div className="flex items-center gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, -1)}
                    aria-label={`Decrease quantity for ${item.name}`}
                    className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="w-7 text-center text-xs font-mono font-medium tabular-nums text-slate-900">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => onUpdateQty(item.id, 1)}
                    aria-label={`Increase quantity for ${item.name}`}
                    className="w-7 h-7 rounded border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-100 transition-colors"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveItem(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="ml-1 p-1.5 text-slate-400 hover:text-rose-600 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="text-right shrink-0">
                <p className="text-sm font-mono font-medium tabular-nums text-slate-900">
                  {formatCurrency(item.unitPrice * item.quantity)}
                </p>
                {item.quantity > 1 && (
                  <p className="text-[11px] font-mono tabular-nums text-slate-400">
                    {formatCurrency(item.unitPrice)} ea
                  </p>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Tip, Discount & Summary Footer */}
      <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 space-y-3">
        {selectedMember && selectedMember.discountPercent > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600">
              Member Discount ({selectedMember.discountPercent}% Retail/Dining)
            </span>
            <button
              type="button"
              onClick={onToggleMemberDiscount}
              className={`px-2.5 py-1 rounded font-medium transition-colors ${
                applyMemberDiscount
                  ? 'bg-emerald-700 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {applyMemberDiscount ? 'Applied' : 'Apply'}
            </button>
          </div>
        )}

        {/* Tip Selector */}
        <div>
          <div className="flex items-center justify-between text-xs text-slate-500 mb-1.5">
            <span>Gratuity / Tip</span>
            <span className="font-mono tabular-nums text-slate-700">
              {formatCurrency(totals.tipAmount)}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-1 bg-slate-200/70 p-1 rounded-lg">
            {[0, 15, 18, 20].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => onSelectTipPercent(pct)}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  tipPercent === pct
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {pct === 0 ? 'None' : `${pct}%`}
              </button>
            ))}
            <button
              type="button"
              onClick={() => onSelectTipPercent('custom')}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                tipPercent === 'custom'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom
            </button>
          </div>
          {tipPercent === 'custom' && (
            <div className="mt-2 flex items-center gap-2">
              <span className="text-xs text-slate-500">Custom tip ($):</span>
              <input
                type="number"
                min={0}
                step={1}
                value={customTip}
                onChange={(e) => onChangeCustomTip(Number(e.target.value) || 0)}
                className="w-24 px-2.5 py-1 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
              />
            </div>
          )}
        </div>

        {/* Totals */}
        <div className="space-y-1.5 pt-2 border-t border-slate-200 text-sm">
          <div className="flex justify-between text-slate-600">
            <span>Subtotal</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.subtotal)}
            </span>
          </div>
          {totals.discountAmount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Member Privilege</span>
              <span className="font-mono tabular-nums">
                -{formatCurrency(totals.discountAmount)}
              </span>
            </div>
          )}
          <div className="flex justify-between text-slate-600">
            <span>Tax ({(taxRate * 100).toFixed(2)}%)</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.taxAmount)}
            </span>
          </div>
          <div className="flex justify-between text-base font-semibold text-slate-900 pt-1.5 border-t border-slate-200">
            <span>Total Due</span>
            <span className="font-mono tabular-nums">
              {formatCurrency(totals.total)}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={items.length === 0}
          onClick={onOpenPayment}
          className="w-full py-3 px-4 rounded-lg text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          {items.length === 0
            ? 'Add Items to Checkout'
            : `Collect ${formatCurrency(totals.total)}`}
        </button>
      </div>
    </aside>
  );
};
