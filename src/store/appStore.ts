import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { SIERItem, User, UserRole, RouteResult, IncidentType, IncidentItem, ToastMessage, NotificationEntry } from '../types';
import { SIER09_INITIAL, createIncident, sampleSensors, getEdgeStates, dijkstra, getIncidentModel, formatTime } from '../data/initialData';
import { SCENARIOS, CAMERA_FEEDS, USERS } from '../constants';
import { TENANT_SEED, type Tenant } from '../data/tenants';
import { deriveUtilityTasks, SLA_MINUTES, type TaskStatus, type UtilityTask } from '../data/utilities';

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

  // Alur penanganan
  verifyItem: (id: string) => void;
  startItem: (id: string) => void;
  finishItem: (id: string, photo: string, note: string, safe: boolean) => void;
  approveItem: (id: string) => void;
  rejectItem: (id: string, reason: string) => void;

  // Modal alur kerja
  fixTargetId: string | null;
  reviewTargetId: string | null;
  openFix: (id: string) => void;
  closeFix: () => void;
  openReview: (id: string) => void;
  closeReview: () => void;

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

  // Notifications & toast
  unreadCount: number;
  notifications: NotificationEntry[];
  notify: (message: string, type?: ToastMessage['type']) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;
  toasts: ToastMessage[];
  pushToast: (message: string, type?: ToastMessage['type']) => void;
  removeToast: (id: string) => void;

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

  // Industri (CRUD — operator bisa tambah/edit/hapus; tersimpan di browser)
  tenants: Tenant[];
  addTenant: (t: Omit<Tenant, 'id'>) => void;
  updateTenant: (id: string, updates: Partial<Tenant>) => void;
  deleteTenant: (id: string) => void;
  resetTenants: () => void;

  // Tugas utilitas (Fase 4 — satu alur fault->task; tersimpan di browser)
  utilityTasks: UtilityTask[];
  verifyUtilityTask: (id: string) => void;
  startUtilityTask: (id: string) => void;
  finishUtilityTask: (id: string, photo: string, note: string, safe: boolean) => void;
  approveUtilityTask: (id: string) => void;
  rejectUtilityTask: (id: string, reason: string) => void;
  resetUtilityTasks: () => void;
  utilityFocus: { id: string; lat: number; lon: number; nonce: number } | null;
  setUtilityFocus: (f: { id: string; lat: number; lon: number; nonce: number } | null) => void;
  focusedTaskId: string | null;
  showUtilityTask: (id: string) => void;
}

const INITIAL_TIME = 0;
let toastSeq = 1;

