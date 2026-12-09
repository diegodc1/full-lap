import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoryTabsComponent } from './category-tabs.component';

@Component({
  standalone: true,
  imports: [CategoryTabsComponent],
  template: `<app-category-tabs [tabs]="tabs" [(selected)]="selected" label="Categoria" panelId="p" />`,
})
class HostComponent {
  tabs = [{ key: 'f1', label: 'Fórmula 1' }, { key: 'motogp', label: 'MotoGP' }, { key: 'stock', label: 'Stock Car' }];
  selected = signal('f1');
}

describe('CategoryTabsComponent', () => {
  let fixture: ComponentFixture<HostComponent>;
  const tabs = (): HTMLButtonElement[] => Array.from(fixture.nativeElement.querySelectorAll('[role="tab"]'));
  const press = (index: number, key: string) => {
    tabs()[index].dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    fixture.detectChanges();
  };

  beforeEach(() => {
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  it('marks only the selected tab and links it to the panel', () => {
    expect(fixture.nativeElement.querySelector('[role="tablist"]').getAttribute('aria-label')).toBe('Categoria');
    expect(tabs().map(t => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false']);
    expect(tabs().map(t => t.tabIndex)).toEqual([0, -1, -1]);
    expect(tabs()[0].getAttribute('aria-controls')).toBe('p');
    expect(tabs()[1].id).toBe('p-tab-1');
  });

  it('selects on click', () => {
    tabs()[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.selected()).toBe('stock');
  });

  it('moves with the arrow keys, wrapping at the ends, and focuses the new tab', () => {
    press(0, 'ArrowLeft');
    expect(fixture.componentInstance.selected()).toBe('stock');
    expect(document.activeElement).toBe(tabs()[2]);
    press(2, 'ArrowRight');
    expect(fixture.componentInstance.selected()).toBe('f1');
    press(0, 'End');
    expect(fixture.componentInstance.selected()).toBe('stock');
    press(2, 'Enter');
    expect(fixture.componentInstance.selected()).toBe('stock');
  });
});
