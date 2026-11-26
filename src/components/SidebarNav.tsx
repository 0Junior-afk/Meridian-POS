import React, { useState } from 'react';
import {
  Building2,
  CreditCard,
  Flag,
  HardDrive,
  ShoppingBag,
  UtensilsCrossed,
} from 'lucide-react';
import { Venue, VenueId, WorkspaceView } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface SidebarNavProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  venues: Venue[];
  activeVenueId: VenueId;
  onSelectVenue: (id: VenueId) => void;
  dailyGross: number;
  settledCount: number;
  openTablesCount: number;
  unpaidTeeCount: number;
}

const OPERATOR_AVATAR =
  '/src/assets/images/avatar_ops_director_1795719222310.jpg';

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeView,
  onSelectView,
  venues,
  activeVenueId,
  onSelectVenue,
  dailyGross,
  settledCount,
  openTablesCount,
  unpaidTeeCount,
}) => {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const navItems: {
    id: WorkspaceView;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    meta?: string;
  }[] = [
    {
      id: 'retail',
      label: 'Retail Register',
      icon: ShoppingBag,
      meta: 'Pro Shop',
    },
    {
      id: 'hospitality',
      label: 'Hospitality Floor',
      icon: UtensilsCrossed,
      meta: openTablesCount > 0 ? `${openTablesCount} open` : 'Clear',
    },
    {
      id: 'golf',
      label: 'Golf Tee Sheet',
      icon: Flag,
      meta: unpaidTeeCount > 0 ? `${unpaidTeeCount} due` : 'Settled',
    },
    {
      id: 'ledger',
      label: 'Payments & Ledger',
      icon: CreditCard,
      meta: `${settledCount} txns`,
    },
    {
      id: 'hardware',
      label: 'Hardware & Terminals',
      icon: HardDrive,
      meta: '5 paired',
    },
  ];

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-slate-200 flex flex-col justify-between min-h-screen select-none">
      <div>
        {/* Single-line Brand Wordmark */}
        <div className="h-16 px-5 flex items-center border-b border-slate-200">
          <button
            type="button"
            onClick={() => onSelectView('retail')}
            className="text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 rounded"
          >
            Meridian
          </button>
        </div>

        {/* Venue Location Switcher */}
        <div className="px-4 pt-4 pb-3 border-b border-slate-100">
          <label
            htmlFor="venue-select"
            className="block text-xs font-medium text-slate-500 mb-1.5"
          >
            Active Property
          </label>
          <div className="relative">
            <Building2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              id="venue-select"
              value={activeVenueId}
              onChange={(e) => onSelectVenue(e.target.value as VenueId)}
              className="w-full pl-9 pr-3 py-2 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 cursor-pointer"
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Workspace Navigation */}
        <nav className="p-3 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-emerald-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.meta && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ml-2 ${
                      isActive ? 'text-slate-300' : 'text-slate-400'
                    }`}
                  >
                    {item.meta}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Shift Summary & Operator Identity */}
      <div className="border-t border-slate-200 p-4 space-y-4">
        <div className="flex items-baseline justify-between">
          <span className="text-xs text-slate-500">Shift Gross</span>
          <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
            {formatCurrency(dailyGross)}
          </span>
        </div>

        <div className="flex items-center gap-3 pt-2 border-t border-slate-100">
          {avatarFailed ? (
            <div className="w-9 h-9 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center text-xs font-semibold shrink-0">
              CV
            </div>
          ) : (
            <img
              src={OPERATOR_AVATAR}
              alt="Claire Vance, Operations Director"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
            />
          )}
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              Claire Vance
            </p>
            <p className="text-xs text-slate-500 truncate">
              Operations Director
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
};
