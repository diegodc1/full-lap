import { TestBed } from '@angular/core/testing';
import { SectionHeaderComponent } from './section-header.component';

describe('SectionHeaderComponent', () => {
  const render = (level: 1 | 2) => {
    const fixture = TestBed.createComponent(SectionHeaderComponent);
    fixture.componentRef.setInput('heading', 'Categorias');
    fixture.componentRef.setInput('subtitle', 'Acompanhe as principais categorias do mundo');
    fixture.componentRef.setInput('level', level);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  };

  it('keeps the page heading level asked for', () => {
    expect(render(1).querySelector('h1')?.textContent).toBe('Categorias');
    expect(render(2).querySelector('h2')?.textContent).toBe('Categorias');
  });

  it('shows the subtitle and no tooltip on the header', () => {
    const header = render(2);
    expect(header.querySelector('.sub')?.textContent).toContain('principais categorias');
    expect(header.hasAttribute('title')).toBeFalse();
  });
});
