import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SIERItem, User, RouteResult, IncidentType, IncidentItem } from '../types';
import { SIER09_INITIAL, createIncident, sampleSensors, getEdgeStates, dijkstra, getIncidentModel } from '../data/initialData';
import { SCENARIOS, MAP_NODES, CAMERA_FEEDS, EDGE_WEIGHTS, USERS } from '../constants';

interface AppState {
  // Auth
  user: User | null;
  isLoggedIn: boolean;
  login: (username: string, password: string) => boolean;
  loginAs: (user: User) => void;
  logout: () => void;

  // Time simulation
  time: number;
  speed: 1 | 5 | 10;
  setSpeed: (s: 1 | 5 | 10) => void;
  tick: () => void;

  // Data
  items: SIERItem[];
  addIncident: (type: keyof typeof SCENARIOS) => void;
  updateItem: (id: string, updates: Partial<SIERItem>) => void;

  // Auto sensor update
  autoSensor: boolean;
  autoFrom: number;
  toggleAutoSensor: (enabled: boolean) => void;

  // Selection
  selectedId: string | null;
  selectItem: (id: string | null) => void;

  // Routing
  routeFrom: string;
  routeTo: string;
  setRouteFrom: (from: string) => void;
  setRouteTo: (to: string) => void;
  getRoute: (useCurrentState: boolean) => RouteResult | null;

  // Notifications
  unreadCount: number;
  addNotification: () => void;
  clearNotifications: () => void;

  // UI
  activeTab: string;
  setActiveTab: (tab: string) => void;

  // Camera feeds
  cameraIRMode: Record<string, boolean>;
  globalIRMode: boolean;
  toggleCameraIR: (cameraId: string, ir: boolean) => void;
  setGlobalIR: (ir: boolean) => void;

  // Detection logs
  detectionLogs: Array<{ cam: string; kelas: string; severity: string | null; conf: number; bbox: number[]; mode: 'day' | 'IR'; t: string }>;
  addDetectionLog: (log: { cam: string; kelas: string; severity: string | null; conf: number; bbox: number[]; mode: 'day' | 'IR'; t: string }) => void;

  // Stats
  kbSent: number;
  detectionsCount: number;
  eventsCount: number;
  incrementStats: (type: 'kb' | 'det' | 'ev', value?: number) => void;

  // Work order sequence
  woSeq: number;
  nextWO: () => string;

  // Hold state for click handling
  hold: boolean;
  setHold: (hold: boolean) => void;
}

