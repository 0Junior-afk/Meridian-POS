import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Flame,
  Plus,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import {
  CartItem,
  HospitalityMenuItem,
  HospitalityTable,
  MemberAccount,
} from '../types/pos';
import { formatCurrency } from '../utils/format';

interface HospitalityFloorViewProps {
  tables: HospitalityTable[];
  menuItems: HospitalityMenuItem[];
  members: MemberAccount[];
  onUpdateTable: (table: HospitalityTable) => void;
  onLoadTableToRegister: (table: HospitalityTable) => void;
}

const ZONES = [
  'All Zones',
  'Main Dining',
  'Terrace Patio',
  'Clubhouse Bar',
] as const;

const MENU_CATEGORIES = [
  'All',
  'Starters',
  'Mains',
  'Cocktails',
  'Draft & Wine',
  'Grab & Go',
] as const;

export const HospitalityFloorView: React.FC<HospitalityFloorViewProps> = ({
  tables,
  menuItems,
  members,
  onUpdateTable,
  onLoadTableToRegister,
}) => {
  const [zone, setZone] = useState<(typeof ZONES)[number]>('All Zones');
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [menuCategory, setMenuCategory] =
    useState<(typeof MENU_CATEGORIES)[number]>('All');
  const [modifierTarget, setModifierTarget] =
    useState<HospitalityMenuItem | null>(null);
  const [kitchenBanner, setKitchenBanner] = useState<string | null>(null);

  const selectedTable = useMemo(
    () => tables.find((t) => t.id === selectedTableId) || null,
    [tables, selectedTableId]
  );

  const filteredTables = useMemo(() => {
    if (zone === 'All Zones') return tables;
    return tables.filter((t) => t.zone === zone);
  }, [tables, zone]);

  const filteredMenu = useMemo(() => {
    if (menuCategory === 'All') return menuItems;
    return menuItems.filter((m) => m.category === menuCategory);
  }, [menuItems, menuCategory]);

  const getMemberName = (memberId?: string) =>
    members.find((m) => m.id === memberId)?.name;

  const getTableSubtotal = (table: HospitalityTable) =>
    table.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const handleOpenOrSelectTable = (table: HospitalityTable) => {
    if (table.status === 'available') {
      const opened: HospitalityTable = {
        ...table,
        status: 'occupied',
        guestCount: Math.min(2, table.seats),
        openedAt: new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
        }),
      };
      onUpdateTable(opened);
    }
    setSelectedTableId(table.id);
    setKitchenBanner(null);
  };

  const handleAddMenuItemToTable = (
    item: HospitalityMenuItem,
    modifier?: string
  ) => {
    if (!selectedTable) return;
    const existingIndex = selectedTable.items.findIndex(
      (i) => i.name === item.name && i.note === modifier && i.kitchenStatus === 'unsent'
    );
    let updatedItems: CartItem[];
    if (existingIndex >= 0) {
      updatedItems = selectedTable.items.map((entry, idx) =>
        idx === existingIndex
          ? { ...entry, quantity: entry.quantity + 1 }
          : entry
      );
    } else {
      updatedItems = [
        ...selectedTable.items,
        {
          id: `ti-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          sourceVertical: 'hospitality',
          sourceRefId: selectedTable.id,
          name: item.name,
          unitPrice: item.price,
          quantity: 1,
          note: modifier,
          taxable: item.taxable,
          kitchenStatus: 'unsent',
        },
      ];
    }
    onUpdateTable({
      ...selectedTable,
      status: 'occupied',
      items: updatedItems,
    });
    setModifierTarget(null);
  };

  const handleFireKitchen = () => {
    if (!selectedTable) return;
    const unsentCount = selectedTable.items.filter(
      (i) => i.kitchenStatus === 'unsent'
    ).length;
    if (unsentCount === 0) return;

    const updatedItems = selectedTable.items.map((item) =>
      item.kitchenStatus === 'unsent'
        ? { ...item, kitchenStatus: 'fired' as const }
        : item
    );
    onUpdateTable({ ...selectedTable, items: updatedItems });
    setKitchenBanner(
      `Fired ${unsentCount} ${unsentCount === 1 ? 'course' : 'courses'} to Kitchen & Bar KDS for ${selectedTable.label}.`
    );
  };

  const handleDropCheck = () => {
    if (!selectedTable) return;
    onUpdateTable({ ...selectedTable, status: 'check-dropped' });
  };

  const handleUpdateGuestCount = (delta: number) => {
    if (!selectedTable) return;
    const next = Math.max(
      1,
      Math.min(selectedTable.seats, selectedTable.guestCount + delta)
    );
    onUpdateTable({ ...selectedTable, guestCount: next });
  };

  const handleRemoveTableItem = (itemId: string) => {
    if (!selectedTable) return;
    const nextItems = selectedTable.items.filter((i) => i.id !== itemId);
    onUpdateTable({
      ...selectedTable,
      items: nextItems,
      status: nextItems.length === 0 ? 'occupied' : selectedTable.status,
    });
  };

  const handleReleaseEmptyTable = () => {
    if (!selectedTable || selectedTable.items.length > 0) return;
    onUpdateTable({
      ...selectedTable,
      status: 'available',
      guestCount: 0,
      openedAt: undefined,
      memberId: undefined,
    });
    setSelectedTableId(null);
  };

  // Detailed Table Check + Menu Entry View
  if (selectedTable) {
    const unsentCount = selectedTable.items.filter(
      (i) => i.kitchenStatus === 'unsent'
    ).length;
    const tableSubtotal = getTableSubtotal(selectedTable);

    return (
      <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedTableId(null)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Floor Map</span>
            </button>
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                {selectedTable.label} · {selectedTable.zone}
              </h2>
              <p className="text-xs text-slate-500">
                Server: {selectedTable.serverName} ·{' '}
                {selectedTable.guestCount} guests · Opened{' '}
                {selectedTable.openedAt || 'Just now'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedTable.items.length === 0 && (
              <button
                type="button"
                onClick={handleReleaseEmptyTable}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
              >
                Close Empty Table
              </button>
            )}
            <button
              type="button"
              disabled={unsentCount === 0}
              onClick={handleFireKitchen}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-100 border border-amber-300 rounded-lg hover:bg-amber-200 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>
                Fire to Kitchen ({unsentCount})
              </span>
            </button>
            <button
              type="button"
              disabled={selectedTable.items.length === 0}
              onClick={handleDropCheck}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 disabled:opacity-45 transition-colors whitespace-nowrap"
            >
              Print / Drop Check
            </button>
            <button
              type="button"
              disabled={selectedTable.items.length === 0}
              onClick={() => onLoadTableToRegister(selectedTable)}
              className="px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg disabled:bg-slate-200 disabled:text-slate-400 transition-colors whitespace-nowrap"
            >
              Load Check to Register ({formatCurrency(tableSubtotal)})
            </button>
          </div>
        </div>

        {kitchenBanner && (
          <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-900 flex items-center justify-between">
            <span className="flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-700" />
              {kitchenBanner}
            </span>
            <button
              type="button"
              onClick={() => setKitchenBanner(null)}
              className="text-emerald-700 hover:text-emerald-900"
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left: Menu Order Pad */}
          <div className="xl:col-span-7 space-y-4">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
              {MENU_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setMenuCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    menuCategory === cat
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {filteredMenu.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    item.modifiers && item.modifiers.length > 0
                      ? setModifierTarget(item)
                      : handleAddMenuItemToTable(item)
                  }
                  className="text-left bg-white border border-slate-200 rounded-xl p-4 hover:border-slate-400 hover:bg-slate-50/70 transition-colors flex flex-col justify-between gap-3"
                >
                  <div>
                    <p className="text-xs text-slate-500">
                      {item.category} · {item.prepStation}
                    </p>
                    <h3 className="text-sm font-semibold text-slate-900 mt-1">
                      {item.name}
                    </h3>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                    <span className="text-sm font-mono font-semibold tabular-nums text-slate-900">
                      {formatCurrency(item.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <Plus className="w-3.5 h-3.5" />
                      Add
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Active Table Ticket */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Table Ticket
                </h3>
                <p className="text-xs text-slate-500">
                  {selectedTable.status === 'check-dropped'
                    ? 'Check dropped at table'
                    : 'Open dining check'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600">
                <Users className="w-3.5 h-3.5 text-slate-400" />
                <button
                  type="button"
                  onClick={() => handleUpdateGuestCount(-1)}
                  className="w-6 h-6 border border-slate-200 rounded hover:bg-slate-100"
                >
                  -
                </button>
                <span className="font-mono tabular-nums w-4 text-center">
                  {selectedTable.guestCount}
                </span>
                <button
                  type="button"
                  onClick={() => handleUpdateGuestCount(1)}
                  className="w-6 h-6 border border-slate-200 rounded hover:bg-slate-100"
                >
                  +
                </button>
              </div>
            </div>

            {selectedTable.items.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">
                Tap any menu item to start this table’s ticket.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {selectedTable.items.map((item) => (
                  <div
                    key={item.id}
                    className="py-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900">
                        <span className="font-mono text-xs text-slate-500 mr-1.5">
                          {item.quantity}×
                        </span>
                        {item.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.kitchenStatus === 'unsent'
                          ? 'Held · Not sent'
                          : item.kitchenStatus === 'fired'
                            ? 'Fired to prep'
                            : 'Served / Ready'}
                        {item.note ? ` · ${item.note}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-sm font-mono tabular-nums text-slate-900">
                        {formatCurrency(item.unitPrice * item.quantity)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveTableItem(item.id)}
                        aria-label={`Remove ${item.name}`}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-sm font-semibold text-slate-900">
              <span>Check Subtotal</span>
              <span className="font-mono tabular-nums">
                {formatCurrency(tableSubtotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Modifier Selector Modal */}
        {modifierTarget && (
          <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500">
                    {modifierTarget.category} · {modifierTarget.prepStation}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {modifierTarget.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModifierTarget(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                <button
                  type="button"
                  onClick={() => handleAddMenuItemToTable(modifierTarget)}
                  className="px-4 py-2.5 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 text-left"
                >
                  Standard Preparation (No Modifiers)
                </button>
                {modifierTarget.modifiers?.map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => handleAddMenuItemToTable(modifierTarget, mod)}
                    className="px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-200 rounded-lg hover:bg-emerald-50 hover:border-emerald-600 text-left"
                  >
                    {mod}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // Floor Map Grid
  return (
    <div className="p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {ZONES.map((z) => (
            <button
              key={z}
              type="button"
              onClick={() => setZone(z)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                zone === z
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {z}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          {tables.filter((t) => t.status !== 'available').length} active tables ·{' '}
          {tables.filter((t) => t.status === 'available').length} open
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTables.map((table) => {
          const subtotal = getTableSubtotal(table);
          const memberName = getMemberName(table.memberId);
          const isOccupied = table.status === 'occupied';
          const isCheckDropped = table.status === 'check-dropped';
          const isAvailable = table.status === 'available';

          return (
            <div
              key={table.id}
              className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
                isCheckDropped
                  ? 'border-amber-300 bg-amber-50/30'
                  : isOccupied
                    ? 'border-emerald-300'
                    : 'border-slate-200'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">
                    {table.zone} · {table.seats} seats
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                    {table.label}
                  </h3>
                </div>
                <span
                  className={`text-xs font-medium ${
                    isAvailable
                      ? 'text-slate-500'
                      : isCheckDropped
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {isAvailable
                    ? 'Available'
                    : isCheckDropped
                      ? 'Check Dropped'
                      : 'Seated'}
                </span>
              </div>

              {isAvailable ? (
                <div className="py-2 text-xs text-slate-500">
                  Assigned server: {table.serverName}
                </div>
              ) : (
                <div className="space-y-1 text-xs text-slate-600">
                  <p>
                    {table.guestCount} guests · Server {table.serverName} ·{' '}
                    {table.openedAt}
                  </p>
                  {memberName && (
                    <p className="font-medium text-slate-800">
                      Member: {memberName}
                    </p>
                  )}
                  <p className="text-sm font-mono font-semibold tabular-nums text-slate-900 pt-1">
                    {formatCurrency(subtotal)}{' '}
                    <span className="text-xs font-sans font-normal text-slate-500">
                      ({table.items.reduce((s, i) => s + i.quantity, 0)} items)
                    </span>
                  </p>
                </div>
              )}

              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleOpenOrSelectTable(table)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Utensils className="w-3.5 h-3.5 text-slate-600" />
                  <span>{isAvailable ? 'Seat Table' : 'Edit Order'}</span>
                </button>
                {!isAvailable && table.items.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onLoadTableToRegister(table)}
                    className="flex-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Settle Check
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
