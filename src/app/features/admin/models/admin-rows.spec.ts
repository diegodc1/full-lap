import { AdminCategory, AdminEvent, AdminSession } from './admin.model';
import { byOrder, categoryRow, eventRow, sessionRow } from './admin-rows';

const category = (over: Partial<AdminCategory> = {}): AdminCategory => ({
  id: 'c1', name: 'Fórmula 1', categoryShort: 'FORMULA1', country: 'Internacional', type: 'CAR', visible: true,
  imageUrl: null, imageUrls: [], color: '#E10600', secondaryColor: null, displayOrder: 1, aiEnabled: true, officialUrls: [], ...over,
});

describe('admin-rows', () => {
  it('a hidden category says so and offers to show it again', () => {
    const row = categoryRow(category({ visible: false }));
    expect(row.tags?.map(t => t.label)).toContain('Oculta');
    expect(row.buttons?.[0]).toEqual(jasmine.objectContaining({ action: 'visibility', label: 'Mostrar' }));
  });

  it('sorts categories by their order, then by name', () => {
    const list = [category({ id: 'b', name: 'B', displayOrder: 2 }), category({ id: 'z', name: 'Z', displayOrder: 1 }), category({ id: 'a', name: 'A', displayOrder: 1 })];
    expect(list.sort(byOrder).map(c => c.id)).toEqual(['a', 'z', 'b']);
  });

  it('an event row shows its dates and links to its sessions', () => {
    const event = {
      id: 'e1', name: 'GP de São Paulo', dateInitial: '2027-11-05', dateFinal: '2027-11-07', city: 'São Paulo', country: 'Brasil',
      circuit: { id: 'x', name: 'Interlagos' }, category: { id: 'c1', name: 'Fórmula 1' }, season: { id: 's', name: '2027' },
    } as AdminEvent;
    const row = eventRow(event);
    expect(row.subtitle).toContain('05/11/2027 a 07/11/2027');
    expect(row.buttons?.[0].action).toBe('sessions');
  });

  it('a session row shows the Brasília time and its channels', () => {
    const session = {
      id: 's1', name: 'Corrida', datetime: '2027-11-07T14:00:00', sessionType: 'RACE', transmissions: [{ id: 't', name: 'Band' }],
    } as AdminSession;
    const row = sessionRow(session);
    expect(row.subtitle).toBe('07/11/2027 14:00 (Brasília)');
    expect(row.tags?.map(t => t.label)).toEqual(['Corrida', 'Band']);
  });
});
