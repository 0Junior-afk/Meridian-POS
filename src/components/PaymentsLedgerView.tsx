import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { Transaction, Vertical } from '../types/pos';
import { formatCurrency, formatTime } from '../utils/format';

interface PaymentsLedgerViewProps {
  transactions: Transaction[];
  onRefundTransaction: (id: string) => void;
}

const CHANNEL_FILTERS: { id: 'all' | Vertical; label: string }[] = [
  { id: 'all', label: 'All Channels' },
  { id: 'retail', label: 'Retail' },
  { id: 'hospitality', label: 'Hospitality' },
  { id: 'golf', label: 'Golf' },
];

const VERTICAL_LABELS: Record<Vertical, string> = {
  retail: 'Retail',
  hospitality: 'Hospitality',
  golf: 'Golf',
};

export const PaymentsLedgerView: React.FC<PaymentsLedgerViewProps> = ({
  transactions,
  onRefundTransaction,
}) => {
  const [search, setSearch] = useState('');
  const [channel, setChannel] = useState<'all' | Vertical>('all');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'settled' | 'refunded'
  >('all');
  const [inspectedId, setInspectedId] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const settled = transactions.filter((t) => t.status === 'settled');
    const grossVolume = settled.reduce((s, t) => s + t.total, 0);
    const cardVolume = settled
      .filter(
        (t) =>
          t.paymentMethod === 'card-tap' ||
          t.paymentMethod === 'card-chip' ||
          t.paymentMethod === 'split'
      )
      .reduce((s, t) => s + t.total, 0);
    const houseVolume = settled
      .filter((t) => t.paymentMethod === 'house-account')
      .reduce((s, t) => s + t.total, 0);
    const refundedVolume = transactions
      .filter((t) => t.status === 'refunded')
      .reduce((s, t) => s + (t.refundedAmount ?? t.total), 0);

    return {
      grossVolume,
      cardVolume,
      houseVolume,
      refundedVolume,
      settledCount: settled.length,
    };
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((txn) => {
      if (channel !== 'all' && !txn.verticals.includes(channel)) return false;
      if (statusFilter !== 'all' && txn.status !== statusFilter) return false;
      if (!q) return true;
      return (
        txn.receiptNumber.toLowerCase().includes(q) ||
        txn.id.toLowerCase().includes(q) ||
        txn.paymentSummary.toLowerCase().includes(q) ||
        (txn.memberName && txn.memberName.toLowerCase().includes(q))
      );
    });
  }, [transactions, channel, statusFilter, search]);

  const inspected = useMemo(
    () => transactions.find((t) => t.id === inspectedId) || null,
    [transactions, inspectedId]
  );

  const handleExportCsv = () => {
    const headers = [
      'Transaction ID',
      'Receipt',
      'Time',
      'Channels',
      'Customer',
      'Payment Method',
      'Status',
      'Subtotal',
      'Tax',
      'Tip',
      'Total',
    ];
    const rows = filtered.map((t) => [
      t.id,
      t.receiptNumber,
      t.timestamp,
      t.verticals.join(' / '),
      t.memberName || 'Walk-in Guest',
      t.paymentSummary,
      t.status,
      t.subtotal.toFixed(2),
      t.taxAmount.toFixed(2),
      t.tipAmount.toFixed(2),
      t.total.toFixed(2),
    ]);
    const csvContent = [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `meridian-ledger-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Net Settled Volume
          </p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.grossVolume)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {metrics.settledCount} settled orders today
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Card & Contactless Tap
          </p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.cardVolume)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Next-day automated clearing
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Member House Folios
          </p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.houseVolume)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Posted to monthly statements
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">
            Refunds & Voids
          </p>
          <p className="text-2xl font-mono font-semibold tabular-nums text-slate-900 mt-1">
            {formatCurrency(metrics.refundedVolume)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {transactions.filter((t) => t.status === 'refunded').length} refunded
            receipts
          </p>
        </div>
      </div>

      {/* Filters & Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Receipt, member, or last 4..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {CHANNEL_FILTERS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChannel(c.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  channel === c.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'settled' | 'refunded')
            }
            aria-label="Filter by status"
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700"
          >
            <option value="all">All Statuses</option>
            <option value="settled">Settled Only</option>
            <option value="refunded">Refunded Only</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5 text-slate-500" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">Receipt</th>
                <th className="py-3 px-4 whitespace-nowrap">Time</th>
                <th className="py-3 px-4 whitespace-nowrap">Channels</th>
                <th className="py-3 px-4">Guest / Member</th>
                <th className="py-3 px-4">Payment Tender</th>
                <th className="py-3 px-4 whitespace-nowrap">Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 text-center text-xs text-slate-500"
                  >
                    No transactions match the active filters.
                  </td>
                </tr>
              ) : (
                filtered.map((txn) => (
                  <tr
                    key={txn.id}
                    onClick={() => setInspectedId(txn.id)}
                    className="hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-900 whitespace-nowrap">
                      {txn.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs tabular-nums text-slate-500 whitespace-nowrap">
                      {formatTime(txn.timestamp)}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                      {txn.verticals.map((v) => VERTICAL_LABELS[v]).join(' · ')}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-900">
                      {txn.memberName || 'Walk-in Guest'}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {txn.paymentSummary}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {txn.status === 'settled' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Settled
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700">
                          <RotateCcw className="w-3.5 h-3.5" />
                          Refunded
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {formatCurrency(txn.total)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Receipt Inspector Modal / Drawer */}
      {inspected && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex justify-end">
          <div className="bg-white w-full max-w-md h-full border-l border-slate-200 flex flex-col justify-between p-6 overflow-y-auto pos-scroll">
            <div className="space-y-5">
              <div className="flex items-start justify-between border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-mono text-slate-500">
                    {inspected.id} · {inspected.authCode}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                    {inspected.receiptNumber}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectedId(null)}
                  aria-label="Close transaction inspector"
                  className="p-1.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500">Timestamp</span>
                  <span className="font-mono text-slate-900">
                    {formatTime(inspected.timestamp)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Customer / Folio</span>
                  <span className="font-medium text-slate-900">
                    {inspected.memberName || 'Walk-in Guest'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Tender</span>
                  <span className="text-slate-900">
                    {inspected.paymentSummary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status</span>
                  <span
                    className={`font-medium ${
                      inspected.status === 'settled'
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {inspected.status === 'settled' ? 'Settled' : 'Refunded'}
                  </span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 space-y-2.5">
                <p className="text-xs font-semibold text-slate-900">
                  Itemized Breakdown
                </p>
                <div className="divide-y divide-slate-100">
                  {inspected.items.map((item) => (
                    <div
                      key={item.id}
                      className="py-2 flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-medium text-slate-900">
                          {item.quantity}× {item.name}
                        </p>
                        <p className="text-slate-500">
                          {VERTICAL_LABELS[item.sourceVertical]}
                          {item.note ? ` · ${item.note}` : ''}
                        </p>
                      </div>
                      <span className="font-mono tabular-nums text-slate-900 shrink-0">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(inspected.subtotal)}
                  </span>
                </div>
                {inspected.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Member Discount</span>
                    <span className="font-mono tabular-nums">
                      -{formatCurrency(inspected.discountAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Tax</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(inspected.taxAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tip</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(inspected.tipAmount)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-slate-900 pt-2 border-t border-slate-200">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">
                    {formatCurrency(inspected.total)}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-5 border-t border-slate-200 flex items-center gap-2">
              {inspected.status === 'settled' && (
                <button
                  type="button"
                  onClick={() => onRefundTransaction(inspected.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Issue Full Refund</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="flex-1 px-4 py-2.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
