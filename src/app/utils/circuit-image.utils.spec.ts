import { environment } from '../../environments/environment';
import { circuitImageUrl } from './circuit-image.utils';

describe('circuitImageUrl', () => {
  it('uses a web address as it is', () => {
    expect(circuitImageUrl('https://cdn.example.com/a.png')).toBe('https://cdn.example.com/a.png');
    expect(circuitImageUrl('http://cdn.example.com/a.png')).toBe('http://cdn.example.com/a.png');
  });

  it('serves uploads from the API host', () => {
    const origin = new URL(environment.apiUrl).origin;
    expect(circuitImageUrl('/api/uploads/a.png')).toBe(`${origin}/api/uploads/a.png`);
  });

  it('keeps older paths under the site assets', () => {
    expect(circuitImageUrl('/circuits/interlagos.png')).toBe('assets/circuits/interlagos.png');
    expect(circuitImageUrl('circuits/interlagos.png')).toBe('assets/circuits/interlagos.png');
  });

  it('returns nothing for an empty or unsafe value', () => {
    expect(circuitImageUrl(null)).toBeNull();
    expect(circuitImageUrl('  ')).toBeNull();
    expect(circuitImageUrl('https://')).toBeNull();
    expect(circuitImageUrl('javascript:alert(1)')).toMatch(/^assets\//);
  });
});
