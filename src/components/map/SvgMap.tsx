import { useMemo } from 'react';
import { MAP_NODES, MAP_EDGES, EDGE_COLORS, SCENARIOS, STATUS_COLORS } from '../../constants';
import { ASSET_CARDS, MAP_SVG_SEGMENTS } from '../../data/sierMap';
import { ageOf, dijkstra, getEdgeStates } from '../../data/initialData';
import type { RouteResult, SIERItem } from '../../types';

interface SvgMapProps {
  items: SIERItem[];
  time: number;
  selectedId: string | null;
  selectItem: (id: string | null) => void;
  layers: Record<string, boolean>;
  routeFrom: string;
  routeTo: string;
}

const on = (layers: Record<string, boolean>, id: string) => layers[id] !== false;

export function SvgMap({ items, time, selectedId, selectItem, layers, routeFrom, routeTo }: SvgMapProps) {
  const edgeStates = useMemo(() => getEdgeStates(items), [items]);

  const normalRoute = useMemo<RouteResult | null>(() => {
    if (!routeFrom || !routeTo) return null;
    return dijkstra(routeFrom, routeTo, {});
  }, [routeFrom, routeTo]);

  const currentRoute = useMemo<RouteResult | null>(() => {
    if (!routeFrom || !routeTo) return null;
    return dijkstra(routeFrom, routeTo, edgeStates);
  }, [routeFrom, routeTo, edgeStates]);

  const points = (route?: RouteResult | null) =>
    route
      ?.path.map(id => MAP_NODES[id])
      .filter(Boolean)
      .map(n => `${n!.x},${n!.y}`)
      .join(' ') || '';

  const assets = items.filter(x => x.kind === 'aset');
  const incidents = items.filter((x): x is Extract<SIERItem, { kind: 'inc' }> => x.kind === 'inc' && x.flow !== 'Selesai');

  return (
    <svg
      viewBox="0 0 1240 960"
      className="w-full h-auto block bg-[#F5F4E9]"
      role="img"
      aria-label="Peta skematik kawasan SIER"
    >
      {/* Background skematik dari prototipe (per lapisan, bisa disembunyikan) */}
      {MAP_SVG_SEGMENTS.map((seg, i) =>
        seg.id && !on(layers, seg.id) ? null : (
          <g key={i} dangerouslySetInnerHTML={{ __html: seg.html }} />
        )
      )}

      {/* Status ruas jalan */}
      {on(layers, 'lyr-traffic') &&
        MAP_EDGES.map(e => {
          const a = MAP_NODES[e.a];
          const b = MAP_NODES[e.b];
          if (!a || !b) return null;
          const state = edgeStates[e.k] || 'lancar';
          const width = state === 'tutup' ? 6 : state === 'lancar' ? 3 : 4;
          const dash = state === 'lancar' ? '8 6' : state === 'tutup' ? '4 4' : undefined;
          return (
            <line
              key={e.k}
              x1={a.x}
              y1={a.y}
              x2={b.x}
              y2={b.y}
              stroke={EDGE_COLORS[state] || '#868E96'}
              strokeWidth={width}
              strokeOpacity={state === 'lancar' ? 0.6 : 0.9}
              strokeDasharray={dash}
              strokeLinecap="round"
            >
              <title>{`${e.k} · ${state}`}</title>
            </line>
          );
        })}

      {/* Rute normal & rute alternatif */}
      {on(layers, 'lyr-route') && normalRoute && points(normalRoute) && (
        <polyline
          points={points(normalRoute)}
          fill="none"
          stroke="#495057"
          strokeWidth={3}
          strokeDasharray="10 8"
          opacity={0.5}
        />
      )}
      {on(layers, 'lyr-route') && currentRoute && points(currentRoute) && (
        <>
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#12B886"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={1.5}
            strokeDasharray="6 10"
            opacity={0.7}
          />
        </>
      )}

      {/* Kartu status aset */}
      {on(layers, 'Kartu status SIER09') &&
        assets.map(a => {
          const pos = ASSET_CARDS.find(c => c.code === a.id);
          if (!pos) return null;
          const color = STATUS_COLORS[a.status] || '#868E96';
          const age = ageOf(a, time);
          const selected = selectedId === a.id;
          const label = `${a.id} · ${a.jenis}${a.nama ? ' · ' + a.nama : ''}`;

          return (
            <g
              key={a.id}
              className="cursor-pointer"
              onClick={() => selectItem(a.id)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectItem(a.id);
                }
              }}
            >
              <rect
                x={pos.x - 5}
                y={pos.y - 5}
                width={pos.w + 10}
                height={pos.h + 10}
                rx={10}
                fill="none"
                stroke="#E03131"
                strokeWidth={3}
                opacity={selected ? 1 : 0}
              />
              <rect x={pos.x} y={pos.y} width={pos.w} height={pos.h} rx={7} fill="#FFFFFF" stroke={color} strokeWidth={2} />
              <rect x={pos.x} y={pos.y} width={6} height={pos.h} rx={3} fill={color} />
              <text x={pos.x + 11} y={pos.y + 15} fontSize={9.5} fontWeight={700} fill="#2B2B2B">
                {label}
              </text>
              <text x={pos.x + 11} y={pos.y + 30} fontSize={9} fontWeight={600}>
                <tspan fill={color}>{a.status}</tspan>
                <tspan fill="#6A6A6A"> · upd </tspan>
                <tspan fill={age > 15 ? '#C92A2A' : '#2F9E44'}>{age} mnt</tspan>
                <tspan fill="#6A6A6A"> · {a.pic}</tspan>
              </text>
            </g>
          );
        })}

      {/* Kejadian terdeteksi */}
      {on(layers, 'lyr-inc') &&
        incidents.map(inc => {
          const c = SCENARIOS[inc.type];
          if (!c) return null;
          const [x, y] = c.at;
          const selected = selectedId === inc.id;
          const isNew = inc.flow === 'Terdeteksi';

          return (
            <g
              key={inc.id}
              className="cursor-pointer"
              onClick={() => selectItem(inc.id)}
              role="button"
              tabIndex={0}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  selectItem(inc.id);
                }
              }}
            >
              {isNew && (
                <circle cx={x} cy={y} r={14} fill="none" stroke="#E03131" strokeWidth={2} opacity={0.6}>
                  <animate attributeName="r" from={12} to={28} dur="1.5s" repeatCount="indefinite" />
                  <animate attributeName="opacity" from="0.6" to="0" dur="1.5s" repeatCount="indefinite" />
                </circle>
              )}
              <circle cx={x} cy={y} r={13} fill="#FFFFFF" stroke={selected ? '#E03131' : '#E8590C'} strokeWidth={selected ? 3 : 2} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize={12}>
                {c.ic}
              </text>
              {selected && (
                <rect x={x - 20} y={y - 20} width={40} height={40} rx={8} fill="none" stroke="#E03131" strokeWidth={2} strokeDasharray="4 3" />
              )}
              <title>{`${c.judul} · ${c.lok} · ${inc.flow}`}</title>
            </g>
          );
        })}
    </svg>
  );
}