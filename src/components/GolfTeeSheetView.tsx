import React, { useMemo, useState } from 'react';
import { CheckCircle2, Flag, Plus, UserPlus, X } from 'lucide-react';
import { CartItem, MemberAccount, TeePlayer, TeeTimeSlot } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface GolfTeeSheetViewProps {
  teeSheet: TeeTimeSlot[];
  courses: string[];
  members: MemberAccount[];
  onUpdateTeeSlot: (slot: TeeTimeSlot) => void;
  onAddItemsToRegister: (items: Omit<CartItem, 'id'>[], memberId?: string) => void;
}

export const GolfTeeSheetView: React.FC<GolfTeeSheetViewProps> = ({
  teeSheet,
  courses,
  members,
  onUpdateTeeSlot,
  onAddItemsToRegister,
}) => {
  const [selectedCourse, setSelectedCourse] = useState<string>('All Courses');
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [newPlayerType, setNewPlayerType] =
    useState<TeePlayer['playerType']>('Resort Guest');
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [includeCart, setIncludeCart] = useState(true);
  const [includeCaddie, setIncludeCaddie] = useState(false);

  const editingSlot = useMemo(
    () => teeSheet.find((s) => s.id === editingSlotId) || null,
    [teeSheet, editingSlotId]
  );

  const filteredSlots = useMemo(() => {
    if (selectedCourse === 'All Courses') return teeSheet;
    return teeSheet.filter((s) => s.course === selectedCourse);
  }, [teeSheet, selectedCourse]);

  const computePlayerDue = (p: TeePlayer) =>
    p.greenFee + p.cartFee + p.caddieFee;

  const handleLoadGroupToRegister = (slot: TeeTimeSlot) => {
    const unpaid = slot.players.filter((p) => !p.paid);
    if (unpaid.length === 0) return;

    const cartItems: Omit<CartItem, 'id'>[] = [];
    unpaid.forEach((player) => {
      if (player.greenFee > 0) {
        cartItems.push({
          sourceVertical: 'golf',
          sourceRefId: slot.id,
          name: `${slot.holes}-Hole Green Fee (${player.name})`,
          unitPrice: player.greenFee,
          quantity: 1,
          note: `${slot.time} · ${slot.course}`,
          taxable: false,
        });
      }
      if (player.cartFee > 0) {
        cartItems.push({
          sourceVertical: 'golf',
          sourceRefId: slot.id,
          name: `Golf Cart Fee (${player.name})`,
          unitPrice: player.cartFee,
          quantity: 1,
          note: slot.cartAssigned || 'Shared Cart',
          taxable: true,
        });
      }
      if (player.caddieFee > 0) {
        cartItems.push({
          sourceVertical: 'golf',
          sourceRefId: slot.id,
          name: `Caddie Service (${player.name})`,
          unitPrice: player.caddieFee,
          quantity: 1,
          note: `${slot.time}`,
          taxable: false,
        });
      }
    });

    // If every unpaid player is a member with $0 fees, add a $0 check-in tracking line or mark checked-in directly
    if (cartItems.length === 0) {
      onUpdateTeeSlot({
        ...slot,
        status: 'checked-in',
        players: slot.players.map((p) => ({ ...p, paid: true })),
      });
      return;
    }

    const firstMemberPlayer = unpaid.find((p) => p.memberId);
    onAddItemsToRegister(cartItems, firstMemberPlayer?.memberId);
  };

  const handleAddPlayerToSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSlot || editingSlot.players.length >= 4) return;

    const memberObj = members.find((m) => m.id === selectedMemberId);
    const displayName = memberObj ? memberObj.name : newPlayerName.trim();
    if (!displayName) return;

    const isMember = Boolean(memberObj) || newPlayerType === 'Member';
    const isNine = editingSlot.holes === 9;
    const baseGreenFee = isMember
      ? 0
      : newPlayerType === 'Twilight'
        ? isNine
          ? 65
          : 125
        : isNine
          ? 85
          : 195;

    const newPlayer: TeePlayer = {
      id: `tp-${Date.now()}`,
      name: displayName,
      playerType: memberObj ? 'Member' : newPlayerType,
      memberId: memberObj?.id,
      greenFee: baseGreenFee,
      cartFee: includeCart ? (isNine ? 18 : 28) : 0,
      caddieFee: includeCaddie ? 65 : 0,
      paid: false,
    };

    const nextPlayers = [...editingSlot.players, newPlayer];
    onUpdateTeeSlot({
      ...editingSlot,
      status: editingSlot.status === 'open' ? 'booked' : editingSlot.status,
      cartAssigned:
        editingSlot.cartAssigned || (includeCart ? 'Cart #22' : 'Walking'),
      players: nextPlayers,
    });

    setNewPlayerName('');
    setSelectedMemberId('');
  };

  const handleRemovePlayer = (playerId: string) => {
    if (!editingSlot) return;
    const nextPlayers = editingSlot.players.filter((p) => p.id !== playerId);
    onUpdateTeeSlot({
      ...editingSlot,
      status: nextPlayers.length === 0 ? 'open' : editingSlot.status,
      players: nextPlayers,
    });
  };

  const handleAddRangeBucket = (slot: TeeTimeSlot) => {
    onAddItemsToRegister([
      {
        sourceVertical: 'golf',
        sourceRefId: slot.id,
        name: 'Warmup Range Ball Pyramid (75 Balls)',
        unitPrice: 16.0,
        quantity: 1,
        note: `${slot.time} Tee Group`,
        taxable: true,
      },
    ]);
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          {['All Courses', ...courses].map((course) => (
            <button
              key={course}
              type="button"
              onClick={() => setSelectedCourse(course)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCourse === course
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {course}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          {teeSheet.reduce((s, slot) => s + slot.players.length, 0)} golfers on
          sheet ·{' '}
          {teeSheet.filter((s) => s.status === 'open').length} open tee times
        </p>
      </div>

      {/* Tee Sheet Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4 whitespace-nowrap">Tee Time</th>
                <th className="py-3 px-4 whitespace-nowrap">Course</th>
                <th className="py-3 px-4">Foursome / Players</th>
                <th className="py-3 px-4 whitespace-nowrap">Fleet & Status</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Unpaid Fees
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Starter Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredSlots.map((slot) => {
                const unpaidPlayers = slot.players.filter((p) => !p.paid);
                const unpaidTotal = unpaidPlayers.reduce(
                  (sum, p) => sum + computePlayerDue(p),
                  0
                );

                return (
                  <tr
                    key={slot.id}
                    className="hover:bg-slate-50/80 transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                      {slot.time}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-900">{slot.course}</p>
                      <p className="text-xs text-slate-500">
                        {slot.holes} Holes
                      </p>
                    </td>
                    <td className="py-3.5 px-4 min-w-[260px]">
                      {slot.players.length === 0 ? (
                        <span className="text-xs text-slate-400">
                          Open slot — 4 spots available
                        </span>
                      ) : (
                        <div className="space-y-1">
                          {slot.players.map((p) => (
                            <div
                              key={p.id}
                              className="flex items-center justify-between gap-3 text-xs"
                            >
                              <span className="text-slate-900 font-medium truncate">
                                {p.name}{' '}
                                <span className="text-slate-400 font-normal">
                                  · {p.playerType}
                                </span>
                              </span>
                              <span
                                className={`font-mono tabular-nums shrink-0 ${
                                  p.paid
                                    ? 'text-emerald-700'
                                    : 'text-amber-700 font-medium'
                                }`}
                              >
                                {p.paid
                                  ? 'Paid'
                                  : formatCurrency(computePlayerDue(p))}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <p className="text-xs font-medium text-slate-900 capitalize">
                        {slot.status.replace('-', ' ')}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {slot.cartAssigned || 'Unassigned'}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap">
                      {unpaidTotal > 0 ? (
                        <span className="text-slate-900">
                          {formatCurrency(unpaidTotal)}
                        </span>
                      ) : slot.players.length > 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-sans font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Settled
                        </span>
                      ) : (
                        <span className="text-slate-300">—</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingSlotId(slot.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                          <UserPlus className="w-3.5 h-3.5 text-slate-500" />
                          <span>
                            {slot.players.length === 0 ? 'Book' : 'Manage'}
                          </span>
                        </button>

                        {slot.players.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleAddRangeBucket(slot)}
                            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors"
                          >
                            + Range
                          </button>
                        )}

                        {unpaidPlayers.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleLoadGroupToRegister(slot)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors"
                          >
                            <Flag className="w-3.5 h-3.5" />
                            <span>Check In & Pay</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Manage Foursome / Book Tee Time Modal */}
      {editingSlot && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-mono text-slate-500">
                  {editingSlot.course} · {editingSlot.holes} Holes
                </p>
                <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                  Tee Time {editingSlot.time}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingSlotId(null)}
                aria-label="Close tee time manager"
                className="p-1.5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Players */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">
                Roster ({editingSlot.players.length}/4 Players)
              </p>
              {editingSlot.players.length === 0 ? (
                <p className="text-xs text-slate-400 py-3 border border-dashed border-slate-200 rounded-lg text-center">
                  No golfers booked in this slot yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {editingSlot.players.map((p) => (
                    <div
                      key={p.id}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-sm"
                    >
                      <div>
                        <p className="font-medium text-slate-900">{p.name}</p>
                        <p className="text-xs text-slate-500">
                          {p.playerType} · Green {formatCurrency(p.greenFee)} ·
                          Cart {formatCurrency(p.cartFee)}
                          {p.caddieFee > 0
                            ? ` · Caddie ${formatCurrency(p.caddieFee)}`
                            : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`text-xs font-medium ${
                            p.paid ? 'text-emerald-700' : 'text-amber-700'
                          }`}
                        >
                          {p.paid ? 'Paid' : 'Unpaid'}
                        </span>
                        {!p.paid && (
                          <button
                            type="button"
                            onClick={() => handleRemovePlayer(p.id)}
                            className="text-slate-400 hover:text-rose-600"
                            aria-label={`Remove ${p.name}`}
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add Golfer Form */}
            {editingSlot.players.length < 4 && (
              <form
                onSubmit={handleAddPlayerToSlot}
                className="space-y-3 pt-3 border-t border-slate-200"
              >
                <p className="text-xs font-semibold text-slate-900">
                  Add Golfer to Foursome
                </p>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Existing Club Member
                    </label>
                    <select
                      value={selectedMemberId}
                      onChange={(e) => setSelectedMemberId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    >
                      <option value="">Walk-in / Resort Guest</option>
                      {members.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name} ({m.memberNumber})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Guest Rate Type
                    </label>
                    <select
                      disabled={Boolean(selectedMemberId)}
                      value={newPlayerType}
                      onChange={(e) =>
                        setNewPlayerType(
                          e.target.value as TeePlayer['playerType']
                        )
                      }
                      className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg disabled:opacity-50"
                    >
                      <option value="Resort Guest">Resort Guest</option>
                      <option value="Twilight">Twilight Rate</option>
                      <option value="Member">Member</option>
                    </select>
                  </div>
                </div>

                {!selectedMemberId && (
                  <div>
                    <label className="block text-xs text-slate-600 mb-1">
                      Guest Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newPlayerName}
                      onChange={(e) => setNewPlayerName(e.target.value)}
                      placeholder="e.g. Jordan Vance"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                    />
                  </div>
                )}

                <div className="flex items-center gap-5 text-xs text-slate-700">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCart}
                      onChange={(e) => setIncludeCart(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>Include Golf Cart</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeCaddie}
                      onChange={(e) => setIncludeCaddie(e.target.checked)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                    />
                    <span>Forecaddie (+$65.00)</span>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingSlotId(null)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Done
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Golfer</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
