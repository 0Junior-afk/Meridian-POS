import React, { useEffect, useMemo, useState } from 'react';
import { Menu, ShoppingCart, X } from 'lucide-react';
import { CheckoutDock } from './components/CheckoutDock';
import { GolfTeeSheetView } from './components/GolfTeeSheetView';
import { HardwareTerminalsView } from './components/HardwareTerminalsView';
import { HospitalityFloorView } from './components/HospitalityFloorView';
import { PaymentModal } from './components/PaymentModal';
import { PaymentsLedgerView } from './components/PaymentsLedgerView';
import { RetailRegisterView } from './components/RetailRegisterView';
import { ShiftCloseoutModal } from './components/ShiftCloseoutModal';
import { SidebarNav } from './components/SidebarNav';
import {
  INITIAL_MEMBERS,
  INITIAL_MENU_ITEMS,
  INITIAL_RETAIL_ITEMS,
  INITIAL_TABLES,
  INITIAL_TEE_SHEET,
  INITIAL_TERMINALS,
  INITIAL_TRANSACTIONS,
  VENUES,
} from './data/seedData';
import {
  CartItem,
  HardwareTerminal,
  HospitalityTable,
  MemberAccount,
  PaymentMethod,
  RetailItem,
  TeeTimeSlot,
  Transaction,
  VenueId,
  Vertical,
  WorkspaceView,
} from './types/pos';
import { generateAuthCode, generateReceiptNumber } from './utils/format';

const STORAGE_KEY = 'meridian_pos_state_v1';

interface PersistedState {
  activeVenueId: VenueId;
  retailItems: RetailItem[];
  tables: HospitalityTable[];
  teeSheet: TeeTimeSlot[];
  members: MemberAccount[];
  transactions: Transaction[];
  terminals: HardwareTerminal[];
}

function loadPersistedState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (
        parsed.retailItems &&
        parsed.tables &&
        parsed.teeSheet &&
        parsed.members &&
        parsed.transactions &&
        parsed.terminals
      ) {
        return {
          activeVenueId: parsed.activeVenueId || 'ridge-club',
          retailItems: parsed.retailItems,
          tables: parsed.tables,
          teeSheet: parsed.teeSheet,
          members: parsed.members,
          transactions: parsed.transactions,
          terminals: parsed.terminals,
        };
      }
    }
  } catch {
    // Fall back to seed data
  }
  return {
    activeVenueId: 'ridge-club',
    retailItems: INITIAL_RETAIL_ITEMS,
    tables: INITIAL_TABLES,
    teeSheet: INITIAL_TEE_SHEET,
    members: INITIAL_MEMBERS,
    transactions: INITIAL_TRANSACTIONS,
    terminals: INITIAL_TERMINALS,
  };
}

const VIEW_TITLES: Record<WorkspaceView, string> = {
  retail: 'Retail Register',
  hospitality: 'Hospitality Floor',
  golf: 'Golf Tee Sheet',
  ledger: 'Payments & Ledger',
  hardware: 'Hardware & Terminals',
};

