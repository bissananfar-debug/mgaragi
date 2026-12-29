import { describe, expect, it } from 'vitest';
import { photoTitle, readPhoto } from './vehicle-photo';

const answer = (title: string, file: string, source = 'https://upload.wikimedia.org/a.jpg') => ({ query: { pages: { '1': { title, pageimage: file, thumbnail: { source } } } } });

describe('vehicle photo', () => {
  it('builds the article title', () => {
    expect(photoTitle('Dacia', 'Logan')).toBe('Dacia Logan');
    expect(photoTitle('Mercedes-Benz', 'Classe C')).toBe('Mercedes-Benz C-Class');
    expect(photoTitle('BMW', 'Série 3')).toBe('BMW 3 Series');
    expect(photoTitle('Yamaha', 'NMAX 155')).toBe('Yamaha NMAX');
    expect(photoTitle('Yamaha', 'T-Max 560')).toBe('Yamaha TMAX');
  });
  it('accepts a photo from the right article', () => {
    expect(readPhoto(answer('Citroën C4', 'C4 2012.jpg'), 'Citroën')?.page).toBe('https://commons.wikimedia.org/wiki/File:C4%202012.jpg');
  });
  it('accepts the thumbnail address Wikipedia really sends', () => {
    const src = 'https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d4/Dacia_Logan_2023_Front_2_%28cropped%29.jpg/500px-Dacia_Logan_2023_Front_2_%28cropped%29.jpg?utm_source=en.wikipedia.org';
    expect(readPhoto(answer('Dacia Logan', 'Dacia_Logan_2023_Front_2_(cropped).jpg', src), 'Dacia')?.src).toBe(src);
  });
  it('rejects logos, other hosts, unrelated articles and missing pages', () => {
    expect(readPhoto(answer('Dacia Logan', 'Dacia logo.png'), 'Dacia')).toBeNull();
    expect(readPhoto(answer('Dacia Logan', 'x.jpg', 'https://evil.example/x.jpg'), 'Dacia')).toBeNull();
    expect(readPhoto(answer('Logan, Utah', 'town.jpg'), 'Dacia')).toBeNull();
    expect(readPhoto({ query: { pages: { '-1': {} } } }, 'Dacia')).toBeNull();
  });
});
