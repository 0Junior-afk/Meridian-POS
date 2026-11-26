import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Building,
  CheckCircle2,
  CreditCard,
  Loader2,
  Printer,
  Split,
  Wifi,
  X,
} from 'lucide-react';
import {
  CartItem,
  HardwareTerminal,
  MemberAccount,
  PaymentMethod,
  Transaction,
} from '../types/pos';
import { formatCurrency } from '../utils/format';

interface PaymentModalProps {
  items: CartItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  tipAmount: number;
  total: number;
  selectedMember: MemberAccount | null;
  terminals: HardwareTerminal[];
  onClose: () => void;
  onCompletePayment: (payload: {
    paymentMethod: PaymentMethod;
    paymentSummary: string;
    cardBrand?: 'Visa' | 'Mastercard' | 'Amex';
    cardLast4?: string;
    terminalId: string;
  }) => Transaction;
}

const TENDER_TABS: {
  id: PaymentMethod;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'card-tap', label: 'Card / Tap', icon: CreditCard },
  { id: 'split', label: 'Split Check', icon: Split },
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'house-account', label: 'House Folio', icon: Building },
];

export const PaymentModal: React.FC<PaymentModalProps> = ({
  items,
  subtotal,
  discountAmount,
  taxAmount,
  tipAmount,
  total,
  selectedMember,
  terminals,
  onClose,
  onCompletePayment,
}) => {
  const activeTerminals = useMemo(
    () => terminals.filter((t) => t.model !== 'Thermal Kitchen KDS'),
    [terminals]
  );

  const [method, setMethod] = useState<PaymentMethod>('card-tap');
  const [selectedTerminalId, setSelectedTerminalId] = useState<string>(
    activeTerminals[0]?.id || 'term-1'
  );
  const [cardInputMode, setCardInputMode] = useState<'tap' | 'chip'>('tap');
  const [splitWays, setSplitWays] = useState<number>(2);
  const [cashTendered, setCashTendered] = useState<string>(
    Math.ceil(total).toFixed(2)
  );
  const [processing, setProcessing] = useState(false);
  const [settledTransaction, setSettledTransaction] =
    useState<Transaction | null>(null);
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);

  const cashAmount = parseFloat(cashTendered) || 0;
  const cashChange = Math.max(0, Number((cashAmount - total).toFixed(2)));
  const cashInsufficient = method === 'cash' && cashAmount < total - 0.005;

  const houseCreditAvailable = selectedMember
    ? selectedMember.creditLimit - selectedMember.houseBalance
    : 0;
  const houseUnavailable =
    !selectedMember ||
    !selectedMember.houseChargeEnabled ||
    houseCreditAvailable < total;

  const handleAuthorize = () => {
    if (processing) return;
    if (cashInsufficient) return;
    if (method === 'house-account' && houseUnavailable) return;

    setProcessing(true);

    setTimeout(() => {
      const brands: ('Visa' | 'Mastercard' | 'Amex')[] = [
        'Visa',
        'Mastercard',
        'Amex',
      ];
      const chosenBrand = brands[Math.floor(Math.random() * brands.length)];
      const last4 = String(Math.floor(1000 + Math.random() * 9000));

      let resolvedMethod: PaymentMethod = method;
      let summary = '';
      let cardBrand: 'Visa' | 'Mastercard' | 'Amex' | undefined;
      let cardLast4: string | undefined;

      if (method === 'card-tap') {
        resolvedMethod = cardInputMode === 'tap' ? 'card-tap' : 'card-chip';
        cardBrand = chosenBrand;
        cardLast4 = last4;
        summary = `${cardInputMode === 'tap' ? 'Contactless Tap' : 'EMV Chip'} · ${chosenBrand} •••• ${last4}`;
      } else if (method === 'split') {
        cardBrand = chosenBrand;
        cardLast4 = last4;
        const perShare = total / splitWays;
        summary = `Split ${splitWays} ways (${formatCurrency(perShare)} ea) · ${chosenBrand} •••• ${last4}`;
      } else if (method === 'cash') {
        summary = `Cash Tender (${formatCurrency(cashAmount)} · ${formatCurrency(cashChange)} change)`;
      } else if (method === 'house-account' && selectedMember) {
        summary = `House Folio · #${selectedMember.memberNumber}`;
      }

      const txn = onCompletePayment({
        paymentMethod: resolvedMethod,
        paymentSummary: summary,
        cardBrand,
        cardLast4,
        terminalId: selectedTerminalId,
      });

      setProcessing(false);
      setSettledTransaction(txn);
    }, 550);
  };

  // Receipt Confirmation Screen
  if (settledTransaction) {
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
        <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-5">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0" />
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  Payment Approved
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {settledTransaction.receiptNumber} ·{' '}
                  {settledTransaction.authCode}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="p-1.5 text-slate-400 hover:text-slate-700"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3 text-sm">
            <div className="flex justify-between items-baseline">
              <span className="text-slate-600">Amount Settled</span>
              <span className="text-xl font-mono font-semibold tabular-nums text-slate-900">
                {formatCurrency(settledTransaction.total)}
              </span>
            </div>
            <p className="text-xs text-slate-600 border-t border-slate-200 pt-2.5">
              {settledTransaction.paymentSummary}
              {settledTransaction.memberName
                ? ` · ${settledTransaction.memberName}`
                : ''}
            </p>
            <div className="border-t border-slate-200 pt-2.5 space-y-1 max-h-36 overflow-y-auto pos-scroll">
              {settledTransaction.items.map((item) => (
                <div
                  key={item.id}
                  className="flex justify-between text-xs text-slate-600"
                >
                  <span className="truncate pr-2">
                    {item.quantity}× {item.name}
                  </span>
                  <span className="font-mono tabular-nums shrink-0">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {receiptNotice && (
            <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {receiptNotice}
            </p>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() =>
                setReceiptNotice(
                  'Thermal receipt queued to assigned counter printer.'
                )
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setReceiptNotice(
                  selectedMember
                    ? `Digital receipt sent to ${selectedMember.email}.`
                    : 'Digital receipt archived to Unified Ledger.'
                )
              }
              className="flex-1 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
            >
              Email Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Omnichannel Checkout
            </h3>
            <p className="text-xs text-slate-500">
              {items.reduce((s, i) => s + i.quantity, 0)} items
              {selectedMember ? ` · ${selectedMember.name}` : ' · Walk-in Guest'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close payment modal"
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Amount Due Summary */}
          <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs text-slate-300">Total Amount Due</p>
              <p className="text-2xl font-mono font-semibold tabular-nums mt-0.5">
                {formatCurrency(total)}
              </p>
            </div>
            <div className="text-right text-xs text-slate-300 font-mono tabular-nums space-y-0.5">
              <p>Subtotal: {formatCurrency(subtotal - discountAmount)}</p>
              <p>
                Tax: {formatCurrency(taxAmount)} · Tip: {formatCurrency(tipAmount)}
              </p>
            </div>
          </div>

          {/* Payment Tender Selector */}
          <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-100 rounded-lg">
            {TENDER_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = method === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMethod(tab.id)}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Card / Tap Panel */}
          {method === 'card-tap' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Assigned Card Reader
                  </label>
                  <select
                    value={selectedTerminalId}
                    onChange={(e) => setSelectedTerminalId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                  >
                    {activeTerminals.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.assignedZone})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Entry Mode
                  </label>
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setCardInputMode('tap')}
                      className={`py-1.5 text-xs font-medium rounded ${
                        cardInputMode === 'tap'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      Tap / NFC
                    </button>
                    <button
                      type="button"
                      onClick={() => setCardInputMode('chip')}
                      className={`py-1.5 text-xs font-medium rounded ${
                        cardInputMode === 'chip'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600'
                      }`}
                    >
                      EMV Chip
                    </button>
                  </div>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg p-4 flex items-center gap-3 bg-slate-50">
                <Wifi className="w-5 h-5 text-emerald-700 shrink-0 rotate-90" />
                <div className="text-xs text-slate-600">
                  <p className="font-medium text-slate-900">
                    {cardInputMode === 'tap'
                      ? 'Ready for Contactless Card, Apple Pay, or Google Wallet'
                      : 'Ready for EMV Chip Card Insertion'}
                  </p>
                  <p className="mt-0.5">
                    Click Authorize below to send {formatCurrency(total)} to the
                    selected Meridian terminal.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Split Check Panel */}
          {method === 'split' && (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-slate-600 mb-2">
                  Split Evenly Across Guests / Foursome
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 3, 4].map((ways) => (
                    <button
                      key={ways}
                      type="button"
                      onClick={() => setSplitWays(ways)}
                      className={`py-2.5 px-3 border rounded-lg text-left transition-colors ${
                        splitWays === ways
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <p className="text-xs font-semibold">{ways} Ways</p>
                      <p className="text-sm font-mono tabular-nums mt-0.5">
                        {formatCurrency(total / ways)} / ea
                      </p>
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Authorizing collects all {splitWays} equal card tenders and
                records a unified split settlement in the ledger.
              </p>
            </div>
          )}

          {/* Cash Panel */}
          {method === 'cash' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <label className="text-xs font-medium text-slate-700">
                  Cash Received ($)
                </label>
                <input
                  type="number"
                  min={0}
                  step={0.01}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  className="w-40 px-3 py-2 text-right text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {[
                  { label: 'Exact', value: total },
                  { label: '$20', value: 20 },
                  { label: '$50', value: 50 },
                  { label: '$100', value: 100 },
                  { label: '$200', value: 200 },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setCashTendered(preset.value.toFixed(2))}
                    className="px-3 py-1.5 text-xs font-mono font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-md"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-sm">
                <span className="text-slate-600">Change Due to Guest</span>
                <span
                  className={`font-mono font-semibold tabular-nums ${
                    cashInsufficient ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                >
                  {cashInsufficient
                    ? `Short ${formatCurrency(total - cashAmount)}`
                    : formatCurrency(cashChange)}
                </span>
              </div>
            </div>
          )}

          {/* House Account Folio Panel */}
          {method === 'house-account' && (
            <div className="space-y-3">
              {selectedMember ? (
                <div className="border border-slate-200 rounded-lg p-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Member Account</span>
                    <span className="font-medium text-slate-900">
                      {selectedMember.name} ({selectedMember.memberNumber})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Current Folio Balance</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(selectedMember.houseBalance)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Available Credit</span>
                    <span className="font-mono tabular-nums text-emerald-700 font-medium">
                      {formatCurrency(houseCreditAvailable)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-100">
                    <span className="text-slate-700 font-medium">
                      Projected Statement Balance
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900">
                      {formatCurrency(selectedMember.houseBalance + total)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="border border-amber-200 bg-amber-50 rounded-lg p-4 text-xs text-amber-900">
                  Attach a Club Member or Resort Guest in the right-hand
                  register dock to post charges to a House Folio.
                </div>
              )}
            </div>
          )}

          {/* Modal Footer CTA */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                processing ||
                cashInsufficient ||
                (method === 'house-account' && houseUnavailable)
              }
              onClick={handleAuthorize}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 rounded-lg transition-colors"
            >
              {processing && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {processing
                  ? 'Authorizing...'
                  : `Authorize ${formatCurrency(total)}`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
