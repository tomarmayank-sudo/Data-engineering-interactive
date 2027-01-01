import { Pause, Play, RotateCcw } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  DiagramBoundary,
  DiagramCallout,
  DiagramEdge,
  DiagramNode,
  DiagramScene,
  PacketColor,
  SemanticTone,
} from '../types/schema';

interface TonePalette {
  top: string;
  left: string;
  right: string;
  ink: string;
  stroke: string;
  boundaryBg: string;
  boundaryStroke: string;
}

const TONE_MAP: Record<SemanticTone, TonePalette> = {
  sage: {
    top: '#E3F4E9',
    left: '#D9EFE0',
    right: '#BFE2CA',
    ink: '#1E6B43',
    stroke: '#1F2421',
    boundaryBg: 'rgba(217, 239, 224, 0.24)',
    boundaryStroke: '#1E6B43',
  },
  sky: {
    top: '#E5F0FB',
    left: '#D8E8F8',
    right: '#BDD6F0',
    ink: '#2B5B84',
    stroke: '#1F2421',
    boundaryBg: 'rgba(216, 232, 248, 0.26)',
    boundaryStroke: '#2B5B84',
  },
  amber: {
    top: '#FDF0DA',
    left: '#FBE8C8',
    right: '#F2D29D',
    ink: '#B45309',
    stroke: '#1F2421',
    boundaryBg: 'rgba(251, 232, 200, 0.28)',
    boundaryStroke: '#B45309',
  },
  coral: {
    top: '#FCE3E2',
    left: '#F9D6D5',
    right: '#F0B6B4',
    ink: '#B91C1C',
    stroke: '#8F1D1D',
    boundaryBg: 'rgba(249, 214, 213, 0.28)',
    boundaryStroke: '#B91C1C',
  },
  lavender: {
    top: '#F0EAF9',
    left: '#E9E1F8',
    right: '#D3C5EE',
    ink: '#5B3A9B',
    stroke: '#1F2421',
    boundaryBg: 'rgba(233, 225, 248, 0.28)',
    boundaryStroke: '#5B3A9B',
  },
  neutral: {
    top: '#FFFFFF',
    left: '#F3EFE6',
    right: '#E4DDD0',
    ink: '#1F2421',
    stroke: '#1F2421',
    boundaryBg: 'rgba(243, 239, 230, 0.4)',
    boundaryStroke: '#7A746A',
  },
};

const PACKET_COLORS: Record<PacketColor, { dot: string; line: string; defaultLabel: string }> = {
  green: { dot: '#1E6B43', line: '#2C8C59', defaultLabel: 'Clean / optimized flow' },
  blue: { dot: '#2B5B84', line: '#3F79AA', defaultLabel: 'Read / shuffle stream' },
  amber: { dot: '#B45309', line: '#D97706', defaultLabel: 'Queued / retried' },
  red: { dot: '#B91C1C', line: '#D13B3B', defaultLabel: 'Skew / spill / failed' },
  purple: { dot: '#5B3A9B', line: '#7452B8', defaultLabel: 'Governance / metadata' },
};

function renderIsoBox(cx: number, cy: number, rx: number, ry: number, d: number, pal: TonePalette, strokeWidth = 1.5) {
  const top = `${cx},${cy - ry} ${cx + rx},${cy} ${cx},${cy + ry} ${cx - rx},${cy}`;
  const left = `${cx - rx},${cy} ${cx},${cy + ry} ${cx},${cy + ry + d} ${cx - rx},${cy + d}`;
  const right = `${cx},${cy + ry} ${cx + rx},${cy} ${cx + rx},${cy + d} ${cx},${cy + ry + d}`;
  return (
    <g>
      {/* Subtle architectural drop shadow */}
      <polygon
        points={`${cx},${cy - ry + d + 5} ${cx + rx + 2},${cy + d + 5} ${cx},${cy + ry + d + 6} ${cx - rx - 2},${cy + d + 5}`}
        fill="rgba(31, 36, 33, 0.08)"
      />
      <polygon points={left} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={right} fill={pal.right} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
      <polygon points={top} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeWidth} strokeLinejoin="round" />
    </g>
  );
}

