import React, { useState } from 'react';
import {
  Battery,
  CheckCircle2,
  HardDrive,
  Printer,
  RefreshCw,
  Wifi,
} from 'lucide-react';
import { HardwareTerminal, Venue } from '../types/pos';
import { formatCurrency } from '../utils/format';

interface HardwareTerminalsViewProps {
  terminals: HardwareTerminal[];
  activeVenue: Venue;
  onUpdateTerminal: (terminal: HardwareTerminal) => void;
}

const TERMINAL_IMG =
  '/src/assets/images/hardware_pos_terminal_1795719222906.jpg';
const CLUBHOUSE_IMG =
  '/src/assets/images/venue_resort_clubhouse_1795719223244.jpg';

const ZONES: HardwareTerminal['assignedZone'][] = [
  'Pro Shop',
  'Clubhouse Dining',
  'Starter Shack',
  'Terrace Bar',
];

export const HardwareTerminalsView: React.FC<HardwareTerminalsViewProps> = ({
  terminals,
  activeVenue,
  onUpdateTerminal,
}) => {
  const [terminalImgError, setTerminalImgError] = useState(false);
  const [clubhouseImgError, setClubhouseImgError] = useState(false);
  const [pingMessage, setPingMessage] = useState<string | null>(null);

  const handlePingTerminal = (term: HardwareTerminal) => {
    onUpdateTerminal({
      ...term,
      status: 'online',
      lastPingAt: 'Just now',
    });
    setPingMessage(
      `${term.name} (${term.model}) verified ready for contactless and EMV traffic.`
    );
  };

  const handleToggleStandby = (term: HardwareTerminal) => {
    onUpdateTerminal({
      ...term,
      status: term.status === 'online' ? 'standby' : 'online',
      lastPingAt: 'Just now',
    });
  };

  const handleReassignZone = (
    term: HardwareTerminal,
    zone: HardwareTerminal['assignedZone']
  ) => {
    onUpdateTerminal({
      ...term,
      assignedZone: zone,
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Hardware & Property Overview Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col sm:flex-row">
          <div className="sm:w-56 shrink-0 bg-slate-100">
            {terminalImgError ? (
              <div className="w-full h-48 sm:h-full flex flex-col items-center justify-center p-4 text-slate-500">
                <HardDrive className="w-8 h-8 mb-2" />
                <span className="text-xs font-medium">Meridian Counter Pro</span>
              </div>
            ) : (
              <img
                src={TERMINAL_IMG}
                alt="Meridian Counter Pro contactless payment terminal"
                referrerPolicy="no-referrer"
                onError={() => setTerminalImgError(true)}
                className="w-full h-48 sm:h-full object-cover"
              />
            )}
          </div>
          <div className="p-5 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-500">
                Unified Terminal Fleet · PCI P2PE Encrypted
              </p>
              <h2 className="text-lg font-semibold text-slate-900 mt-1">
                Countertop Readers, Starter Handhelds & Kitchen KDS
              </h2>
              <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                Every reader routes authorizations directly into the shared
                Meridian settlement ledger. Reassign handheld units between the
                Pro Shop, Starter Shack, and Terrace Bar in real time.
              </p>
            </div>
            <div className="flex items-center gap-6 pt-3 border-t border-slate-100 text-xs">
              <div>
                <p className="text-slate-500">Online Devices</p>
                <p className="text-base font-mono font-semibold tabular-nums text-slate-900">
                  {terminals.filter((t) => t.status === 'online').length} /{' '}
                  {terminals.length}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Terminal Volume Today</p>
                <p className="text-base font-mono font-semibold tabular-nums text-slate-900">
                  {formatCurrency(
                    terminals.reduce((s, t) => s + t.dailyVolume, 0)
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden relative min-h-[210px] flex flex-col justify-end">
          {clubhouseImgError ? (
            <div className="absolute inset-0 bg-slate-800" />
          ) : (
            <img
              src={CLUBHOUSE_IMG}
              alt={`${activeVenue.name} clubhouse and golf course`}
              referrerPolicy="no-referrer"
              onError={() => setClubhouseImgError(true)}
              className="absolute inset-0 w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/40 to-transparent" />
          <div className="relative p-5 text-white">
            <p className="text-xs text-slate-200">{activeVenue.city}</p>
            <h3 className="text-lg font-semibold mt-0.5">{activeVenue.name}</h3>
            <p className="text-xs text-slate-300 mt-1">
              Courses: {activeVenue.courses.join(' · ')} · Tax{' '}
              {(activeVenue.taxRate * 100).toFixed(2)}%
            </p>
          </div>
        </div>
      </div>

      {pingMessage && (
        <div className="px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-900 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            {pingMessage}
          </span>
          <button
            type="button"
            onClick={() => setPingMessage(null)}
            className="text-emerald-700 hover:text-emerald-900"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Terminals List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Device Name & Model</th>
                <th className="py-3 px-4">Assigned Zone</th>
                <th className="py-3 px-4 whitespace-nowrap">State</th>
                <th className="py-3 px-4 whitespace-nowrap">Health / Paper</th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Settled Today
                </th>
                <th className="py-3 px-4 text-right whitespace-nowrap">
                  Device Controls
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {terminals.map((term) => (
                <tr key={term.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{term.name}</p>
                    <p className="text-xs text-slate-500 font-mono">
                      {term.model} · {term.firmware}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <select
                      value={term.assignedZone}
                      onChange={(e) =>
                        handleReassignZone(
                          term,
                          e.target.value as HardwareTerminal['assignedZone']
                        )
                      }
                      aria-label={`Assign zone for ${term.name}`}
                      className="px-2.5 py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-800"
                    >
                      {ZONES.map((z) => (
                        <option key={z} value={z}>
                          {z}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                        term.status === 'online'
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      <Wifi className="w-3.5 h-3.5" />
                      {term.status === 'online' ? 'Online' : 'Standby'} ·{' '}
                      <span className="text-slate-400 font-normal">
                        {term.lastPingAt}
                      </span>
                    </span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap text-xs font-mono tabular-nums text-slate-600">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Battery className="w-3.5 h-3.5 text-slate-400" />
                        {term.batteryPercent}%
                      </span>
                      {typeof term.paperLevel === 'number' && (
                        <span className="inline-flex items-center gap-1">
                          <Printer className="w-3.5 h-3.5 text-slate-400" />
                          {term.paperLevel}%
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                    {term.model === 'Thermal Kitchen KDS'
                      ? '—'
                      : formatCurrency(term.dailyVolume)}
                  </td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleStandby(term)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
                      >
                        {term.status === 'online' ? 'Set Standby' : 'Wake'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePingTerminal(term)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Test Ping</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
