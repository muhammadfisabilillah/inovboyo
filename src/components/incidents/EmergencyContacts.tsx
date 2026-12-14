import { Phone } from 'lucide-react';
import { EMERGENCY_CONTACTS } from '../../constants';
import type { IncidentType } from '../../types';

// Chip kontak darurat per jenis insiden (tel: — klik untuk menelepon dari HP).
export function EmergencyContacts({ type }: { type: IncidentType }) {
  const contacts = EMERGENCY_CONTACTS[type];
  if (!contacts?.length) return null;
  return (
    <span className="mt-1 flex flex-wrap gap-1">
      {contacts.map(c => (
        <a
          key={c.phone}
          href={`tel:${c.phone}`}
          title={`Hubungi ${c.label} ${c.phone}`}
          className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold tabular-nums text-red-700 transition hover:bg-red-100"
        >
          <Phone className="h-3 w-3" aria-hidden="true" />
          {c.label} {c.phone}
        </a>
      ))}
    </span>
  );
}
