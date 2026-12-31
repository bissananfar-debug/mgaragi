import { describe, expect, it } from 'vitest';
import { generationFor, readGenerations } from './vehicle-generation';

const box = (name: string, image: string, production: string) => `{{Infobox automobile\n| name = ${name}\n| image = ${image}\n| production = ${production}\n| engine = {{ubl|[[Petrol engine|1.2]]|1.5}}\n}}\n`;
const article = [
  box('Dacia Logan', 'Latest.jpg', '2004–present'),
  '== First generation ==\n', box('Logan I', '[[File:One.jpg|250px]]', '{{ubl|2004–2012<ref>{{cite web|date=2024}}</ref>|2005–2015 (Colombia)}}'),
  '=== Logan MCV ===\n', box('Logan MCV', 'Wagon.jpg', '2006–2012'),
  '== Second generation ==\n', box('Logan II', 'Two.jpg <!-- 1999 -->', 'September 2012–2020'),
  '== Third generation ==\n', box('Logan III', 'Three.jpg', '2020–present'),
].join('');

describe('generation photo', () => {
  const list = readGenerations(article);
  it('keeps one everyday car per generation and drops the overview', () => {
    expect(list.map((g) => g.file)).toEqual(['One.jpg', 'Two.jpg', 'Three.jpg']);
  });
  it('picks the generation of the year, the newer one when two overlap', () => {
    expect(generationFor(list, 2009)?.file).toBe('One.jpg');
    expect(generationFor(list, 2014)?.file).toBe('Two.jpg');
    expect(generationFor(list, 2019)?.file).toBe('Two.jpg');
    expect(generationFor(list, 2024)?.file).toBe('Three.jpg');
    expect(generationFor(list, 1995)).toBeNull();
  });
  it('reads only the home market line and counts a late launch from the next year', () => {
    const real = readGenerations([
      box('Model', 'All.jpg', '2004–present'),
      '== First ==\n', box('I', 'A.jpg', '2004–2012 (Romania)<br />2011–present (Russia)'),
      '== Second ==\n', box('II', 'B.jpg', '{{ubl |2012–2020 (Dacia) |2021–present (Nigeria)}}'),
      '== Third ==\n', box('III', 'C.jpg', '12 December 2020 – present'),
    ].join(''));
    expect(real.map((g) => g.file)).toEqual(['A.jpg', 'B.jpg', 'C.jpg']);
    expect(generationFor(real, 2008)?.file).toBe('A.jpg');
    expect(generationFor(real, 2020)?.file).toBe('B.jpg');
    expect(generationFor(real, 2021)?.file).toBe('C.jpg');
  });
  it('answers nothing for an article without infoboxes', () => {
    expect(readGenerations('Just text.')).toEqual([]);
  });
});
