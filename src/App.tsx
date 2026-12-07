import { Suspense, lazy } from 'react';
import { ToastContainer } from './components/ui';
import { Header } from './components/layout';
import { LoginPage } from './components/auth';
import { useAppStore } from './store';
import { cn } from './utils';

// Lazy load tab components
const MapTab = lazy(() => import('./components/map').then(m => ({ default: m.MapTab })));
const IncidentsTab = lazy(() => import('./components/incidents').then(m => ({ default: m.IncidentsTab })));
const TasksTab = lazy(() => import('./components/incidents').then(m => ({ default: m.TasksTab })));
const CCTVTab = lazy(() => import('./components/cctv').then(m => ({ default: m.CCTVTab })));
const ReportsTab = lazy(() => import('./components/reports').then(m => ({ default: m.ReportsTab })));
const GalleryTab = lazy(() => import('./components/reports').then(m => ({ default: m.GalleryTab })));
const ArchitectureTab = lazy(() => import('./components/reports').then(m => ({ default: m.ArchitectureTab })));

const TabComponents: Record<string, React.ComponentType> = {
  't-peta': MapTab,
  't-kendala': IncidentsTab,
  't-tugas': TasksTab,
  't-cctv': CCTVTab,
  't-lap': ReportsTab,
  't-gal': GalleryTab,
  't-arch': ArchitectureTab,
};

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-sier-teal" />
    </div>
  );
}

export default function App() {
  const { isLoggedIn, activeTab } = useAppStore();

  if (!isLoggedIn) {
    return <LoginPage />;
  }

  const ActiveTab = TabComponents[activeTab] || MapTab;

  return (
    <div className="min-h-screen bg-sier-gray/10 flex flex-col">
      <Header />
      
      {/* Dummy Data Banner */}
      <div className="bg-[#FFF3BF] border-b border-[#FFE8A3] px-5 py-1.5 text-center text-xs font-semibold text-[#5C3C00]">
        DATA DUMMY/ILUSTRASI · status awal aset dari data dummy Inovboyo (SIER09); banjir, kebakaran, kecelakaan dan kemacetan adalah kejadian simulasi, bukan kondisi sebenarnya.
      </div>

      <main className="flex-1 w-full max-w-[1560px] mx-auto px-5 py-4 overflow-x-hidden">
        <Suspense fallback={<LoadingFallback />}>
          <ActiveTab />
        </Suspense>
      </main>

      <ToastContainer 
        toasts={[]} 
        onRemove={() => {}} 
      />
    </div>
  );
}