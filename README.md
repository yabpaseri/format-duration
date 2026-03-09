# @yabpaseri/format-duration

[日本語](README.ja.md)

A pattern-based duration formatter. Combine `y`, `M`, `d`, `H`, `m`, `s`, `S` tokens with literal text to convert durations into any string format you need.

> The pattern syntax is inspired by Apache Commons Lang's [DurationFormatUtils](https://commons.apache.org/proper/commons-lang/javadocs/api-release/org/apache/commons/lang3/time/DurationFormatUtils.html).

- **Tree-shakable** — import `formatDuration` and `formatPeriod` independently
- **ESM / CJS** — works in Node.js and browsers
- **TypeScript** — type definitions included
- **Zero dependencies**

## Installation

```bash
npm install @yabpaseri/format-duration
# or
bun add @yabpaseri/format-duration
```

## API

### `formatDuration(durationMillis, format, options?)`

Format a duration given in milliseconds using a pattern string.

```ts
import { formatDuration } from '@yabpaseri/format-duration';

formatDuration(90_061_001, 'HH:mm:ss.SSS');
// => '25:01:01.001'

formatDuration(90_061_000, "d'd' HH'h' mm'm' ss's'");
// => '1d 01h 01m 01s'

formatDuration(5_000, 'ss', { padWithZeros: false });
// => '5'
```

**Parameters:**

| Name                   | Type      | Description                       |
| ---------------------- | --------- | --------------------------------- |
| `durationMillis`       | `number`  | Milliseconds (>= 0)               |
| `format`               | `string`  | Pattern string                    |
| `options.padWithZeros` | `boolean` | Zero-pad fields (default: `true`) |

**Supported tokens:** `d` (days), `H` (hours), `m` (minutes), `s` (seconds), `S` (milliseconds)

> `y` and `M` are accepted in the pattern but always produce 0. Use `formatPeriod` for calendar-aware year/month formatting.

**Field rollover:** Values of fields not present in the pattern automatically roll into the next smaller unit.

```ts
// d omitted → 2 days roll into hours
formatDuration(2 * 86_400_000, 'HH:mm:ss');
// => '48:00:00'
```

---

### `formatPeriod(start, end, format, options?)`

Format the difference between two dates using a pattern string, with calendar-accurate year and month calculation.

```ts
import { formatPeriod } from '@yabpaseri/format-duration';

const start = new Date('2020-01-15T00:00:00Z');
const end = new Date('2021-03-20T00:00:00Z');

formatPeriod(start, end, "y'y 'M'm 'd'd'", { timezone: 'UTC' });
// => '1y 2m 5d'

formatPeriod(start, end, "M'm 'd'd'", { timezone: 'UTC' });
// => '14m 5d'
```

**Parameters:**

| Name                   | Type             | Description                                                     |
| ---------------------- | ---------------- | --------------------------------------------------------------- |
| `start`                | `number \| Date` | Start date                                                      |
| `end`                  | `number \| Date` | End date (must be >= start)                                     |
| `format`               | `string`         | Pattern string                                                  |
| `options.padWithZeros` | `boolean`        | Zero-pad fields (default: `true`)                               |
| `options.timezone`     | `string`         | IANA timezone (e.g. `'Asia/Tokyo'`). Defaults to local timezone |

**Supported tokens:** `y` (years), `M` (months), `d` (days), `H` (hours), `m` (minutes), `s` (seconds), `S` (milliseconds)

---

## Pattern Syntax

| Syntax                       | Description                                 | Example             |
| ---------------------------- | ------------------------------------------- | ------------------- |
| `d`, `H`, `m`, `s`, `S` etc. | Field token. Outputs the value as-is        | `d` → `1`           |
| `dd`, `HH`, `mm` etc.        | Repetition sets minimum width (zero-padded) | `HH` → `01`         |
| `'text'`                     | Literal text                                | `'hours'` → `hours` |
| `''`                         | Literal single quote                        | `''` → `'`          |

## License

MIT
