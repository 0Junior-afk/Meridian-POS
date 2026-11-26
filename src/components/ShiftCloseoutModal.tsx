import React, { useMemo, useState } from 'react';
import { CheckCircle2, RotateCcw, X } from 'lucide-react';
import { Transaction, Venue } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface ShiftCloseoutModalProps {
  venue: Venue;
  transactions: Transaction[];
  onClose: () => void;
  onResetDemoData: () => void;
}

export const ShiftCloseoutModal: React.FC<ShiftCloseoutModalProps> = ({
  venue,
  transactions,
  onClose,
  onResetDemoData,
}) => {
  const settled = useMemo(
    () => transactions.filter((t) => t.status === 'settled'),
    [transactions]
  );

  const expectedCash = useMemo(() => {
    const startingBank = 300.0;
    const cashSales = settled
      .filter((t) => t.paymentMethod === 'cash')
      .reduce((s, t) => s + t.total, 0);
    return startingBank + cashSales;
  }, [settled]);

  const [countedCash, setCountedCash] = useState<string>(
    expectedCash.toFixed(2)
  );
  const [batchClosed, setBatchClosed] = useState(false);

  const retailSales = settled
    .filter((t) => t.verticals.includes('retail'))
    .reduce((s, t) => s + t.total, 0);
  const diningSales = settled
    .filter((t) => t.verticals.includes('hospitality'))
    .reduce((s, t) => s + t.total, 0);
  const golfSales = settled
    .filter((t) => t.verticals.includes('golf'))
    .reduce((s, t) => s + t.total, 0);

  const countedNum = parseFloat(countedCash) || 0;
  const variance = Number((countedNum - expectedCash).toFixed(2));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs text-slate-500">{venue.name}</p>
            <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
              Shift Closeout & Batch Reconciliation
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shift modal"
            className="p-1.5 text-slate-400 hover:text-slate-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Channel Breakdown */}
        <div className="grid grid-cols-3 gap-3">
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Retail</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
              {formatCurrency(retailSales)}
            </p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Hospitality</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
              {formatCurrency(diningSales)}
            </p>
          </div>
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
            <p className="text-xs text-slate-500">Golf & Fleet</p>
            <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 mt-0.5">
              {formatCurrency(golfSales)}
            </p>
          </div>
        </div>

        {/* Cash Drawer Count */}
        <div className="border border-slate-200 rounded-lg p-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">
              Expected Drawer (Incl. $300 Bank)
            </span>
            <span className="font-mono font-medium tabular-nums text-slate-900">
              {formatCurrency(expectedCash)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <label
              htmlFor="counted-cash"
              className="text-slate-600"
            >
              Actual Counted Cash ($)
            </label>
            <input
              id="counted-cash"
              type="number"
              step={0.01}
              value={countedCash}
              onChange={(e) => setCountedCash(e.target.value)}
              className="w-36 px-3 py-1.5 text-right font-mono tabular-nums border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
            />
          </div>
          <div className="flex justify-between pt-2 border-t border-slate-100 text-xs">
            <span className="text-slate-500">Drawer Variance</span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                variance === 0
                  ? 'text-emerald-700'
                  : variance > 0
                    ? 'text-amber-700'
                    : 'text-rose-700'
              }`}
            >
              {variance >= 0 ? `+${formatCurrency(variance)}` : formatCurrency(variance)}
            </span>
          </div>
        </div>

        {batchClosed && (
          <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-900 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Daily settlement batch submitted ({settled.length} transactions).
            </span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => {
              onResetDemoData();
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 border border-slate-200 rounded-lg hover:bg-slate-100"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Workspace Data</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => setBatchClosed(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
            >
              {batchClosed ? 'Batch Submitted' : 'Submit Settlement Batch'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
