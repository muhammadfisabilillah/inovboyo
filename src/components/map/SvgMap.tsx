import { useEffect, useMemo, useRef } from 'react';
import { MAP_NODES, MAP_EDGES, EDGE_COLORS, SCENARIOS, STATUS_COLORS } from '../../constants';
import { ASSET_CARDS, MAP_SVG_SEGMENTS } from '../../data/sierMap';
import { ageOf, dijkstra, getEdgeStates, getIncidentModel } from '../../data/initialData';
import type { RouteResult, SIERItem } from '../../types';
import { cn } from '../../utils/helpers';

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
// Peta alias: lapisan SVG lama 'Pompa' kini dikendalikan toggle 'Air'.
const ALIAS: Record<string, string> = { Pompa: 'Air' };
const layerOn = (layers: Record<string, boolean>, id: string) => on(layers, ALIAS[id] ?? id);

// Lapisan latar yang diambil apa adanya dari prototipe. Setelah HTML dipasang lewat
// dangerouslySetInnerHTML, class "fixed" ditambahkan langsung ke grup PJU yang sudah diperbaiki
// (children hasil dangerouslySetInnerHTML bukan node React, jadi manipulasi DOM aman).
// Legenda bawaan SVG disembunyikan karena legenda HTML di bawah peta yang dipakai.
function SegmentLayer({ html, fixed }: { html: string; fixed: Set<string> }) {
  const ref = useRef<SVGGElement>(null);
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    const legend = Array.from(g.querySelectorAll('g')).find(x => x.id === 'Legenda');
    legend?.setAttribute('display', 'none');
    fixed.forEach(id => {
      const el = Array.from(g.querySelectorAll('g')).find(x => x.id === id);
      el?.classList.add('fixed');
    });
  }, [html, fixed]);
  return <g ref={ref} dangerouslySetInnerHTML={{ __html: html }} />;
}

