import { useAppStore } from '../../store/appStore';
import { Card, CardHeader, Select, Badge, Button } from '../ui';
import { cn, formatTimeDisplay, formatNumber } from '../../utils/helpers';
import { MAP_NODES, M_PER_PX } from '../../constants';
import { dijkstra, getEdgeStates } from '../../data/initialData';
import { useMemo } from 'react';

export function RoutePanel() {
  const { items, routeFrom, routeTo, setRouteFrom, setRouteTo, time } = useAppStore();
  
  const edgeStates = useMemo(() => getEdgeStates(items), [items, time]);
  const normalRoute = useMemo(() => dijkstra(routeFrom, routeTo, {}), [routeFrom, routeTo]);
  const currentRoute = useMemo(() => dijkstra(routeFrom, routeTo, edgeStates), [routeFrom, routeTo, edgeStates]);
  
  const namedNodes = Object.entries(MAP_NODES).filter(([, v]) => v.label);

  const changed = normalRoute && currentRoute && normalRoute.path.join() !== currentRoute.path.join();
  const noRoute = !currentRoute;

  return (
    <Card>
      <CardHeader title="Rute alternatif" />
      
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Dari</label>
          <Select
            value={routeFrom}
            onChange={e => setRouteFrom(e.target.value)}
            className="w-full"
          >
            {namedNodes.map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-sier-dark mb-1">Ke</label>
          <Select
            value={routeTo}
            onChange={e => setRouteTo(e.target.value)}
            className="w-full"
          >
            {namedNodes.map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </Select>
        </div>
      </div>
      
      <div className="p-3 bg-sier-gray/50 rounded-lg text-sm">
        {noRoute ? (
          <div className="text-sier-red font-semibold">
            Tidak ada rute yang dapat dilalui dari {MAP_NODES[routeFrom]?.label} ke {MAP_NODES[routeTo]?.label}: semua akses tertutup.
            <br /><span className="text-sier-gray font-normal">Hanya kendaraan darurat dengan izin operator.</span>
          </div>
        ) : changed ? (
          <div>
            <div className="text-sier-teal font-semibold">Rute dialihkan.</div>
            <div className="text-sier-gray text-xs mt-1">
              Rute alternatif (hijau): {formatNumber(Math.round(currentRoute!.len * M_PER_PX))} m · 
              rute normal (abu-abu putus-putus): {formatNumber(Math.round(normalRoute!.len * M_PER_PX))} m · 
              tambahan {formatNumber(Math.round((currentRoute!.len - normalRoute!.len) * M_PER_PX))} m.
            </div>
          </div>
        ) : (
          <div className="text-sier-green font-semibold">
            Rute normal dapat dilalui: {formatNumber(Math.round(currentRoute!.len * M_PER_PX))} m. Tidak ada pengalihan.
          </div>
        )}
      </div>
    </Card>
  );
}