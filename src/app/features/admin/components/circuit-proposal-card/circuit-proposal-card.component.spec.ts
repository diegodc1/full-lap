import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CircuitDecision } from '../../models/circuit-info.model';
import { CIRCUIT_PROPOSAL } from '../../testing/circuit-proposal';
import { CircuitProposalCardComponent } from './circuit-proposal-card.component';

describe('CircuitProposalCardComponent', () => {
  let fixture: ComponentFixture<CircuitProposalCardComponent>;
  let picked: (CircuitDecision | null)[];
  const el = () => fixture.nativeElement as HTMLElement;
  const button = (cls: string) => el().querySelector<HTMLButtonElement>(`.${cls}`)!;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [CircuitProposalCardComponent] });
    fixture = TestBed.createComponent(CircuitProposalCardComponent);
    fixture.componentRef.setInput('proposal', CIRCUIT_PROPOSAL);
    picked = [];
    fixture.componentInstance.decide.subscribe(d => picked.push(d));
    fixture.detectChanges();
  });

  it('shows before and after with the source, and the image preview with its credit', () => {
    const text = el().textContent!.replace(/\s+/g, ' ');
    expect(text).toContain('Cidade Dutra');
    expect(text).toContain('São Paulo');
    expect(el().querySelector<HTMLAnchorElement>('.from')?.href).toBe('https://www.wikidata.org/wiki/Q171387');
    expect(el().querySelector('figure img')?.getAttribute('src')).toBe('https://upload.wikimedia.org/l.png');
    expect(text).toContain('Will · CC BY-SA 3.0');
  });

  it('shows the circuit image as current, linking its Commons page', () => {
    const page = 'https://commons.wikimedia.org/wiki/File:Old.svg';
    const layout = { ...CIRCUIT_PROPOSAL.changes[1], before: page };
    fixture.componentRef.setInput('proposal', { ...CIRCUIT_PROPOSAL, changes: [layout] });
    fixture.componentRef.setInput('circuit', { layoutImageUrl: 'https://cdn.example.com/old.png' });
    fixture.detectChanges();
    expect(el().querySelector('figure img')?.getAttribute('src')).toBe('https://cdn.example.com/old.png');
    expect(el().querySelector<HTMLAnchorElement>('figure .page')?.href).toBe(page);
  });

  it('approves everything by default', () => {
    button('approve-btn').click();
    expect(picked).toEqual([{ decision: 'APPROVE', fields: null }]);
  });

  it('approves only the fields kept', () => {
    el().querySelector<HTMLInputElement>('.keep input')!.click();
    fixture.detectChanges();
    expect(button('approve-btn').textContent).toContain('Aprovar 1 de 2');
    button('approve-btn').click();
    expect(picked).toEqual([{ decision: 'APPROVE', fields: ['LAYOUT'] }]);
  });

  it('cannot approve with no field kept', () => {
    el().querySelectorAll<HTMLInputElement>('.keep input').forEach(i => i.click());
    fixture.detectChanges();
    expect(button('approve-btn').disabled).toBeTrue();
  });

  it('rejects, shows the pick and undoes it', () => {
    button('reject-btn').click();
    fixture.componentRef.setInput('decision', { decision: 'REJECT', fields: null });
    fixture.detectChanges();
    expect(el().querySelector('.stamp')?.textContent).toContain('Vai rejeitar');
    expect(el().querySelector('.changes')).toBeNull();
    button('undo').click();
    expect(picked).toEqual([{ decision: 'REJECT', fields: null }, null]);
  });

  it('says how many fields a partial approval keeps', () => {
    fixture.componentRef.setInput('decision', { decision: 'APPROVE', fields: ['CITY'] });
    fixture.detectChanges();
    expect(el().querySelector('.stamp')?.textContent).toContain('Vai aprovar 1 de 2 campos');
  });
});
