import React, { useState } from 'react';
import { MOCK_STATES } from '../../mock/mockDistricts';
import type { StateSummaryInfo } from '../../mock/mockDistricts';

interface IndiaMapVisualizerProps {
  onSelectState?: (state: StateSummaryInfo) => void;
  selectedStateName?: string;
}

export const IndiaMapVisualizer: React.FC<IndiaMapVisualizerProps> = ({
  onSelectState,
  selectedStateName = 'Uttar Pradesh'
}) => {
  const [hoveredState, setHoveredState] = useState<StateSummaryInfo | null>(null);

  // Schematic SVG coordinates representing key Indian regional state hubs
  const stateNodes = [
    { name: 'Uttar Pradesh', x: 260, y: 160, r: 36, density: 'CRITICAL', count: 486, svi: 58.6 },
    { name: 'Bihar', x: 340, y: 180, r: 30, density: 'HIGH', count: 312, svi: 59.2 },
    { name: 'Rajasthan', x: 170, y: 170, r: 32, density: 'MODERATE', count: 294, svi: 54.7 },
    { name: 'Madhya Pradesh', x: 230, y: 220, r: 34, density: 'HIGH', count: 338, svi: 56.3 },
    { name: 'Maharashtra', x: 190, y: 280, r: 32, density: 'LOW', count: 265, svi: 49.5 }
  ];

  const getColor = (density: string, isSelected: boolean) => {
    if (isSelected) return '#0f766e'; // active teal
    if (density === 'CRITICAL') return '#ef4444';
    if (density === 'HIGH') return '#f97316';
    if (density === 'MODERATE') return '#f59e0b';
    return '#10b981';
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Interactive India Regional Distress Density Map
          </h3>
          <p className="text-xs text-slate-500">
            Select a state hub to inspect jurisdictional risk concentration and active intervention load.
          </p>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-semibold">
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Low</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Mod</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" /> High</span>
          <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Critical</span>
        </div>
      </div>

      <div className="relative flex items-center justify-center bg-slate-900 rounded-2xl p-4 overflow-hidden min-h-[340px]">
        {/* SVG schematic */}
        <svg viewBox="0 0 500 420" className="w-full max-w-md h-auto select-none">
          {/* Subtle grid lines */}
          <defs>
            <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#1e293b" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="500" height="420" fill="url(#grid)" />

          {/* Connective regional links */}
          <line x1="260" y1="160" x2="340" y2="180" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="260" y1="160" x2="170" y2="170" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="260" y1="160" x2="230" y2="220" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />
          <line x1="230" y1="220" x2="190" y2="280" stroke="#334155" strokeWidth="2" strokeDasharray="4 4" />

          {/* State Nodes */}
          {stateNodes.map((node) => {
            const isSelected = selectedStateName.toLowerCase() === node.name.toLowerCase();
            const stateData = MOCK_STATES.find(s => s.state_name === node.name);

            return (
              <g
                key={node.name}
                className="cursor-pointer transition-transform hover:scale-105"
                onClick={() => {
                  if (stateData && onSelectState) onSelectState(stateData);
                }}
                onMouseEnter={() => stateData && setHoveredState(stateData)}
                onMouseLeave={() => setHoveredState(null)}
              >
                {/* Glow ring if selected */}
                {isSelected && (
                  <circle cx={node.x} cy={node.y} r={node.r + 6} fill="none" stroke="#14b8a6" strokeWidth="3" className="animate-pulse" />
                )}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={node.r}
                  fill={getColor(node.density, isSelected)}
                  fillOpacity={0.85}
                  stroke="#ffffff"
                  strokeWidth={isSelected ? 3 : 1.5}
                />
                <text
                  x={node.x}
                  y={node.y - 4}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontWeight="bold"
                >
                  {node.name.split(' ')[0]}
                </text>
                <text
                  x={node.x}
                  y={node.y + 10}
                  textAnchor="middle"
                  fill="#e2e8f0"
                  fontSize="9"
                  fontFamily="monospace"
                >
                  {node.count} cases
                </text>
              </g>
            );
          })}
        </svg>

        {/* Floating Tooltip if hovered */}
        {hoveredState && (
          <div className="absolute bottom-4 left-4 bg-slate-800/95 border border-slate-700 text-white rounded-xl p-3 text-xs space-y-1 shadow-lg pointer-events-none">
            <span className="font-bold text-teal-300 block">{hoveredState.state_name}</span>
            <div className="text-[11px] text-slate-300">
              Active Cases: <strong className="text-white">{hoveredState.active_cases}</strong> • Critical: <strong className="text-rose-400">{hoveredState.critical_cases}</strong>
            </div>
            <div className="text-[10px] text-slate-400">
              Mean SVI: {hoveredState.average_svi} | SLA Adherence: {hoveredState.sla_compliance_pct}%
            </div>
          </div>
        )}
      </div>

      <div className="text-[11px] text-slate-500 flex items-center justify-between">
        <span>Architected for future GIS Tile / GeoJSON Server Integration</span>
        <span>Zero victim location coordinates exposed</span>
      </div>
    </div>
  );
};
