# @yabpaseri/format-duration

[English](README.md)

パターンベースの duration フォーマッターです。`y`, `M`, `d`, `H`, `m`, `s`, `S` トークンとリテラルテキストを組み合わせて、自由な形式で duration を文字列に変換できます。

> パターン構文は Apache Commons Lang の [DurationFormatUtils](https://commons.apache.org/proper/commons-lang/javadocs/api-release/org/apache/commons/lang3/time/DurationFormatUtils.html) を参考にしています。

- **Tree-shakable** — `formatDuration` と `formatPeriod` を個別に import 可能
- **ESM / CJS 両対応** — Node.js とブラウザで動作
- **TypeScript** — 型定義同梱
- **ゼロ依存**

## インストール

```bash
npm install @yabpaseri/format-duration
# or
bun add @yabpaseri/format-duration
```

## API

### `formatDuration(durationMillis, format, options?)`

ミリ秒で指定した duration をパターン文字列でフォーマットします。

```ts
import { formatDuration } from '@yabpaseri/format-duration';

formatDuration(90_061_001, 'HH:mm:ss.SSS');
// => '25:01:01.001'

formatDuration(90_061_000, "d'd' HH'h' mm'm' ss's'");
// => '1d 01h 01m 01s'

formatDuration(5_000, 'ss', { padWithZeros: false });
// => '5'
```

**パラメータ:**

| 名前                   | 型        | 説明                                 |
| ---------------------- | --------- | ------------------------------------ |
| `durationMillis`       | `number`  | ミリ秒（0 以上）                     |
| `format`               | `string`  | パターン文字列                       |
| `options.padWithZeros` | `boolean` | ゼロパディング（デフォルト: `true`） |

**対応トークン:** `d` (日), `H` (時), `m` (分), `s` (秒), `S` (ミリ秒)

> `y`, `M` はパターンに含められますが常に 0 を返します。カレンダー精度の年・月が必要な場合は `formatPeriod` を使用してください。

**フィールド省略時の繰り越し:** パターンに含まれないフィールドの値は、次に小さい単位に自動的に繰り越されます。

```ts
// d を省略 → 2日分が時間に繰り越される
formatDuration(2 * 86_400_000, 'HH:mm:ss');
// => '48:00:00'
```

---

### `formatPeriod(start, end, format, options?)`

2 つの日時の差分を、カレンダー上の正確な年・月を含むパターン文字列でフォーマットします。

```ts
import { formatPeriod } from '@yabpaseri/format-duration';

const start = new Date('2020-01-15T00:00:00Z');
const end = new Date('2021-03-20T00:00:00Z');

formatPeriod(start, end, "y'年'M'ヶ月'd'日'", { timezone: 'UTC' });
// => '1年2ヶ月5日'

formatPeriod(start, end, "M'ヶ月'd'日'", { timezone: 'UTC' });
// => '14ヶ月5日'
```

**パラメータ:**

| 名前                   | 型               | 説明                                                         |
| ---------------------- | ---------------- | ------------------------------------------------------------ |
| `start`                | `number \| Date` | 開始日時                                                     |
| `end`                  | `number \| Date` | 終了日時（start 以降）                                       |
| `format`               | `string`         | パターン文字列                                               |
| `options.padWithZeros` | `boolean`        | ゼロパディング（デフォルト: `true`）                         |
| `options.timezone`     | `string`         | IANA タイムゾーン（例: `'Asia/Tokyo'`）。省略時はローカル TZ |

**対応トークン:** `y` (年), `M` (月), `d` (日), `H` (時), `m` (分), `s` (秒), `S` (ミリ秒)

---

## パターン構文

| 構文                       | 説明                                       | 例                |
| -------------------------- | ------------------------------------------ | ----------------- |
| `d`, `H`, `m`, `s`, `S` 等 | フィールドトークン。値をそのまま出力       | `d` → `1`         |
| `dd`, `HH`, `mm` 等        | 繰り返しで最小桁数を指定（ゼロパディング） | `HH` → `01`       |
| `'text'`                   | リテラルテキスト                           | `'時間'` → `時間` |
| `''`                       | リテラルのシングルクオート                 | `''` → `'`        |

## ライセンス

MIT
