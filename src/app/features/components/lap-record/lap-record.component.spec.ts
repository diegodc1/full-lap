import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LapRecordComponent } from './lap-record.component';

describe('LapRecordComponent', () => {
  let fixture: ComponentFixture<LapRecordComponent>;
  const text = (sel: string) => fixture.nativeElement.querySelector(sel)?.textContent.trim();

  beforeEach(() => {
    fixture = TestBed.createComponent(LapRecordComponent);
    fixture.componentRef.setInput('record', { category: 'Fórmula 1', time: '1:10.540', driver: 'Valtteri Bottas', year: 2018, sourceUrl: 'https://f1.com/x' });
    fixture.detectChanges();
  });

  it('shows the time with driver, year and category', () => {
    expect(text('.time')).toBe('1:10.540');
    expect(text('.detail')).toBe('Valtteri Bottas · 2018 · Fórmula 1');
  });

  it('leaves the category out when the tabs already show it', () => {
    fixture.componentRef.setInput('showCategory', false);
    fixture.detectChanges();
    expect(text('.detail')).toBe('Valtteri Bottas · 2018');
  });

  it('marks the host to drop the box when shown inline', () => {
    expect(fixture.nativeElement.classList).not.toContain('inline');
    fixture.componentRef.setInput('inline', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.classList).toContain('inline');
  });

  it('links the https source in a new tab without opener', () => {
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('.source');
    expect(link.href).toBe('https://f1.com/x');
    expect(link.rel).toContain('noopener');
    expect(link.target).toBe('_blank');
  });

  it('hides the detail and source when there are none', () => {
    fixture.componentRef.setInput('record', { category: '', time: '1:00.000' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.detail')).toBeNull();
    expect(fixture.nativeElement.querySelector('.source')).toBeNull();
  });
});
