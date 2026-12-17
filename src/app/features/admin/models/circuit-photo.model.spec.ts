import { adminCircuit, PHOTO_PROPOSAL, photoOption } from '../testing/circuit-photos';
import { currentCredit, matchingCircuits, optionCredit } from './circuit-photo.model';

describe('circuit photo model', () => {
  const circuits = [
    adminCircuit('3', 'Circuito de Suzuka'),
    adminCircuit('1', 'Autódromo José Carlos Pace (Interlagos)'),
    adminCircuit('2', 'Circuito Internacional de Xangai'),
  ];

  it('lists every circuit by name when nothing is typed', () => {
    expect(matchingCircuits(circuits, '  ').map(c => c.id)).toEqual(['1', '3', '2']);
  });

  it('finds circuits by every typed word, ignoring accents and case', () => {
    expect(matchingCircuits(circuits, 'autodromo PACE').map(c => c.id)).toEqual(['1']);
    expect(matchingCircuits(circuits, 'circuito xangai').map(c => c.id)).toEqual(['2']);
    expect(matchingCircuits(circuits, 'monza')).toEqual([]);
  });

  it('credits an option with its author, licence and Commons page', () => {
    expect(optionCredit(photoOption('A.jpg'))).toEqual({
      author: 'Fulano', license: 'CC BY-SA 4.0', authorUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
    });
  });

  it('credits the current photo only when it has author and licence', () => {
    expect(currentCredit(PHOTO_PROPOSAL.currentPhoto!)?.author).toBe('Boaventuravinicius');
    expect(currentCredit({ url: 'https://x/a.jpg', credit: null, license: null, sourceUrl: null })).toBeNull();
  });
});
