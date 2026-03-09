import type { Field, Token } from './parser';

export interface RenderOptions {
  padWithZeros: boolean;
  trimLeadingZeros?: boolean;
  trimTrailingZeros?: boolean;
}

/** Collect all field types present in a token tree (including inside optional blocks). */
export function collectFields(tokens: Token[]): Set<Field> {
  const fields = new Set<Field>();
  for (const token of tokens) {
    if (token.type === 'field') {
      fields.add(token.field);
    } else if (token.type === 'optional') {
      for (const inner of token.tokens) {
        if (inner.type === 'field') {
          fields.add(inner.field);
        }
      }
    }
  }
  return fields;
}

type FlatToken =
  | { type: 'field'; field: Field; length: number }
  | { type: 'literal'; value: string };

/** Render parsed tokens into a formatted string. */
export function renderTokens(
  tokens: Token[],
  values: Map<Field, number>,
  options: RenderOptions,
): string {
  // Step 1: trim leading/trailing zero elements (optional blocks act as barriers)
  const processed: Token[] = suppressTokens(
    tokens,
    values,
    options.trimLeadingZeros ?? false,
    options.trimTrailingZeros ?? false,
  );

  // Step 2: flatten optional blocks
  const flat = flattenTokens(processed, values, options.padWithZeros);

  // Step 3: render
  return renderFlatTokens(flat, values, options.padWithZeros);
}

/** Expand optional blocks; each block becomes a literal (or nothing) in the flat list. */
function flattenTokens(
  tokens: Token[],
  values: Map<Field, number>,
  padWithZeros: boolean,
): FlatToken[] {
  const result: FlatToken[] = [];
  for (const token of tokens) {
    if (token.type === 'optional') {
      const rendered = renderOptionalBlock(token.tokens, values, padWithZeros);
      if (rendered.length > 0) {
        result.push({ type: 'literal', value: rendered });
      }
    } else {
      result.push(token);
    }
  }
  return result;
}

/**
 * Render an optional block using Apache rules:
 * - If no field in the block has a non-zero value, return empty string.
 * - Field tokens: only emitted if their value is non-zero.
 * - Leading literals: only emitted if the following field is non-zero.
 * - Other literals: only emitted if the preceding field was non-zero.
 */
function renderOptionalBlock(
  tokens: Token[],
  values: Map<Field, number>,
  padWithZeros: boolean,
): string {
  const hasNonZeroField = tokens.some(
    (t) => t.type === 'field' && (values.get(t.field) ?? 0) !== 0,
  );
  if (!hasNonZeroField) return '';

  let result = '';
  let beforeFirstField = true;
  let pendingLiterals = '';
  let lastFieldNonZero = false;

  for (const token of tokens) {
    if (token.type === 'literal') {
      if (beforeFirstField) {
        pendingLiterals += token.value;
      } else if (lastFieldNonZero) {
        result += token.value;
      }
    } else if (token.type === 'field') {
      const val = values.get(token.field) ?? 0;
      const isNonZero = val !== 0;

      if (beforeFirstField) {
        beforeFirstField = false;
        if (isNonZero) {
          result += pendingLiterals;
        }
        pendingLiterals = '';
      }

      if (isNonZero) {
        const str = String(val);
        if (padWithZeros && str.length < token.length) {
          result += str.padStart(token.length, '0');
        } else {
          result += str;
        }
      }

      lastFieldNonZero = isNonZero;
    }
    // optional inside optional is not allowed by the parser, so skip
  }

  return result;
}

/**
 * Remove leading/trailing zero-valued field tokens and adjacent literals.
 * Optional blocks act as barriers — suppress stops at them.
 */
function suppressTokens(
  tokens: Token[],
  values: Map<Field, number>,
  suppressLeading: boolean,
  suppressTrailing: boolean,
): Token[] {
  let start = 0;
  let end = tokens.length;

  if (suppressLeading) {
    while (start < end) {
      const token = tokens[start];
      if (token.type === 'field') {
        if ((values.get(token.field) ?? 0) === 0) {
          start++;
        } else {
          break;
        }
      } else if (token.type === 'literal') {
        start++;
      } else {
        // optional block: stop
        break;
      }
    }
  }

  if (suppressTrailing) {
    while (end > start) {
      const token = tokens[end - 1];
      if (token.type === 'field') {
        if ((values.get(token.field) ?? 0) === 0) {
          end--;
        } else {
          break;
        }
      } else if (token.type === 'literal') {
        end--;
      } else {
        // optional block: stop
        break;
      }
    }
  }

  return tokens.slice(start, end);
}

/** Render a flat list of field/literal tokens into a string. */
function renderFlatTokens(
  tokens: FlatToken[],
  values: Map<Field, number>,
  padWithZeros: boolean,
): string {
  let result = '';
  for (const token of tokens) {
    if (token.type === 'literal') {
      result += token.value;
    } else {
      const val = values.get(token.field) ?? 0;
      const str = String(val);
      if (padWithZeros && str.length < token.length) {
        result += str.padStart(token.length, '0');
      } else {
        result += str;
      }
    }
  }
  return result;
}
