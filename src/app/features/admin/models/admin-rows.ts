import { RecordRow } from '../components/record-list/record-list.component';
import {
  AdminCategory, AdminCircuit, AdminEvent, AdminSeason, AdminSession, AdminTransmission,
} from './admin.model';
import { CATEGORY_KEYS, CATEGORY_TYPES, labelOf, PLATFORM_TYPES, SESSION_TYPES } from './admin-options';
import { imageSrc } from './admin-format';
import { layoutImageSources } from '../../../utils/circuit-image.utils';

const joined = (...parts: (string | number | null | undefined)[]) => parts.filter(p => p != null && p !== '').join(' · ');

const brDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '');

const brDateTime = (iso: string) => `${brDate(iso)} ${iso.slice(11, 16)}`;

export const byOrder = (a: AdminCategory, b: AdminCategory) =>
  a.displayOrder - b.displayOrder || a.name.localeCompare(b.name, 'pt-BR');

export function categoryRow(c: AdminCategory): RecordRow {
  return {
    id: c.id,
    title: c.name,
    subtitle: joined(labelOf(CATEGORY_KEYS, c.categoryShort), labelOf(CATEGORY_TYPES, c.type), c.country),
    image: imageSrc(c.imageUrl),
    color: c.color,
    deleted: c.deleted,
    tags: [
      { label: `Ordem ${c.displayOrder}`, tone: 'muted' },
      c.visible ? { label: 'Visível', tone: 'ok' } : { label: 'Oculta', tone: 'warn' },
      c.aiEnabled ? { label: 'IA ligada' } : { label: 'IA desligada', tone: 'muted' },
    ],
    buttons: [
      c.visible
        ? { action: 'visibility', icon: 'pi pi-eye-slash', label: 'Ocultar' }
        : { action: 'visibility', icon: 'pi pi-eye', label: 'Mostrar' },
    ],
  };
}

export function circuitRow(c: AdminCircuit): RecordRow {
  return {
    id: c.id,
    title: c.name,
    subtitle: joined(c.city, c.country, c.length ? `${c.length} km` : null, c.qtdCurves ? `${c.qtdCurves} curvas` : null, c.yearInauguration),
    image: layoutImageSources(c)[0] ?? null,
    deleted: c.deleted,
  };
}

export function transmissionRow(t: AdminTransmission): RecordRow {
  return {
    id: t.id,
    title: t.name,
    subtitle: t.url ?? '',
    color: t.color,
    deleted: t.deleted,
    tags: [{ label: labelOf(PLATFORM_TYPES, t.platformType) }],
  };
}

export function seasonRow(s: AdminSeason): RecordRow {
  return {
    id: s.id,
    title: s.name,
    subtitle: joined(s.category?.name, s.year),
    deleted: s.deleted,
  };
}

export function eventRow(e: AdminEvent): RecordRow {
  return {
    id: e.id,
    title: e.name,
    subtitle: joined(`${brDate(e.dateInitial)} a ${brDate(e.dateFinal)}`, e.circuit?.name, joined(e.city, e.country)),
    deleted: e.deleted,
    tags: [e.category?.name, e.season?.name].filter(Boolean).map(label => ({ label: label as string, tone: 'muted' as const })),
    buttons: [{ action: 'sessions', icon: 'pi pi-clock', label: 'Sessões' }],
  };
}

export function sessionRow(s: AdminSession): RecordRow {
  return {
    id: s.id,
    title: s.name,
    subtitle: `${brDateTime(s.datetime)} (Brasília)`,
    deleted: s.deleted,
    tags: [
      { label: labelOf(SESSION_TYPES, s.sessionType) },
      ...(s.transmissions ?? []).map(t => ({ label: t.name, tone: 'muted' as const })),
    ],
  };
}