function landingTab(role: UserRole): string {
  if (role === 'mgmt') return 't-lap';
  if (role === 'op' || role === 'guest') return 't-peta';
  return 't-tugas';
}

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
        set({ user, isLoggedIn: true, activeTab: landingTab(found.role) });
        get().pushToast('Masuk sebagai ' + found.name, 'success');
        return true;
      },
      loginAs: (user) => {
        set({ user, isLoggedIn: true, activeTab: landingTab(user.role) });
        get().pushToast('Masuk sebagai ' + user.name, 'success');
      },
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

        // Reminder SLA (sekali per task): 30 mnt sebelum batas & saat lewat 90 mnt simulasi.
        let slaChanged = false;
        const nextTasks = get().utilityTasks.map(t => {
          if (t.assignedAt == null || (t.status !== 'Ditugaskan' && t.status !== 'Dalam penanganan')) return t;
          const rem = SLA_MINUTES - (newTime - t.assignedAt);
          if (rem <= 0 && !t.slaOverdueNotified) {
            slaChanged = true;
            get().notify(`⚠ SLA lewat: ${t.id} (${t.sourceLabel}) belum mengirim foto perbaikan.`, 'error');
            return { ...t, slaWarned: true, slaOverdueNotified: true };
          }
          if (rem <= 30 && rem > 0 && !t.slaWarned) {
            slaChanged = true;
            get().notify(`⏰ Pengingat SLA: ${t.id} sisa ${rem} menit — PIC ${t.pic} belum mengirim foto.`, 'warning');
            return { ...t, slaWarned: true };
          }
          return t;
        });
        if (slaChanged) set({ utilityTasks: nextTasks });

        set({ time: newTime, items: updatedItems });
      },

      // Data
      items: SIER09_INITIAL as SIERItem[],
      addIncident: (type: IncidentType) => {
        const { time, items } = get();
        const c = SCENARIOS[type];
        if (items.some((x): x is IncidentItem => x.kind === 'inc' && x.type === type && x.flow !== 'Selesai')) {
          get().pushToast(c.judul + ' masih berjalan.', 'warning');
          return;
        }
        const incident = createIncident(type, time);
        set({
          items: [...items, incident],
          selectedId: incident.id,
          eventsCount: get().eventsCount + 1,
          routeTo: c.dest,
          activeTab: 't-peta',
        });
        get().addDetectionLog({
          cam: c.cam,
          kelas: c.ai,
          severity: null,
          conf: c.conf,
          bbox: [Math.floor(Math.random() * 400), Math.floor(Math.random() * 200), 80, 50],
          mode: 'day',
          t: formatTime(time),
        });
        get().incrementStats('kb', 0.9);
        get().notify('⚠ ' + c.judul + ' terdeteksi: ' + c.lok + '. Menunggu verifikasi operator.', 'warning');
      },
      updateItem: (id, updates) => set(state => ({
        items: state.items.map(it => it.id === id ? ({ ...it, ...updates } as SIERItem) : it)
      })),

      // Alur penanganan
      verifyItem: (id) => {
        const { items, user, time } = get();
        const it = items.find(x => x.id === id);
        if (!it) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Ruang Kontrol yang dapat memverifikasi. Keluar lalu masuk sebagai "operator".', 'error');
          return;
        }
        if (it.flow !== 'Terdeteksi') return;
        const wo = get().nextWO();
        const logs: [number, string][] = [...it.log, [time, 'Diverifikasi ' + user.name + ' dari monitoring CCTV & sensor']];
        if (it.kind === 'inc') {
          const m = getIncidentModel(it, time);
          logs.push([time, 'Model: keparahan ' + m.lv + ' · ' + m.size.map(s => s[0] + ' ' + s[1]).join(', ')]);
          const closed = Object.entries(SCENARIOS[it.type].edges[m.lv] || {}).filter(([, s]) => s === 'tutup');
          if (closed.length) logs.push([time, 'Ruas ditutup: ' + closed.map(([k]) => k).join(', ')]);
        }
        logs.push([time, 'Tugas ' + wo + ' dikirim ke PIC ' + it.pic]);
        set(state => ({
          items: state.items.map(x => x.id === id ? ({
            ...x,
            flow: 'Ditugaskan',
            verifiedAt: time,
            assignedAt: time,
            wo,
            log: logs,
          } as SIERItem) : x)
        }));
        get().notify('✔ Terverifikasi. Tugas ' + wo + ' dikirim ke PIC ' + it.pic + '.', 'success');
      },
      startItem: (id) => {
        const { items, user, time } = get();
        const it = items.find(x => x.id === id);
        if (!it) return;
        if (!user || user.role !== it.pic) {
          get().pushToast(`Hanya PIC ${it.pic} yang dapat menangani tugas ini. Keluar lalu masuk sebagai "pic.${it.pic.toLowerCase()}".`, 'error');
          return;
        }
        if (it.flow !== 'Ditugaskan') return;
        set(state => ({
          items: state.items.map(x => x.id === id ? ({
            ...x,
            flow: 'Dalam penanganan',
            repStart: time,
            log: [...x.log, [time, user.name + ' tiba & mulai penanganan']],
          } as SIERItem) : x)
        }));
      },
      finishItem: (id, photo, note, safe) => {
        const { items, user, time } = get();
        const it = items.find(x => x.id === id);
        if (!it) return;
        if (!user || user.role !== it.pic) {
          get().pushToast(`Hanya PIC ${it.pic} yang dapat mengirim foto perbaikan.`, 'error');
          return;
        }
        const model = it.kind === 'inc' ? getIncidentModel(it, time) : null;
        const logEntry: [number, string] = [time, user.name + ' mengirim foto bukti perbaikan ke Command Center' + (note ? ': ' + note : '')];
        set(state => ({
          fixTargetId: null,
          items: state.items.map(x => x.id === id ? ({
            ...x,
            flow: 'Menunggu verifikasi',
            submitAt: time,
            photo,
            note,
            safe,
            by: user.name,
            updAt: time,
            ...(x.kind === 'inc' && x.doneAt == null ? { doneAt: time } : {}),
            ...(x.kind === 'inc' && model ? { lvSubmit: model.lv } : {}),
            photos: [...(x.photos || []), { t: time, src: photo, note, by: user.name }],
            log: [...x.log, logEntry],
          } as SIERItem) : x)
        }));
        get().notify('📷 ' + user.name + ' mengirim foto perbaikan ' + (it.wo || it.id) + '. Menunggu verifikasi Command Center.', 'info');
      },
      approveItem: (id) => {
        const { items, user, time } = get();
        const it = items.find(x => x.id === id);
        if (!it) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Command Center yang dapat menyetujui perbaikan.', 'error');
          return;
        }
        set(state => ({
          reviewTargetId: null,
          items: state.items.map(x => x.id === id ? ({
            ...x,
            flow: 'Selesai',
            closedAt: time,
            approvedBy: user.name,
            updAt: time,
            ...(x.kind === 'aset' ? { status: 'Normal', ins: false } : {}),
            log: [...x.log, [time, 'Foto perbaikan disetujui ' + user.name + ' (Command Center) · kendala ditutup' + (x.kind === 'inc' ? ', ruas dibuka kembali' : '')]],
          } as SIERItem) : x)
        }));
        get().notify('✔ ' + (it.wo || it.id) + ' disetujui Command Center. ' + (it.kind === 'inc' ? 'Ruas dibuka kembali.' : 'Status aset kembali Normal.'), 'success');
      },
      rejectItem: (id, reason) => {
        const { items, user, time } = get();
        const it = items.find(x => x.id === id);
        if (!it) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Command Center yang dapat menolak perbaikan.', 'error');
          return;
        }
        set(state => ({
          reviewTargetId: null,
          items: state.items.map(x => x.id === id ? ({
            ...x,
            flow: 'Dalam penanganan',
            rejects: (x.rejects || 0) + 1,
            rejectReason: reason,
            ...(x.kind === 'inc' ? { doneAt: undefined } : {}),
            log: [...x.log, [time, 'Foto perbaikan DITOLAK ' + user.name + ': ' + reason + ' · tugas dikembalikan ke PIC ' + x.pic]],
          } as SIERItem) : x)
        }));
        get().notify('✖ ' + (it.wo || it.id) + ' ditolak Command Center: ' + reason, 'error');
      },

      // Modal alur kerja
      fixTargetId: null,
      reviewTargetId: null,
      openFix: (id) => set({ fixTargetId: id }),
      closeFix: () => set({ fixTargetId: null }),
      openReview: (id) => set({ reviewTargetId: id }),
      closeReview: () => set({ reviewTargetId: null }),

      // Auto sensor
      autoSensor: false,
      autoFrom: 0,
      toggleAutoSensor: (enabled) => {
        set({
          autoSensor: enabled,
          autoFrom: enabled ? get().time : 0,
          items: enabled ? get().items.map(it => it.kind === 'aset' && it.off === 0 ? { ...it, updAt: get().time } : it) : get().items
        });
        if (enabled) get().pushToast('Pembaruan otomatis sensor aktif (interval 5 menit).', 'info');
      },

      // Selection — memilih kejadian juga mengarahkan tujuan rute ke lokasi kejadian (seperti prototipe).
      selectedId: null,
      selectItem: (id) => {
        const it = id ? get().items.find(x => x.id === id) : undefined;
        if (it && it.kind === 'inc') {
          set({ selectedId: id, routeTo: SCENARIOS[it.type].dest });
        } else {
          set({ selectedId: id });
        }
      },

      // Routing
      routeFrom: 'G',
      routeTo: 'T01',
      setRouteFrom: (from) => set({ routeFrom: from }),
      setRouteTo: (to) => set({ routeTo: to }),
      getRoute: (useCurrentState) => {
        const { items, time, routeFrom, routeTo } = get();
        const edgeStates = useCurrentState ? getEdgeStates(items, time) : undefined;
        return dijkstra(routeFrom, routeTo, edgeStates);
      },

      // Notifications & toast
      unreadCount: 0,
      notifications: [],
      // Semua notifikasi juga tampil sebagai toast dan masuk ke pusat notifikasi (lonceng).
      notify: (message, type = 'info') => set(state => {
        const entry: NotificationEntry = { id: `n-${toastSeq++}`, message, type, t: state.time, read: false };
        return {
          notifications: [entry, ...state.notifications].slice(0, 30),
          unreadCount: state.unreadCount + 1,
          toasts: [...state.toasts, { id: `t-${toastSeq++}`, message, type }].slice(-3),
        };
      }),
      markAllNotificationsRead: () => set(state => ({
        unreadCount: 0,
        notifications: state.notifications.map(n => ({ ...n, read: true })),
      })),
      clearNotifications: () => set({ unreadCount: 0, notifications: [] }),
      toasts: [],
      // Maksimal 3 toast tampil bersamaan (yang terlama dibuang).
      pushToast: (message, type = 'info') => set(state => ({
        toasts: [...state.toasts, { id: `t-${toastSeq++}`, message, type }].slice(-3)
      })),
      removeToast: (id) => set(state => ({ toasts: state.toasts.filter(t => t.id !== id) })),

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

      // Industri — CRUD. Default dari seed; tambahan operator disimpan di browser.
      tenants: TENANT_SEED.map(t => ({ ...t })),
      addTenant: (t) => {
        const existing = get().tenants;
        const num = existing.reduce((max, x) => {
          const n = parseInt(x.id.replace(/\D/g, ''), 10);
          return Number.isFinite(n) && n > max ? n : max;
        }, 0) + 1;
        const id = `T-${String(num).padStart(2, '0')}`;
        set({ tenants: [...existing, { ...t, id }] });
        get().notify('Industri baru ditambahkan: ' + t.nama, 'success');
      },
      updateTenant: (id, updates) => set(state => ({
        tenants: state.tenants.map(t => t.id === id ? { ...t, ...updates } : t),
      })),
      deleteTenant: (id) => {
        const target = get().tenants.find(t => t.id === id);
        set(state => ({ tenants: state.tenants.filter(t => t.id !== id) }));
        if (target) get().notify('Industri dihapus: ' + target.nama, 'info');
      },
      resetTenants: () => {
        set({ tenants: TENANT_SEED.map(t => ({ ...t })) });
        get().notify('Daftar industri dikembalikan ke data awal.', 'info');
      },

      // Tugas utilitas — alur yang SAMA dengan kejadian lama (verifyItem dkk):
      // operator verifikasi & setujui/tolak; PIC unit sendiri mulai & kirim foto.
      // Selesai hanya lewat approve operator -> aset pulih di semua tampilan.
      utilityTasks: deriveUtilityTasks(),
      verifyUtilityTask: (id) => {
        const { utilityTasks, user, time } = get();
        const t = utilityTasks.find(x => x.id === id);
        if (!t) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Ruang Kontrol yang dapat memverifikasi. Keluar lalu masuk sebagai "operator".', 'error');
          return;
        }
        if (t.status !== 'Baru') return;
        set(state => ({
          utilityTasks: state.utilityTasks.map(x => x.id === id ? { ...x, status: 'Ditugaskan', assignedAt: time } : x),
        }));
        get().notify(`✔ Terverifikasi. Tugas ${id} dikirim ke PIC ${t.pic}.`, 'success');
      },
      startUtilityTask: (id) => {
        const { utilityTasks, user, time } = get();
        const t = utilityTasks.find(x => x.id === id);
        if (!t) return;
        if (!user || user.role !== t.pic) {
          get().pushToast(`Hanya PIC ${t.pic} yang dapat menangani tugas ini. Keluar lalu masuk sebagai "pic.${t.pic.toLowerCase()}".`, 'error');
          return;
        }
        if (t.status !== 'Ditugaskan') return;
        set(state => ({
          utilityTasks: state.utilityTasks.map(x => x.id === id ? { ...x, status: 'Dalam penanganan', startedAt: time } : x),
        }));
      },
      finishUtilityTask: (id, photo, note, safe) => {
        const { utilityTasks, user, time } = get();
        const t = utilityTasks.find(x => x.id === id);
        if (!t) return;
        if (!user || user.role !== t.pic) {
          get().pushToast(`Hanya PIC ${t.pic} yang dapat mengirim foto perbaikan.`, 'error');
          return;
        }
        if (t.status !== 'Dalam penanganan') return;
        try {
          set(state => ({
            fixTargetId: null,
            utilityTasks: state.utilityTasks.map(x => x.id === id ? {
              ...x, status: 'Menunggu verifikasi', photo, note, safe, by: user.name, submitAt: time,
            } : x),
          }));
        } catch {
          // Penyimpanan browser penuh: foto tetap dipakai di sesi ini, hanya gagal disimpan persisten.
          get().pushToast('Penyimpanan browser penuh — foto hanya tersimpan di sesi ini, tidak bisa di-refresh.', 'warning');
          return;
        }
        get().notify(`📷 ${user.name} mengirim foto perbaikan ${id}. Menunggu verifikasi Command Center.`, 'info');
      },
      approveUtilityTask: (id) => {
        const { utilityTasks, user, time } = get();
        const t = utilityTasks.find(x => x.id === id);
        if (!t) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Command Center yang dapat menyetujui perbaikan.', 'error');
          return;
        }
        if (t.status !== 'Menunggu verifikasi') return;
        set(state => ({
          reviewTargetId: null,
          utilityTasks: state.utilityTasks.map(x => x.id === id ? {
            ...x, status: 'Selesai', doneAt: time, closedAt: time, approvedBy: user.name,
          } : x),
        }));
        get().notify(`✔ ${id} disetujui Command Center. Status ${t.sourceLabel} kembali Normal.`, 'success');
      },
      rejectUtilityTask: (id, reason) => {
        const { utilityTasks, user } = get();
        const t = utilityTasks.find(x => x.id === id);
        if (!t) return;
        if (!user || user.role !== 'op') {
          get().pushToast('Hanya Operator Command Center yang dapat menolak perbaikan.', 'error');
          return;
        }
        const r = reason.trim();
        if (!r) {
          get().pushToast('Tulis alasan penolakan agar PIC tahu apa yang harus diperbaiki.', 'error');
          return;
        }
        if (t.status !== 'Menunggu verifikasi') return;
        set(state => ({
          reviewTargetId: null,
          utilityTasks: state.utilityTasks.map(x => x.id === id ? {
            ...x, status: 'Dalam penanganan', rejects: (x.rejects || 0) + 1, rejectReason: r,
          } : x),
        }));
        get().notify(`✖ ${id} ditolak Command Center: ${r} · tugas dikembalikan ke PIC ${t.pic}`, 'error');
      },
      resetUtilityTasks: () => {
        // Reset demo penuh: task utilitas + item kejadian lama ke seed SIER09
        // (woSeq=1, jadi TG-001 lama hilang; K-02/K-03/K-05/K-07/K-09/K-12 kembali).
        set({
          utilityTasks: deriveUtilityTasks(),
          focusedTaskId: null,
          fixTargetId: null,
          reviewTargetId: null,
          woSeq: 1,
          time: INITIAL_TIME,
          speed: 1,
          items: SIER09_INITIAL.map(x => ({ ...x, log: [...x.log] })) as SIERItem[],
        });
        get().notify('Demo dikembalikan ke kondisi awal (semua tugas Baru, TG-001 hilang).', 'warning');
      },
      utilityFocus: null,
      setUtilityFocus: (f) => set({ utilityFocus: f }),
      focusedTaskId: null,
      showUtilityTask: (id) => set({ focusedTaskId: id, activeTab: 't-tugas' }),
    }),
    {
      name: 'dashcam-sier-store',
      // v1: status task lama 'Dikerjakan' -> 'Dalam penanganan' (alur disamakan).
      // v2: rename label AIR-02 (berbasis kavling lama -> 'utama') di teks task tersimpan.
      //     di teks task tersimpan agar nama lama tidak tampil lagi.
      version: 2,
      migrate: (persistedState: unknown) => {
        const state = persistedState as { utilityTasks?: UtilityTask[] };
        if (Array.isArray(state?.utilityTasks)) {
          state.utilityTasks = state.utilityTasks.map(t => ({
            ...t,
            status: (t.status as string) === 'Dikerjakan' ? 'Dalam penanganan' as TaskStatus : t.status,
            description: t.description?.replaceAll('Pompa distribusi K-10', 'Pompa distribusi utama'),
            sourceLabel: t.sourceLabel?.replaceAll('Pompa distribusi K-10', 'Pompa distribusi utama'),
          }));
        }
        return state;
      },
      partialize: (state) => ({
        user: state.user,
        isLoggedIn: state.isLoggedIn,
        // speed sengaja TIDAK dipersist: muat ulang selalu mulai 1× (demo tenang).
        autoSensor: state.autoSensor,
        routeFrom: state.routeFrom,
        routeTo: state.routeTo,
        cameraIRMode: state.cameraIRMode,
        globalIRMode: state.globalIRMode,
        tenants: state.tenants,
        utilityTasks: state.utilityTasks,
      }),
    }
  )
);
