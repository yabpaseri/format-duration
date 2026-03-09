const FIELD_CHARS = new Set(['y', 'M', 'd', 'H', 'm', 's', 'S']);

export type Field = 'y' | 'M' | 'd' | 'H' | 'm' | 's' | 'S';

export type Token =
  | { type: 'field'; field: Field; length: number }
  | { type: 'literal'; value: string }
  | { type: 'optional'; tokens: Token[] };

/**
 * Parse a duration format pattern string into tokens.
 *
 * - Field characters (y, M, d, H, m, s, S) are grouped by consecutive runs.
 *   The run length determines the minimum output width (zero-padded).
 * - Text enclosed in single quotes is treated as a literal.
 * - Two consecutive single quotes ('') produce a literal single-quote character.
 * - Text enclosed in brackets [ ] is an optional block (omitted when all fields are zero).
 *   Nested optional blocks are not allowed.
 * - Any other character is treated as a literal.
 *
 * @throws {SyntaxError} Unterminated quoted literal (missing closing `'`)
 * @throws {SyntaxError} Unterminated optional block (missing closing `]`)
 * @throws {SyntaxError} Unexpected `]` without matching `[`
 * @throws {SyntaxError} Nested optional blocks
 */
export function parsePattern(pattern: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  let optionalTokens: Token[] | null = null;

  while (i < pattern.length) {
    const ch = pattern[i];
    const target = optionalTokens ?? tokens;

    if (ch === '[') {
      if (optionalTokens !== null) {
        throw new SyntaxError('Nested optional blocks are not allowed');
      }
      optionalTokens = [];
      i++;
    } else if (ch === ']') {
      if (optionalTokens === null) {
        throw new SyntaxError(`Unexpected ']' at index ${i} (no matching '[')`);
      } else {
        if (optionalTokens.length > 0) {
          tokens.push({ type: 'optional', tokens: optionalTokens });
        }
        optionalTokens = null;
        i++;
      }
    } else if (ch === "'") {
      // Quoted literal or escaped single quote
      i++; // skip opening quote
      if (i < pattern.length && pattern[i] === "'") {
        // '' → literal single quote
        pushLiteral(target, "'");
        i++;
      } else {
        // Collect until closing quote
        let literal = '';
        while (i < pattern.length && pattern[i] !== "'") {
          literal += pattern[i];
          i++;
        }
        if (i >= pattern.length) {
          throw new SyntaxError(
            `Unterminated quoted literal in pattern: ${pattern}`,
          );
        }
        i++; // skip closing quote
        if (literal.length > 0) {
          pushLiteral(target, literal);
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
      target.push({ type: 'field', field, length });
    } else {
      // Plain literal character
      pushLiteral(target, ch);
      i++;
    }
  }

  if (optionalTokens !== null) {
    throw new SyntaxError(`Unterminated optional block in pattern: ${pattern}`);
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