export default function App() {
  const [initial] = useState<PersistedState>(() => loadPersistedState());

  const [activeView, setActiveView] = useState<WorkspaceView>('retail');
  const [activeVenueId, setActiveVenueId] = useState<VenueId>(
    initial.activeVenueId
  );
  const [retailItems, setRetailItems] = useState<RetailItem[]>(
    initial.retailItems
  );
  const [tables, setTables] = useState<HospitalityTable[]>(initial.tables);
  const [teeSheet, setTeeSheet] = useState<TeeTimeSlot[]>(initial.teeSheet);
  const [members, setMembers] = useState<MemberAccount[]>(initial.members);
  const [transactions, setTransactions] = useState<Transaction[]>(
    initial.transactions
  );
  const [terminals, setTerminals] = useState<HardwareTerminal[]>(
    initial.terminals
  );

  // Unified Checkout Cart State
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [applyMemberDiscount, setApplyMemberDiscount] = useState(true);
  const [tipPercent, setTipPercent] = useState<number | 'custom'>(0);
  const [customTip, setCustomTip] = useState<number>(0);
  const [loadedTableId, setLoadedTableId] = useState<string | null>(null);

  // Modals & Responsive Drawers
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showShiftModal, setShowShiftModal] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  // Persist workspace state
  useEffect(() => {
    try {
      const payload: PersistedState = {
        activeVenueId,
        retailItems,
        tables,
        teeSheet,
        members,
        transactions,
        terminals,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    activeVenueId,
    retailItems,
    tables,
    teeSheet,
    members,
    transactions,
    terminals,
  ]);

  const activeVenue = useMemo(
    () => VENUES.find((v) => v.id === activeVenueId) || VENUES[0],
    [activeVenueId]
  );

  const selectedMember = useMemo(
    () => members.find((m) => m.id === selectedMemberId) || null,
    [members, selectedMemberId]
  );

  const loadedTable = useMemo(
    () => tables.find((t) => t.id === loadedTableId) || null,
    [tables, loadedTableId]
  );

  const dailyGross = useMemo(
    () =>
      transactions
        .filter((t) => t.status === 'settled')
        .reduce((sum, t) => sum + t.total, 0),
    [transactions]
  );

  const settledCount = useMemo(
    () => transactions.filter((t) => t.status === 'settled').length,
    [transactions]
  );

  const openTablesCount = useMemo(
    () => tables.filter((t) => t.status !== 'available').length,
    [tables]
  );

  const unpaidTeeCount = useMemo(
    () =>
      teeSheet.filter((slot) => slot.players.some((p) => !p.paid)).length,
    [teeSheet]
  );

  // Cart Calculations (shared with PaymentModal)
  const cartTotals = useMemo(() => {
    const subtotal = cart.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const discountRate =
      selectedMember && applyMemberDiscount
        ? selectedMember.discountPercent / 100
        : 0;
    const retailAndFoodSubtotal = cart
      .filter((i) => i.sourceVertical !== 'golf')
      .reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
    const discountAmount = Number(
      (retailAndFoodSubtotal * discountRate).toFixed(2)
    );

    const taxableAmount = cart
      .filter((i) => i.taxable)
      .reduce((sum, i) => {
        const line = i.unitPrice * i.quantity;
        const discounted =
          i.sourceVertical !== 'golf' ? line * (1 - discountRate) : line;
        return sum + discounted;
      }, 0);

    const taxAmount = Number((taxableAmount * activeVenue.taxRate).toFixed(2));
    const netBeforeTip = Math.max(0, subtotal - discountAmount);
    const tipAmount =
      tipPercent === 'custom'
        ? Math.max(0, customTip)
        : Number((netBeforeTip * (tipPercent / 100)).toFixed(2));
    const total = Number((netBeforeTip + taxAmount + tipAmount).toFixed(2));

    return { subtotal, discountAmount, taxAmount, tipAmount, total };
  }, [
    cart,
    selectedMember,
    applyMemberDiscount,
    activeVenue.taxRate,
    tipPercent,
    customTip,
  ]);

  const handleAddToCart = (newItem: Omit<CartItem, 'id'>) => {
    setCart((prev) => {
      const existing = prev.find(
        (i) =>
          i.sourceVertical === newItem.sourceVertical &&
          i.sourceRefId === newItem.sourceRefId &&
          i.name === newItem.name &&
          i.note === newItem.note
      );
      if (existing) {
        return prev.map((i) =>
          i.id === existing.id
            ? { ...i, quantity: i.quantity + newItem.quantity }
            : i
        );
      }
      return [
        ...prev,
        {
          ...newItem,
          id: `ci-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        },
      ];
    });
  };

  const handleAddItemsBatchToRegister = (
    items: Omit<CartItem, 'id'>[],
    memberId?: string
  ) => {
    items.forEach((item) => handleAddToCart(item));
    if (memberId && !selectedMemberId) {
      setSelectedMemberId(memberId);
    }
  };

  const handleLoadTableToRegister = (table: HospitalityTable) => {
    if (table.items.length === 0) return;
    setLoadedTableId(table.id);
    if (table.memberId) {
      setSelectedMemberId(table.memberId);
    }
    // Replace or merge table items cleanly without duplicating the same table check
    setCart((prev) => {
      const nonTableItems = prev.filter((i) => i.sourceRefId !== table.id);
      const tableLines = table.items.map((ti) => ({
        ...ti,
        id: `ci-${ti.id}`,
      }));
      return [...nonTableItems, ...tableLines];
    });
    if (tipPercent === 0) {
      setTipPercent(18);
    }
  };

  const handleUpdateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearCart = () => {
    setCart([]);
    setLoadedTableId(null);
    setTipPercent(0);
    setCustomTip(0);
  };

  const handleCompletePayment = (payload: {
    paymentMethod: PaymentMethod;
    paymentSummary: string;
    cardBrand?: 'Visa' | 'Mastercard' | 'Amex';
    cardLast4?: string;
    terminalId: string;
  }): Transaction => {
    const verticals: Vertical[] = Array.from(
      new Set(cart.map((i) => i.sourceVertical))
    );

    const newTxn: Transaction = {
      id: `TXN-${Math.floor(90420 + transactions.length)}`,
      receiptNumber: generateReceiptNumber(transactions.length),
      timestamp: new Date().toISOString(),
      locationId: activeVenueId,
      verticals,
      items: cart.map((c) => ({ ...c })),
      subtotal: cartTotals.subtotal,
      discountAmount: cartTotals.discountAmount,
      taxAmount: cartTotals.taxAmount,
      tipAmount: cartTotals.tipAmount,
      total: cartTotals.total,
      paymentMethod: payload.paymentMethod,
      paymentSummary: payload.paymentSummary,
      cardBrand: payload.cardBrand,
      cardLast4: payload.cardLast4,
      authCode:
        payload.paymentMethod === 'cash'
          ? 'CASH-DRW1'
          : payload.paymentMethod === 'house-account'
            ? `FOLIO-${selectedMember?.memberNumber || '0000'}`
            : generateAuthCode(),
      memberId: selectedMember?.id,
      memberName: selectedMember?.name,
      status: 'settled',
      terminalId: payload.terminalId,
    };

    // 1. Prepend transaction to unified ledger
    setTransactions((prev) => [newTxn, ...prev]);

    // 2. Deduct Retail inventory
    setRetailItems((prev) =>
      prev.map((sku) => {
        const soldQty = cart
          .filter(
            (c) => c.sourceVertical === 'retail' && c.sourceRefId === sku.id
          )
          .reduce((s, c) => s + c.quantity, 0);
        if (soldQty === 0) return sku;
        return { ...sku, stock: Math.max(0, sku.stock - soldQty) };
      })
    );

    // 3. Close settled Hospitality tables
    const settledTableIds = new Set(
      cart
        .filter((c) => c.sourceVertical === 'hospitality')
        .map((c) => c.sourceRefId)
    );
    if (settledTableIds.size > 0) {
      setTables((prev) =>
        prev.map((t) =>
          settledTableIds.has(t.id)
            ? {
                ...t,
                status: 'available',
                guestCount: 0,
                openedAt: undefined,
                memberId: undefined,
                items: [],
              }
            : t
        )
      );
    }

    // 4. Mark Golf tee sheet slots as paid & checked-in
    const settledTeeIds = new Set(
      cart.filter((c) => c.sourceVertical === 'golf').map((c) => c.sourceRefId)
    );
    if (settledTeeIds.size > 0) {
      setTeeSheet((prev) =>
        prev.map((slot) =>
          settledTeeIds.has(slot.id)
            ? {
                ...slot,
                status: 'checked-in',
                players: slot.players.map((p) => ({ ...p, paid: true })),
              }
            : slot
        )
      );
    }

    // 5. Increment Member House Folio balance if charged to House Account
    if (payload.paymentMethod === 'house-account' && selectedMember) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === selectedMember.id
            ? {
                ...m,
                houseBalance: Number(
                  (m.houseBalance + cartTotals.total).toFixed(2)
                ),
              }
            : m
        )
      );
    }

    // 6. Update Terminal daily volume
    setTerminals((prev) =>
      prev.map((term) =>
        term.id === payload.terminalId
          ? {
              ...term,
              dailyVolume: Number(
                (term.dailyVolume + cartTotals.total).toFixed(2)
              ),
              lastPingAt: 'Just now',
            }
          : term
      )
    );

    // 7. Reset current order state
    setCart([]);
    setLoadedTableId(null);
    setSelectedMemberId(null);
    setTipPercent(0);
    setCustomTip(0);

    return newTxn;
  };

  const handleRefundTransaction = (txnId: string) => {
    const target = transactions.find((t) => t.id === txnId);
    if (!target || target.status === 'refunded') return;

    setTransactions((prev) =>
      prev.map((t) =>
        t.id === txnId
          ? { ...t, status: 'refunded', refundedAmount: t.total }
          : t
      )
    );

    if (target.paymentMethod === 'house-account' && target.memberId) {
      setMembers((prev) =>
        prev.map((m) =>
          m.id === target.memberId
            ? {
                ...m,
                houseBalance: Math.max(
                  0,
                  Number((m.houseBalance - target.total).toFixed(2))
                ),
              }
            : m
        )
      );
    }
  };

  const handleResetDemoData = () => {
    setActiveVenueId('ridge-club');
    setRetailItems(INITIAL_RETAIL_ITEMS);
    setTables(INITIAL_TABLES);
    setTeeSheet(INITIAL_TEE_SHEET);
    setMembers(INITIAL_MEMBERS);
    setTransactions(INITIAL_TRANSACTIONS);
    setTerminals(INITIAL_TERMINALS);
    setCart([]);
    setSelectedMemberId(null);
    setLoadedTableId(null);
    setTipPercent(0);
    setCustomTip(0);
    localStorage.removeItem(STORAGE_KEY);
  };

  const showCheckoutDock =
    activeView === 'retail' ||
    activeView === 'hospitality' ||
    activeView === 'golf';

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block">
        <SidebarNav
          activeView={activeView}
          onSelectView={setActiveView}
          venues={VENUES}
          activeVenueId={activeVenueId}
          onSelectVenue={setActiveVenueId}
          dailyGross={dailyGross}
          settledCount={settledCount}
          openTablesCount={openTablesCount}
          unpaidTeeCount={unpaidTeeCount}
        />
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <div className="relative z-10">
            <SidebarNav
              activeView={activeView}
              onSelectView={(v) => {
                setActiveView(v);
                setMobileNavOpen(false);
              }}
              venues={VENUES}
              activeVenueId={activeVenueId}
              onSelectVenue={setActiveVenueId}
              dailyGross={dailyGross}
              settledCount={settledCount}
              openTablesCount={openTablesCount}
              unpaidTeeCount={unpaidTeeCount}
            />
          </div>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary action on right */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-6 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 truncate hidden sm:inline">
                {activeVenue.name}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {showCheckoutDock && (
              <button
                type="button"
                onClick={() => setMobileCartOpen(true)}
                className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-emerald-700 rounded-lg whitespace-nowrap"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>
                  Order ({cart.reduce((s, i) => s + i.quantity, 0)})
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowShiftModal(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Shift Closeout
            </button>
          </div>
        </header>

        {/* Active Workspace + Unified Checkout Dock */}
        <div className="flex-1 flex min-w-0">
          <main className="flex-1 min-w-0 overflow-y-auto">
            {activeView === 'retail' && (
              <RetailRegisterView
                items={retailItems}
                onAddToCart={handleAddToCart}
              />
            )}

            {activeView === 'hospitality' && (
              <HospitalityFloorView
                tables={tables}
                menuItems={INITIAL_MENU_ITEMS}
                members={members}
                onUpdateTable={(updated) =>
                  setTables((prev) =>
                    prev.map((t) => (t.id === updated.id ? updated : t))
                  )
                }
                onLoadTableToRegister={handleLoadTableToRegister}
              />
            )}

            {activeView === 'golf' && (
              <GolfTeeSheetView
                teeSheet={teeSheet}
                courses={activeVenue.courses}
                members={members}
                onUpdateTeeSlot={(updated) =>
                  setTeeSheet((prev) =>
                    prev.map((s) => (s.id === updated.id ? updated : s))
                  )
                }
                onAddItemsToRegister={handleAddItemsBatchToRegister}
              />
            )}

            {activeView === 'ledger' && (
              <PaymentsLedgerView
                transactions={transactions}
                onRefundTransaction={handleRefundTransaction}
              />
            )}

            {activeView === 'hardware' && (
              <HardwareTerminalsView
                terminals={terminals}
                activeVenue={activeVenue}
                onUpdateTerminal={(updated) =>
                  setTerminals((prev) =>
                    prev.map((t) => (t.id === updated.id ? updated : t))
                  )
                }
              />
            )}
          </main>

          {/* Desktop Unified Checkout Dock */}
          {showCheckoutDock && (
            <div className="hidden lg:block">
              <CheckoutDock
                items={cart}
                members={members}
                selectedMemberId={selectedMemberId}
                onSelectMember={setSelectedMemberId}
                applyMemberDiscount={applyMemberDiscount}
                onToggleMemberDiscount={() =>
                  setApplyMemberDiscount((prev) => !prev)
                }
                tipPercent={tipPercent}
                customTip={customTip}
                onSelectTipPercent={setTipPercent}
                onChangeCustomTip={setCustomTip}
                taxRate={activeVenue.taxRate}
                activeTableLabel={loadedTable?.label || null}
                onUpdateQty={handleUpdateQty}
                onRemoveItem={handleRemoveCartItem}
                onClearCart={handleClearCart}
                onOpenPayment={() => setShowPaymentModal(true)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Mobile Checkout Drawer */}
      {showCheckoutDock && mobileCartOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileCartOpen(false)}
          />
          <div className="relative z-10 bg-white h-full flex flex-col">
            <div className="flex justify-end p-2 border-b border-slate-200">
              <button
                type="button"
                onClick={() => setMobileCartOpen(false)}
                aria-label="Close order drawer"
                className="p-1.5 text-slate-500 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <CheckoutDock
              items={cart}
              members={members}
              selectedMemberId={selectedMemberId}
              onSelectMember={setSelectedMemberId}
              applyMemberDiscount={applyMemberDiscount}
              onToggleMemberDiscount={() =>
                setApplyMemberDiscount((prev) => !prev)
              }
              tipPercent={tipPercent}
              customTip={customTip}
              onSelectTipPercent={setTipPercent}
              onChangeCustomTip={setCustomTip}
              taxRate={activeVenue.taxRate}
              activeTableLabel={loadedTable?.label || null}
              onUpdateQty={handleUpdateQty}
              onRemoveItem={handleRemoveCartItem}
              onClearCart={handleClearCart}
              onOpenPayment={() => {
                setMobileCartOpen(false);
                setShowPaymentModal(true);
              }}
            />
          </div>
        </div>
      )}

      {/* Unified Payment Modal */}
      {showPaymentModal && (
        <PaymentModal
          items={cart}
          subtotal={cartTotals.subtotal}
          discountAmount={cartTotals.discountAmount}
          taxAmount={cartTotals.taxAmount}
          tipAmount={cartTotals.tipAmount}
          total={cartTotals.total}
          selectedMember={selectedMember}
          terminals={terminals}
          onClose={() => setShowPaymentModal(false)}
          onCompletePayment={handleCompletePayment}
        />
      )}

      {/* Shift Closeout Modal */}
      {showShiftModal && (
        <ShiftCloseoutModal
          venue={activeVenue}
          transactions={transactions}
          onClose={() => setShowShiftModal(false)}
          onResetDemoData={handleResetDemoData}
        />
      )}
    </div>
  );
}