const INITIAL_TIME = 0;
const NAMED_NODES = Object.entries(MAP_NODES).filter(([, v]) => v.label);

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Auth
      user: null,
      isLoggedIn: false,
      login: (username, password) => {
        const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, '');
        const u = norm(username);
        const pw = norm(password);
        const found = USERS.find(x => 
          norm(x.u) === u || 
          norm(x.name) === u || 
          norm(x.u.replace('pic.', '')) === u
        );
        if (!u || !found) return false;
        if (pw !== 'sier2026') return false;
        const user = { role: found.role, name: found.name, u: found.u, ket: found.ket };
        set({ user, isLoggedIn: true });
        return true;
      },
      loginAs: (user) => set({ user, isLoggedIn: true }),
      logout: () => set({ user: null, isLoggedIn: false, activeTab: 't-peta' }),

      // Time
      time: INITIAL_TIME,
      speed: 1,
      setSpeed: (s) => set({ speed: s }),
      tick: () => {
        const { time, speed, items, autoSensor, autoFrom } = get();
        const newTime = time + speed;
        
        // Auto sensor update
        let updatedItems = items;
        if (autoSensor) {
          updatedItems = items.map(it => {
            if (it.kind === 'aset' && newTime >= autoFrom + it.off && (newTime - autoFrom - it.off) % 5 === 0) {
              return { ...it, updAt: newTime };
            }
            return it;
          });
        }

        // Sample sensors for incidents
        sampleSensors(updatedItems.filter(x => x.kind === 'inc'), newTime);

        // Update incident severity changes
        updatedItems = updatedItems.map(it => {
          if (it.kind === 'inc' && it.flow !== 'Selesai') {
            const model = getIncidentModel(it, newTime);
            if (it.lastLv && it.lastLv !== model.lv) {
              return { 
                ...it, 
                lastLv: model.lv,
                log: [...it.log, [newTime, `Keparahan berubah: ${it.lastLv} → ${model.lv}`]]
              };
            }
            return { ...it, lastLv: model.lv };
          }
          return it;
        });

        set({ time: newTime, items: updatedItems });
      },

      // Data
      items: SIER09_INITIAL as SIERItem[],
      addIncident: (type: IncidentType) => {
        const { time, items } = get();
        if (items.some((x): x is IncidentItem => x.kind === 'inc' && x.type === type && x.flow !== 'Selesai')) return;
        const incident = createIncident(type, time);
        const newItems = [...items, incident];
        set({ items: newItems, selectedId: incident.id, eventsCount: get().eventsCount + 1 });
      },
      updateItem: (id, updates) => set(state => ({
        items: state.items.map(it => it.id === id ? ({ ...it, ...updates } as SIERItem) : it)
      })),

      // Auto sensor
      autoSensor: false,
      autoFrom: 0,
      toggleAutoSensor: (enabled) => set({ 
        autoSensor: enabled, 
        autoFrom: enabled ? get().time : 0,
        items: enabled ? get().items.map(it => it.kind === 'aset' && it.off === 0 ? { ...it, updAt: get().time } : it) : get().items
      }),

      // Selection
      selectedId: null,
      selectItem: (id) => set({ selectedId: id }),

      // Routing
      routeFrom: 'G',
      routeTo: 'T01',
      setRouteFrom: (from) => set({ routeFrom: from }),
      setRouteTo: (to) => set({ routeTo: to }),
      getRoute: (useCurrentState) => {
        const { items, routeFrom, routeTo } = get();
        const edgeStates = useCurrentState ? getEdgeStates(items) : undefined;
        return dijkstra(routeFrom, routeTo, edgeStates);
      },

      // Notifications
      unreadCount: 0,
      addNotification: () => set(state => ({ unreadCount: state.unreadCount + 1 })),
      clearNotifications: () => set({ unreadCount: 0 }),

      // UI
      activeTab: 't-peta',
      setActiveTab: (tab) => set({ activeTab: tab }),

      // Camera feeds
      cameraIRMode: CAMERA_FEEDS.reduce((acc, f) => ({ ...acc, [f.id]: false }), {}),
      globalIRMode: false,
      toggleCameraIR: (cameraId, ir) => set(state => ({ cameraIRMode: { ...state.cameraIRMode, [cameraId]: ir } })),
      setGlobalIR: (ir) => set({ 
        globalIRMode: ir, 
        cameraIRMode: CAMERA_FEEDS.reduce((acc, f) => ({ ...acc, [f.id]: ir }), {}) 
      }),

      // Detection logs
      detectionLogs: [],
      addDetectionLog: (log) => set(state => ({
        detectionLogs: [log, ...state.detectionLogs].slice(0, 80)
      })),

      // Stats
      kbSent: 0,
      detectionsCount: 0,
      eventsCount: 0,
      incrementStats: (type, value = 1) => set(state => ({
        [type === 'kb' ? 'kbSent' : type === 'det' ? 'detectionsCount' : 'eventsCount']: state[type === 'kb' ? 'kbSent' : type === 'det' ? 'detectionsCount' : 'eventsCount'] + value
      })),

      // Work order
      woSeq: 1,
      nextWO: () => {
        const seq = get().woSeq;
        set({ woSeq: seq + 1 });
        return `TG-${String(seq).padStart(3, '0')}`;
      },

      // Hold
      hold: false,
      setHold: (hold) => set({ hold }),
    }),
    {
      name: 'dashcam-sier-store',
      partialize: (state) => ({
        user: state.user,
        isLoggedIn: state.isLoggedIn,
        speed: state.speed,
        autoSensor: state.autoSensor,
        routeFrom: state.routeFrom,
        routeTo: state.routeTo,
        cameraIRMode: state.cameraIRMode,
        globalIRMode: state.globalIRMode,
      }),
    }
  )
);