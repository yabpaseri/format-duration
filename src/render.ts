import type { Field, Token } from './parser';

/** Render parsed tokens into a formatted string. */
export function renderTokens(
  tokens: Token[],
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