export function SvgMap({ items, time, selectedId, selectItem, layers, routeFrom, routeTo }: SvgMapProps) {
  const edgeStates = useMemo(() => getEdgeStates(items, time), [items, time]);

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

  const changed = !!(normalRoute && currentRoute && normalRoute.path.join() !== currentRoute.path.join());

  const assets = items.filter(x => x.kind === 'aset');
  const incidents = items.filter((x): x is Extract<SIERItem, { kind: 'inc' }> => x.kind === 'inc' && x.flow !== 'Selesai');

  // PJU yang fotonya sudah disetujui Command Center tampil "menyala" (class fixed, sama dengan prototipe).
  const fixedPju = useMemo(() => {
    const set = new Set<string>();
    items.forEach(a => {
      if (a.kind === 'aset' && a.jenis === 'PJU' && a.status === 'Normal' && a.approvedBy) {
        // id grup di peta: pju-k03-padam / pju-k09-padam (lok "K-03" tanpa tanda hubung).
        set.add(`pju-${a.lok.toLowerCase().replace(/[^a-z0-9]/g, '')}-padam`);
      }
    });
    return set;
  }, [items]);

  // Kode aset yang sedang punya kejadian aktif (untuk ring di kartu status).
  const activeAssetCodes = new Set<string>();
  incidents.forEach(inc => {
    const c = SCENARIOS[inc.type];
    if (c?.lokCode) activeAssetCodes.add(c.lokCode);
    if (c?.tenant) activeAssetCodes.add(c.tenant);
  });

  return (
    <svg
      viewBox="0 0 1240 960"
      className="w-full h-auto block bg-[#F5F4E9]"
      role="img"
      aria-label="Peta skematik kawasan SIER"
    >
      <defs>
        <radialGradient id="fl" cx="50%" cy="85%" r="60%">
          <stop offset="0" stopColor="#3D8BC9" stopOpacity="0.75" />
          <stop offset="0.7" stopColor="#5AA2D6" stopOpacity="0.45" />
          <stop offset="1" stopColor="#5AA2D6" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Background skematik dari prototipe (per lapisan, bisa disembunyikan) */}
      {MAP_SVG_SEGMENTS.map((seg, i) =>
        seg.id && !layerOn(layers, seg.id) ? null : (
          <SegmentLayer key={i} html={seg.html} fixed={fixedPju} />
        )
      )}

      {/* Status ruas jalan */}
      {on(layers, 'lyr-traffic') &&
        MAP_EDGES.map(e => {
          const a = MAP_NODES[e.a];
          const b = MAP_NODES[e.b];
          if (!a || !b) return null;
          const state = edgeStates[e.k] || 'lancar';
          const width = state === 'lancar' ? 5 : 12;
          const opacity = state === 'lancar' ? 0.55 : 0.9;
          const mx = (a.x + b.x) / 2;
          const my = (a.y + b.y) / 2;
          return (
            <g key={e.k}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={EDGE_COLORS[state] || '#868E96'}
                strokeWidth={width}
                strokeOpacity={opacity}
                strokeLinecap="round"
                className={state === 'tutup' || state === 'macet' ? 'animate-blink' : undefined}
              >
                <title>{`${e.k} · ${state}`}</title>
              </line>
              {state === 'tutup' && (
                <g transform={`translate(${mx} ${my})`} pointerEvents="none">
                  <rect x={-44} y={-10} width={88} height={20} rx={4} fill="#C92A2A" stroke="#fff" strokeWidth={1.5} />
                  <text y={4} textAnchor="middle" fontFamily="Inter, Arial" fontSize={10} fontWeight={800} fill="#fff">RUAS DITUTUP</text>
                </g>
              )}
            </g>
          );
        })}

      {/* Rute normal & rute alternatif */}
      {on(layers, 'lyr-route') && normalRoute && points(normalRoute) && (
        <polyline
          points={points(normalRoute)}
          fill="none"
          stroke="#495057"
          strokeWidth={4}
          strokeDasharray="10 8"
          opacity={changed ? 0.7 : 0.4}
        />
      )}
      {on(layers, 'lyr-route') && currentRoute && points(currentRoute) && (
        <g pointerEvents="none">
          {/* halo lembut agar rute menonjol dari peta */}
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#20C997"
            strokeWidth={16}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.2}
          />
          {/* outline gelap */}
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#083D33"
            strokeWidth={10}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.9}
          />
          {/* garis utama hijau terang */}
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#20C997"
            strokeWidth={7}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* dash putih animasi di tengah */}
          <polyline
            points={points(currentRoute)}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth={2}
            strokeDasharray="6 10"
            opacity={0.9}
            className="route-dash"
          />

          {/* panah arah per segmen */}
          {currentRoute.path.slice(1).map((nodeId, i) => {
            const a = MAP_NODES[currentRoute.path[i]];
            const b = MAP_NODES[nodeId];
            if (!a || !b) return null;
            const mx = (a.x + b.x) / 2;
            const my = (a.y + b.y) / 2;
            const deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
            return (
              <path
                key={`${nodeId}-${i}`}
                d="M-5 -4 L5 0 L-5 4 Z"
                fill="#083D33"
                stroke="#FFFFFF"
                strokeWidth={0.8}
                transform={`translate(${mx} ${my}) rotate(${deg})`}
              />
            );
          })}

          {MAP_NODES[routeFrom] && (
            <g>
              <circle cx={MAP_NODES[routeFrom].x} cy={MAP_NODES[routeFrom].y} r={11} fill="#0B6E78" stroke="#fff" strokeWidth={2.5} />
              <text x={MAP_NODES[routeFrom].x} y={MAP_NODES[routeFrom].y + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff">A</text>
            </g>
          )}
          {MAP_NODES[routeTo] && (
            <g>
              <circle cx={MAP_NODES[routeTo].x} cy={MAP_NODES[routeTo].y} r={11} fill="#20C997" stroke="#fff" strokeWidth={2.5} />
              <text x={MAP_NODES[routeTo].x} y={MAP_NODES[routeTo].y + 4} textAnchor="middle" fontSize={11} fontWeight={800} fill="#083D33">B</text>
            </g>
          )}
        </g>
      )}

      {/* Kartu status aset */}
      {on(layers, 'Kartu status SIER09') &&
        assets.map(a => {
          const pos = ASSET_CARDS.find(c => c.code === a.id);
          if (!pos) return null;
          const color = STATUS_COLORS[a.status] || '#868E96';
          const age = ageOf(a, time);
          const selected = selectedId === a.id;
          const hasIncident = activeAssetCodes.has(a.id);

          return (
            <g
              key={a.id}
              className={cn('cursor-pointer', hasIncident && 'asset-tile')}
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
              {(selected || hasIncident) && (
                <rect
                  x={pos.x - 4}
                  y={pos.y - 4}
                  width={pos.w + 8}
                  height={pos.h + 8}
                  rx={9}
                  fill="none"
                  stroke="#E03131"
                  strokeWidth={selected ? 3 : 2}
                  opacity={selected ? 1 : 0.75}
                  className={hasIncident && !selected ? 'animate-blink' : undefined}
                />
              )}
              <rect x={pos.x} y={pos.y} width={pos.w} height={pos.h} rx={6} fill="#FFFFFF" stroke={color} strokeWidth={1.5} />
              <rect x={pos.x} y={pos.y} width={5} height={pos.h} rx={2.5} fill={color} />
              {/* Titik merah: aset punya insiden aktif (termasuk kejadian simulasi) */}
              {(a.ins || hasIncident) && (
                <circle cx={pos.x + pos.w - 8} cy={pos.y + 8} r={4.5} fill="#E03131" stroke="#FFFFFF" strokeWidth={1.5} />
              )}
              <text x={pos.x + 9} y={pos.y + 14} fontSize={9.5} fontWeight={700} fill="#2B2B2B">
                {a.id}
                <tspan fill={color}> · {a.status}</tspan>
              </text>
              <text x={pos.x + 9} y={pos.y + 27} fontSize={8.5} fill="#6A6A6A">
                <tspan fill={age > 15 ? '#C92A2A' : '#2F9E44'}>{age} mnt</tspan>
                <tspan> · {a.pic}</tspan>
              </text>
            </g>
          );
        })}

      {/* Efek visual & ikon kejadian */}
      {on(layers, 'lyr-inc') &&
        incidents.map(inc => {
          const c = SCENARIOS[inc.type];
          if (!c) return null;
          const [x, y] = c.at;
          const selected = selectedId === inc.id;
          const isNew = inc.flow === 'Terdeteksi';
          const m = getIncidentModel(inc, time);
          const v = m.v;

          return (
            <g key={inc.id}>
              {/* Overlay visual sesuai jenis kejadian */}
              <g pointerEvents="none">
                {inc.type === 'banjir' && v > 0.5 && (
                  <ellipse cx={x} cy={y} rx={30 + v * 2.4} ry={46 + v * 2.6} fill="url(#fl)" opacity={Math.min(1, v / 10)} />
                )}
                {inc.type === 'kebakaran' && v > 40 && (() => {
                  const k = Math.min(1.6, 0.5 + (v - 32) / 100);
                  return (
                    <g transform={`translate(${x} ${y}) scale(${k})`}>
                      <circle cx={-10} cy={-55} r={22} fill="#868E96" opacity={0.55} />
                      <circle cx={14} cy={-78} r={28} fill="#868E96" opacity={0.4} />
                      <path className="flame" d="M-26 0 Q-30 -30 -12 -46 Q-14 -24 0 -30 Q4 -52 18 -60 Q16 -30 30 -20 Q32 -6 26 0 Z" fill="#FF922B" />
                      <path className="flame" d="M-12 0 Q-14 -18 -2 -28 Q2 -14 12 -22 Q14 -8 12 0 Z" fill="#FFD43B" />
                    </g>
                  );
                })()}
                {inc.type === 'kemacetan' && m.lv !== 'Lancar' &&
                  Array.from({ length: m.lv === 'Macet' ? 9 : 5 }).map((_, i) => (
                    <rect
                      key={i}
                      x={340 + i * 38}
                      y={414 + (i % 2) * 18}
                      width={22}
                      height={11}
                      rx={3}
                      fill={['#E03131', '#1C7ED6', '#F1F3F5', '#495057', '#F59F00'][i % 5]}
                      stroke="#2B2B2B"
                      strokeWidth={0.6}
                    />
                  ))}
                {inc.type === 'kecelakaan' && (
                  <g transform={`translate(${x} ${y - 6})`}>
                    <rect x={-16} y={-7} width={26} height={14} rx={3} fill="#E03131" transform="rotate(25)" />
                    <rect x={2} y={-10} width={30} height={15} rx={2} fill="#F1F3F5" stroke="#495057" transform="rotate(-15)" />
                  </g>
                )}
                {c.tenant && inc.flow !== 'Terdeteksi' && m.lv === 'HIGH' && (() => {
                  const b = c.tenant === 'K-11' ? [356, 111, 148, 143] : [356, 596, 313, 164];
                  return (
                    <>
                      <rect className="animate-blink" x={b[0]} y={b[1]} width={b[2]} height={b[3]} fill="none" stroke="#F59F00" strokeWidth={5} />
                      <text x={b[0] + b[2] / 2} y={b[1] + b[3] - 8} textAnchor="middle" fontFamily="Inter, Arial" fontSize={11} fontWeight={800} fill="#9C4A00">
                        GUDANG TENANT TERDAMPAK
                      </text>
                    </>
                  );
                })()}
              </g>

              {/* Ikon kejadian (dapat diklik) */}
              <g
                className="cursor-pointer"
                transform={`translate(${x + 26} ${y - 38})`}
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
                <circle r={selected ? 20 : 17} fill="#fff" stroke={isNew ? '#E03131' : '#E8590C'} strokeWidth={selected ? 4 : 3} />
                {isNew && (
                  <circle r={17} fill="none" stroke="#E03131" strokeWidth={3}>
                    <animate attributeName="r" from={14} to={30} dur="1.6s" repeatCount="indefinite" />
                    <animate attributeName="opacity" from={0.8} to={0} dur="1.6s" repeatCount="indefinite" />
                  </circle>
                )}
                <text y={6} textAnchor="middle" fontSize={17}>{c.ic}</text>
                <title>{`${c.judul} · ${c.lok} · ${inc.flow}`}</title>
              </g>

              {/* Label kejadian: badge kecil di atas ikon, selalu terlihat walau kartu aset muncul. */}
              <g pointerEvents="none" transform={`translate(${x + 26} ${y - 66})`}>
                <rect x={-36} y={-8} width={72} height={15} rx={7.5} fill="#FFFFFF" stroke={isNew ? '#E03131' : '#E8590C'} strokeWidth={1.2} />
                <text y={3} textAnchor="middle" fontFamily="Inter, Arial" fontSize={8.5} fontWeight={800} fill={isNew ? '#C92A2A' : '#B24A0A'}>
                  {c.judul.split(' ')[0]} · {isNew ? 'BARU' : inc.flow === 'Selesai' ? 'SELESAI' : 'DIPROSES'}
                </text>
              </g>
            </g>
          );
        })}
    </svg>
  );
}
