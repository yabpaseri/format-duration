import { describe, expect, it } from 'vitest';

import { type Token, parsePattern } from './parser';

describe('parsePattern', () => {
  it('parses a single field token', () => {
    expect(parsePattern('d')).toEqual<Token[]>([
      { type: 'field', field: 'd', length: 1 },
    ]);
  });

  it('parses repeated field tokens as padding', () => {
    expect(parsePattern('HH')).toEqual<Token[]>([
      { type: 'field', field: 'H', length: 2 },
    ]);
    expect(parsePattern('SSS')).toEqual<Token[]>([
      { type: 'field', field: 'S', length: 3 },
    ]);
  });

  it('parses all field characters', () => {
    const result = parsePattern('yMdHmsS');
    expect(result).toEqual<Token[]>([
      { type: 'field', field: 'y', length: 1 },
      { type: 'field', field: 'M', length: 1 },
      { type: 'field', field: 'd', length: 1 },
      { type: 'field', field: 'H', length: 1 },
      { type: 'field', field: 'm', length: 1 },
      { type: 'field', field: 's', length: 1 },
      { type: 'field', field: 'S', length: 1 },
    ]);
  });

  it('parses quoted literal text', () => {
    expect(parsePattern("'hello'")).toEqual<Token[]>([
      { type: 'literal', value: 'hello' },
    ]);
  });

  it('parses escaped single quote (two consecutive quotes)', () => {
    expect(parsePattern("''")).toEqual<Token[]>([
      { type: 'literal', value: "'" },
    ]);
  });

  it('parses plain literal characters', () => {
    expect(parsePattern(':')).toEqual<Token[]>([
      { type: 'literal', value: ':' },
    ]);
    expect(parsePattern(' ')).toEqual<Token[]>([
      { type: 'literal', value: ' ' },
    ]);
  });

  it('merges consecutive plain literals', () => {
    expect(parsePattern(':.-')).toEqual<Token[]>([
      { type: 'literal', value: ':.-' },
    ]);
  });

  it('parses a mixed pattern: HH:mm:ss.SSS', () => {
    expect(parsePattern('HH:mm:ss.SSS')).toEqual<Token[]>([
      { type: 'field', field: 'H', length: 2 },
      { type: 'literal', value: ':' },
      { type: 'field', field: 'm', length: 2 },
      { type: 'literal', value: ':' },
      { type: 'field', field: 's', length: 2 },
      { type: 'literal', value: '.' },
      { type: 'field', field: 'S', length: 3 },
    ]);
  });

  it("parses pattern with quoted text: d'd' HH'h' mm'm'", () => {
    expect(parsePattern("d'd' HH'h' mm'm'")).toEqual<Token[]>([
      { type: 'field', field: 'd', length: 1 },
      { type: 'literal', value: 'd ' },
      { type: 'field', field: 'H', length: 2 },
      { type: 'literal', value: 'h ' },
      { type: 'field', field: 'm', length: 2 },
      { type: 'literal', value: 'm' },
    ]);
  });

  it('parses pattern with escaped quote inside text', () => {
    // 'It' → literal "It", '' → literal "'", 's' → literal "s"
    expect(parsePattern("'It''''s'")).toEqual<Token[]>([
      { type: 'literal', value: "It's" },
    ]);
  });

  it('handles empty pattern', () => {
    expect(parsePattern('')).toEqual<Token[]>([]);
  });

  it('throws on unclosed quote', () => {
    expect(() => parsePattern("'unclosed")).toThrow(SyntaxError);
  });

  it('handles empty quoted text', () => {
    // '' is an escaped quote, not empty quotes
    // To have truly empty quotes, you'd need '''' which is two escaped quotes
    expect(parsePattern("''")).toEqual<Token[]>([
      { type: 'literal', value: "'" },
    ]);
  });

  it('parses Japanese text in quotes', () => {
    expect(parsePattern("d'日'HH'時間'mm'分'")).toEqual<Token[]>([
      { type: 'field', field: 'd', length: 1 },
      { type: 'literal', value: '日' },
      { type: 'field', field: 'H', length: 2 },
      { type: 'literal', value: '時間' },
      { type: 'field', field: 'm', length: 2 },
      { type: 'literal', value: '分' },
    ]);
  });

  // --- Optional blocks ---

  it('parses a basic optional block', () => {
    expect(parsePattern('[d]HH:mm')).toEqual<Token[]>([
      {
        type: 'optional',
        tokens: [{ type: 'field', field: 'd', length: 1 }],
      },
      { type: 'field', field: 'H', length: 2 },
      { type: 'literal', value: ':' },
      { type: 'field', field: 'm', length: 2 },
    ]);
  });

  it('parses optional block with fields and literals', () => {
    expect(parsePattern("[d'd ']HH:mm")).toEqual<Token[]>([
      {
        type: 'optional',
        tokens: [
          { type: 'field', field: 'd', length: 1 },
          { type: 'literal', value: 'd ' },
        ],
      },
      { type: 'field', field: 'H', length: 2 },
      { type: 'literal', value: ':' },
      { type: 'field', field: 'm', length: 2 },
    ]);
  });

  it('parses multiple optional blocks', () => {
    expect(parsePattern("[d'd '][H'h ']mm'm'")).toEqual<Token[]>([
      {
        type: 'optional',
        tokens: [
          { type: 'field', field: 'd', length: 1 },
          { type: 'literal', value: 'd ' },
        ],
      },
      {
        type: 'optional',
        tokens: [
          { type: 'field', field: 'H', length: 1 },
          { type: 'literal', value: 'h ' },
        ],
      },
      { type: 'field', field: 'm', length: 2 },
      { type: 'literal', value: 'm' },
    ]);
  });

  it('throws on nested optional blocks', () => {
    expect(() => parsePattern('[d[H]]')).toThrow(SyntaxError);
  });

  it('throws on ] without matching [', () => {
    expect(() => parsePattern('d]')).toThrow(SyntaxError);
  });

  it('throws on unclosed [', () => {
    expect(() => parsePattern('[d')).toThrow(SyntaxError);
  });

  it('parses empty optional block (ignored)', () => {
    expect(parsePattern('[]HH')).toEqual<Token[]>([
      { type: 'field', field: 'H', length: 2 },
    ]);
  });
});
