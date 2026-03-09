const FIELD_CHARS = new Set(['y', 'M', 'd', 'H', 'm', 's', 'S']);

export type Field = 'y' | 'M' | 'd' | 'H' | 'm' | 's' | 'S';

export type Token =
  | { type: 'field'; field: Field; length: number }
  | { type: 'literal'; value: string };

/**
 * Parse a duration format pattern string into tokens.
 *
 * - Field characters (y, M, d, H, m, s, S) are grouped by consecutive runs.
 *   The run length determines the minimum output width (zero-padded).
 * - Text enclosed in single quotes is treated as a literal.
 * - Two consecutive single quotes ('') produce a literal single-quote character.
 * - Any other character is treated as a literal.
 */
export function parsePattern(pattern: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < pattern.length) {
    const ch = pattern[i];

    if (ch === "'") {
      // Quoted literal or escaped single quote
      i++; // skip opening quote
      if (i < pattern.length && pattern[i] === "'") {
        // '' → literal single quote
        pushLiteral(tokens, "'");
        i++;
      } else {
        // Collect until closing quote
        let literal = '';
        while (i < pattern.length && pattern[i] !== "'") {
          literal += pattern[i];
          i++;
        }
        if (i < pattern.length) {
          i++; // skip closing quote
        }
        if (literal.length > 0) {
          pushLiteral(tokens, literal);
        }
      }
    } else if (FIELD_CHARS.has(ch)) {
      // Field token: count consecutive same characters
      const field = ch as Field;
      let length = 0;
      while (i < pattern.length && pattern[i] === ch) {
        length++;
        i++;
      }
      tokens.push({ type: 'field', field, length });
    } else {
      // Plain literal character
      pushLiteral(tokens, ch);
      i++;
    }
  }

  return tokens;
}

/** Merge consecutive literal tokens for efficiency. */
function pushLiteral(tokens: Token[], value: string): void {
  const last = tokens[tokens.length - 1];
  if (last && last.type === 'literal') {
    last.value += value;
  } else {
    tokens.push({ type: 'literal', value });
  }
}