function renderNodeGeometry(node: DiagramNode, pal: TonePalette, selected: boolean) {
  const rx = node.w ? node.w / 2 : 52;
  const ry = Math.round(rx * 0.48);
  const d = node.h ?? 28;
  const strokeW = selected ? 2.6 : 1.5;

  switch (node.shape) {
    case 'cylinder': {
      const topY = node.y - 6;
      const botY = topY + d + 6;
      const rCy = Math.round(rx * 0.34);
      const bodyPath = `M ${node.x - rx},${topY} L ${node.x - rx},${botY} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${botY} L ${node.x + rx},${topY} Z`;
      return (
        <g>
          <ellipse cx={node.x} cy={botY + 5} rx={rx * 0.94} ry={rCy * 0.92} fill="rgba(31, 36, 33, 0.09)" />
          <path d={bodyPath} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          {/* Right shading crescent */}
          <path
            d={`M ${node.x},${topY + rCy} L ${node.x},${botY + rCy} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${botY} L ${node.x + rx},${topY} A ${rx} ${rCy} 0 0 1 ${node.x},${topY + rCy} Z`}
            fill={pal.right}
            opacity={0.75}
          />
          <path d={bodyPath} fill="none" stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          {/* Internal subtle platter band */}
          <path
            d={`M ${node.x - rx},${topY + Math.round((d + 6) * 0.48)} A ${rx} ${rCy} 0 0 0 ${node.x + rx},${topY + Math.round((d + 6) * 0.48)}`}
            fill="none"
            stroke={pal.stroke}
            strokeWidth={0.9}
            strokeOpacity={0.35}
          />
          <ellipse cx={node.x} cy={topY} rx={rx} ry={rCy} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeW} />
        </g>
      );
    }

    case 'hexagon': {
      const hRx = rx * 0.92;
      const hRy = Math.round(hRx * 0.62);
      const ptsTop = [
        [node.x, node.y - hRy],
        [node.x + hRx * 0.88, node.y - hRy * 0.42],
        [node.x + hRx * 0.88, node.y + hRy * 0.42],
        [node.x, node.y + hRy],
        [node.x - hRx * 0.88, node.y + hRy * 0.42],
        [node.x - hRx * 0.88, node.y - hRy * 0.42],
      ];
      const topStr = ptsTop.map((p) => p.join(',')).join(' ');
      const side1 = `${ptsTop[4].join(',')} ${ptsTop[3].join(',')} ${ptsTop[3][0]},${ptsTop[3][1] + d * 0.72} ${ptsTop[4][0]},${ptsTop[4][1] + d * 0.72}`;
      const side2 = `${ptsTop[3].join(',')} ${ptsTop[2].join(',')} ${ptsTop[2][0]},${ptsTop[2][1] + d * 0.72} ${ptsTop[3][0]},${ptsTop[3][1] + d * 0.72}`;
      return (
        <g>
          <polygon
            points={ptsTop.map(([px, py]) => `${px},${py + d * 0.72 + 5}`).join(' ')}
            fill="rgba(31, 36, 33, 0.08)"
          />
          <polygon points={side1} fill={pal.left} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <polygon points={side2} fill={pal.right} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
          <polygon points={topStr} fill={pal.top} stroke={pal.stroke} strokeWidth={strokeW} strokeLinejoin="round" />
        </g>
      );
    }

    case 'stack': {
      // Three stacked isometric slabs representing executors / partitions / logs
      const slabD = Math.max(8, Math.round(d / 3));
      return (
        <g>
          {renderIsoBox(node.x, node.y + slabD * 1.4, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
          {renderIsoBox(node.x, node.y + slabD * 0.2, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
          {renderIsoBox(node.x, node.y - slabD * 1.0, rx * 0.94, ry * 0.88, slabD, pal, strokeW)}
        </g>
      );
    }

    case 'grid': {
      // Layered Parquet/columnar matrix grid extruded top
      const gRx = rx;
      const gRy = ry;
      const base = renderIsoBox(node.x, node.y, gRx, gRy, d * 0.65, pal, strokeW);
      // Isometric internal grid lines on top face
      const lines = [0.33, 0.66];
      return (
        <g>
          {base}
          {lines.map((t) => {
            const x1 = node.x - gRx + gRx * t;
            const y1 = node.y - gRy * t;
            const x2 = x1 + gRx;
            const y2 = y1 + gRy;
            const x3 = node.x - gRx + gRx * t;
            const y3 = node.y + gRy * t;
            const x4 = x3 + gRx;
            const y4 = y3 - gRy;
            return (
              <g key={t} stroke={pal.ink} strokeWidth={0.9} strokeOpacity={0.45}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} />
                <line x1={x3} y1={y3} x2={x4} y2={y4} />
              </g>
            );
          })}
        </g>
      );
    }

    case 'diamond': {
      return renderIsoBox(node.x, node.y, rx * 0.82, ry * 1.08, d * 0.6, pal, strokeW);
    }

    case 'block':
    default:
      return renderIsoBox(node.x, node.y, rx, ry, d, pal, strokeW);
  }
}

function getEdgePath(from: DiagramNode, to: DiagramNode, curveOffset = 0): string {
  const sx = from.x;
  const sy = from.y + 4;
  const tx = to.x;
  const ty = to.y + 4;
  const mx = (sx + tx) / 2;
  const my = (sy + ty) / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  const len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * curveOffset;
  const ny = (dx / len) * curveOffset;

  if (Math.abs(curveOffset) < 1 && Math.abs(dy) < 14) {
    return `M ${sx} ${sy} L ${tx} ${ty}`;
  }
  const cx = mx + nx;
  const cy = my + ny - (Math.abs(curveOffset) < 1 ? 16 : 0);
  return `M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}`;
}

function renderBoundary(b: DiagramBoundary) {
  const pal = TONE_MAP[b.tone ?? 'neutral'];
  return (
    <g key={b.id} className="pointer-events-none">
      <rect
        x={b.x}
        y={b.y}
        width={b.w}
        height={b.h}
        rx={12}
        fill={pal.boundaryBg}
        stroke={pal.boundaryStroke}
        strokeWidth={1.25}
        strokeDasharray="6 5"
        strokeOpacity={0.7}
      />
      <rect
        x={b.x + 12}
        y={b.y - 10}
        width={Math.max(76, b.label.length * 6.9 + 18)}
        height={20}
        rx={4}
        fill="#FAF8F3"
        stroke={pal.boundaryStroke}
        strokeWidth={1}
        strokeOpacity={0.65}
      />
      <text
        x={b.x + 21}
        y={b.y + 4}
        className="font-mono text-[10px] font-semibold tracking-wider uppercase"
        fill={pal.boundaryStroke}
      >
        {b.label}
      </text>
    </g>
  );
}

function renderCallout(c: DiagramCallout) {
  const pal = TONE_MAP[c.tone ?? 'neutral'];
  const maxLen = Math.max(c.title.length, ...c.lines.map((l) => l.length));
  const width = Math.max(118, Math.min(240, maxLen * 6.4 + 22));
  const height = 24 + c.lines.length * 14 + 8;

  return (
    <g key={c.id} className="pointer-events-none node-enter">
      {c.anchorTo && (
        <g>
          <line
            x1={c.anchorTo.x}
            y1={c.anchorTo.y}
            x2={c.x + width / 2}
            y2={c.y + height / 2}
            stroke="#525954"
            strokeWidth={1.1}
            strokeDasharray="3 3"
          />
          <circle cx={c.anchorTo.x} cy={c.anchorTo.y} r={3} fill="#FAF8F3" stroke="#1F2421" strokeWidth={1.25} />
        </g>
      )}
      <rect
        x={c.x + 2}
        y={c.y + 2}
        width={width}
        height={height}
        rx={6}
        fill="rgba(31, 36, 33, 0.08)"
      />
      <rect
        x={c.x}
        y={c.y}
        width={width}
        height={height}
        rx={6}
        fill={c.tone && c.tone !== 'neutral' ? pal.top : '#FFFFFF'}
        stroke="#1F2421"
        strokeWidth={1.25}
      />
      <text
        x={c.x + 10}
        y={c.y + 16}
        className="font-mono text-[10px] font-semibold uppercase tracking-wide"
        fill={c.tone && c.tone !== 'neutral' ? pal.ink : '#525954'}
      >
        {c.title}
      </text>
      {c.lines.map((line, i) => (
        <text
          key={i}
          x={c.x + 10}
          y={c.y + 32 + i * 14}
          className="font-mono text-[10.5px]"
          fill="#1F2421"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

interface IsometricCanvasProps {
  scene: DiagramScene;
  selectedNodeId?: string | null;
  interactiveNodes?: boolean;
  interactiveHint?: string;
  onNodeClick?: (node: DiagramNode) => void;
  minHeightClass?: string;
}

export function IsometricCanvas({
  scene,
  selectedNodeId,
  interactiveNodes = false,
  interactiveHint,
  onNodeClick,
  minHeightClass = 'min-h-[380px]',
}: IsometricCanvasProps) {
  const [paused, setPaused] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const rawId = useId();
  const scopeId = rawId.replace(/:/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    try {
      if (paused) {
        svg.pauseAnimations?.();
      } else {
        svg.unpauseAnimations?.();
      }
    } catch {
      // Ignore browsers without full SMIL animation control
    }
  }, [paused, playKey, scene]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, DiagramNode>();
    scene.nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [scene.nodes]);

  const activeLegend = useMemo(() => {
    if (scene.legend && scene.legend.length > 0) return scene.legend;
    const seen = new Set<PacketColor>();
    scene.edges.forEach((e) => seen.add(e.color));
    return Array.from(seen).map((color) => ({
      color,
      label: PACKET_COLORS[color].defaultLabel,
    }));
  }, [scene.edges, scene.legend]);

  const viewBox = scene.viewBox ?? '0 0 920 480';

  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border-[1.5px] border-[#1F2421] blueprint-grid ${minHeightClass} flex flex-col`}
    >
      {/* Top-left subtle interactive cue when nodes are clickable */}
      {interactiveHint && (
        <div className="absolute top-3 left-3 z-10 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#FFFFFF]/95 border border-[#1F2421] text-[11px] font-mono font-medium text-[#1F2421]">
            {interactiveHint}
          </div>
        </div>
      )}

      {/* Top-right Replay and Pause/Play controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setPaused(false);
            setPlayKey((k) => k + 1);
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#FFFFFF] hover:bg-[#F3EFE6] border-[1.5px] border-[#1F2421] text-[11px] font-mono font-medium text-[#1F2421] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          title="Replay animation"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Replay</span>
        </button>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border-[1.5px] border-[#1F2421] text-[11px] font-mono font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            paused
              ? 'bg-[#D9EFE0] text-[#1E6B43]'
              : 'bg-[#FFFFFF] hover:bg-[#F3EFE6] text-[#1F2421]'
          }`}
          title={paused ? 'Resume animation' : 'Pause animation'}
        >
          {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>

      {/* Main SVG Viewport */}
      <div className="flex-1 flex items-center justify-center p-2 sm:p-3">
        <svg
          ref={svgRef}
          key={playKey}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          className="w-full h-full max-h-[540px] select-none"
          role="img"
          aria-label="Interactive isometric data engineering architecture diagram"
        >
          <defs>
            {(['green', 'blue', 'amber', 'red', 'purple'] as PacketColor[]).map((c) => (
              <marker
                key={c}
                id={`arrow-${scopeId}-${c}`}
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={PACKET_COLORS[c].line} />
              </marker>
            ))}
          </defs>

          {/* 1. Dashed architectural boundaries */}
          {scene.boundaries?.map(renderBoundary)}

          {/* 2. Animated isometric edges & moving packet dots */}
          {scene.edges.map((edge: DiagramEdge) => {
            const fromNode = nodeMap.get(edge.from);
            const toNode = nodeMap.get(edge.to);
            if (!fromNode || !toNode) return null;

            const pathD = getEdgePath(fromNode, toNode, edge.curveOffset ?? 0);
            const col = PACKET_COLORS[edge.color];
            const pathId = `edge-path-${scopeId}-${playKey}-${edge.id}`;
            const packetCount = edge.packets ?? 2;
            const speedClass =
              edge.speed === 'fast' ? 'edge-flow-fast' : edge.speed === 'slow' ? 'edge-flow-slow' : 'edge-flow';
            const durSec = edge.speed === 'fast' ? 1.45 : edge.speed === 'slow' ? 3.2 : 2.15;

            // Approximate midpoint for label
            const midX = (fromNode.x + toNode.x) / 2;
            const midY = (fromNode.y + toNode.y) / 2 - (edge.curveOffset ? edge.curveOffset * 0.45 : 10);

            return (
              <g key={edge.id}>
                <path
                  id={pathId}
                  d={pathD}
                  fill="none"
                  stroke={col.line}
                  strokeWidth={edge.color === 'red' ? 2.1 : 1.75}
                  strokeOpacity={0.35}
                />
                <path
                  d={pathD}
                  fill="none"
                  stroke={col.line}
                  strokeWidth={edge.color === 'red' ? 2.1 : 1.75}
                  strokeDasharray={edge.dashed ? '5 6' : '7 9'}
                  markerEnd={`url(#arrow-${scopeId}-${edge.color})`}
                  className={`${speedClass} ${paused ? 'edge-paused' : ''}`}
                />
                {Array.from({ length: packetCount }).map((_, idx) => (
                  <circle
                    key={idx}
                    r={edge.color === 'red' ? 4 : 3.5}
                    fill={col.dot}
                    stroke="#FAF8F3"
                    strokeWidth={1.1}
                  >
                    <animateMotion
                      dur={`${durSec}s`}
                      repeatCount="indefinite"
                      begin={`${(idx * durSec) / Math.max(packetCount, 1)}s`}
                      rotate="auto"
                    >
                      <mpath href={`#${pathId}`} />
                    </animateMotion>
                  </circle>
                ))}
                {edge.label && (
                  <g className="pointer-events-none">
                    <rect
                      x={midX - Math.max(30, edge.label.length * 3.5 + 8)}
                      y={midY - 9}
                      width={Math.max(60, edge.label.length * 7 + 16)}
                      height={17}
                      rx={4}
                      fill="#FAF8F3"
                      stroke="#E2DBD0"
                      strokeWidth={1}
                    />
                    <text
                      x={midX}
                      y={midY + 3}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-medium"
                      fill={col.dot}
                    >
                      {edge.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 3. Isometric nodes */}
          {scene.nodes.map((node) => {
            const pal = TONE_MAP[node.tone];
            const isSelected = selectedNodeId === node.id;
            const clickable = interactiveNodes || Boolean(node.details) || Boolean(onNodeClick);
            const ry = Math.round((node.w ? node.w / 2 : 52) * 0.48);
            const badgePal = TONE_MAP[node.badgeTone ?? node.tone];
            const badgeText = node.badge ?? '';
            const badgeW = Math.max(54, badgeText.length * 6.3 + 14);
            const labelOffsetY = node.shape === 'cylinder' ? -6 : node.shape === 'stack' ? -6 : 0;

            return (
              <g
                key={node.id}
                opacity={node.dimmed ? 0.42 : 1}
                className={`node-enter ${node.pulse ? 'node-danger-pulse' : ''} ${
                  paused ? 'node-paused' : ''
                } ${clickable ? 'cursor-pointer' : ''}`}
                onClick={clickable && onNodeClick ? () => onNodeClick(node) : undefined}
                role={clickable ? 'button' : undefined}
                tabIndex={clickable ? 0 : undefined}
                aria-label={`${node.label}${node.sublabel ? `, ${node.sublabel}` : ''}${node.badge ? `, ${node.badge}` : ''}`}
                onKeyDown={
                  clickable && onNodeClick
                    ? (e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onNodeClick(node);
                        }
                      }
                    : undefined
                }
              >
                {isSelected && (
                  <ellipse
                    cx={node.x}
                    cy={node.y + (node.h ?? 28) * 0.65}
                    rx={(node.w ? node.w / 2 : 52) + 12}
                    ry={ry + 8}
                    fill="none"
                    stroke="#1E6B43"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                  />
                )}

                {renderNodeGeometry(node, pal, isSelected)}

                {/* Node primary label centered inside/above top surface */}
                <text
                  x={node.x}
                  y={node.y + labelOffsetY + (node.sublabel ? -1 : 3)}
                  textAnchor="middle"
                  className="text-[11px] font-semibold tracking-tight"
                  fill="#1F2421"
                >
                  {node.label}
                </text>
                {node.sublabel && (
                  <text
                    x={node.x}
                    y={node.y + labelOffsetY + 11}
                    textAnchor="middle"
                    className="font-mono text-[9px] font-medium"
                    fill={pal.ink}
                  >
                    {node.sublabel}
                  </text>
                )}

                {/* Optional floating metric badge */}
                {node.badge && (
                  <g className="pointer-events-none">
                    <rect
                      x={node.x - badgeW / 2}
                      y={node.y - ry - 26}
                      width={badgeW}
                      height={19}
                      rx={4}
                      fill={badgePal.top}
                      stroke={node.badgeTone === 'coral' ? '#B91C1C' : '#1F2421'}
                      strokeWidth={1.2}
                    />
                    <text
                      x={node.x}
                      y={node.y - ry - 13}
                      textAnchor="middle"
                      className="font-mono text-[9.5px] font-semibold"
                      fill={badgePal.ink}
                    >
                      {node.badge}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 4. Floating callout cards anchored to nodes */}
          {scene.callouts?.map(renderCallout)}
        </svg>
      </div>

      {/* Bottom-left Legend */}
      {activeLegend.length > 0 && (
        <div className="px-3.5 py-2 border-t border-[#E2DBD0] bg-[#FAF8F3]/90 flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#525954]">Legend</span>
          {activeLegend.map((item) => (
            <div key={`${item.color}-${item.label}`} className="inline-flex items-center gap-1.5 text-[11px] text-[#1F2421]">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full border border-[#1F2421]/40 shrink-0"
                style={{ backgroundColor: PACKET_COLORS[item.color].dot }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
