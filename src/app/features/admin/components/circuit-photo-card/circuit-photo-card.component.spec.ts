import { TestBed } from '@angular/core/testing';
import { NO_PHOTO_PROPOSAL, PHOTO_PROPOSAL } from '../../testing/circuit-photos';
import { CircuitPhotoProposal } from '../../models/circuit-photo.model';
import { CircuitPhotoCardComponent } from './circuit-photo-card.component';

describe('CircuitPhotoCardComponent', () => {
  const render = (proposal: CircuitPhotoProposal = PHOTO_PROPOSAL) => {
    TestBed.configureTestingModule({ imports: [CircuitPhotoCardComponent] });
    const fixture = TestBed.createComponent(CircuitPhotoCardComponent);
    fixture.componentRef.setInput('proposal', proposal);
    fixture.detectChanges();
    return fixture;
  };
  const buttonWithText = (el: HTMLElement, text: string) =>
    Array.from(el.querySelectorAll<HTMLButtonElement>('.actions button')).find(b => b.textContent!.includes(text))!;

  it('shows the current photo next to the three options, each with credit and licence', () => {
    const el: HTMLElement = render().nativeElement;
    expect(el.querySelector('.current img')).not.toBeNull();
    expect(el.querySelector('.current')!.textContent).toContain('Boaventuravinicius');
    const options = el.querySelectorAll('.option');
    expect(options.length).toBe(3);
    expect(options[0].textContent).toContain('Fulano');
    expect(options[0].textContent).toContain('CC BY-SA 4.0');
    expect(options[0].querySelector('a')!.getAttribute('href')).toBe('https://commons.wikimedia.org/wiki/File:A.jpg');
  });

  it('says when the circuit has no photo', () => {
    const el: HTMLElement = render(NO_PHOTO_PROPOSAL).nativeElement;
    expect(el.querySelector('.current img')).toBeNull();
    expect(el.querySelector('.no-photo')!.textContent).toContain('Sem foto');
  });

  it('saves only after an option is picked, sending its file', () => {
    const fixture = render();
    const el: HTMLElement = fixture.nativeElement;
    const approved: string[] = [];
    fixture.componentInstance.approve.subscribe(file => approved.push(file));
    const save = buttonWithText(el, 'Salvar');
    expect(save.disabled).toBeTrue();

    el.querySelectorAll<HTMLButtonElement>('.pick')[1].click();
    fixture.detectChanges();

    expect(el.querySelectorAll('.pick')[1].getAttribute('aria-checked')).toBe('true');
    expect(save.disabled).toBeFalse();
    save.click();
    expect(approved).toEqual(['B.jpg']);
  });

  it('asks for others and clears the pick, and discards', () => {
    const fixture = render();
    const el: HTMLElement = fixture.nativeElement;
    let others = 0;
    let discarded = 0;
    fixture.componentInstance.searchOthers.subscribe(() => others++);
    fixture.componentInstance.discard.subscribe(() => discarded++);
    el.querySelectorAll<HTMLButtonElement>('.pick')[0].click();

    buttonWithText(el, 'Buscar outras').click();
    buttonWithText(el, 'Descartar').click();

    expect(others).toBe(1);
    expect(discarded).toBe(1);
    expect(fixture.componentInstance.picked()).toBeNull();
  });

  it('tells when fewer than three photos were found', () => {
    const el: HTMLElement = render({ ...PHOTO_PROPOSAL, options: PHOTO_PROPOSAL.options.slice(0, 1) }).nativeElement;
    expect(el.querySelector('.few')!.textContent).toContain('Só 1 foto encontrada');
  });
});
