/** @type {import("prettier").Config} */
export default {
  singleQuote: true,
  tabWidth: 2,
  useTabs: false,
  semi: true,
  endOfLine: 'lf',
  plugins: ['@trivago/prettier-plugin-sort-imports'],
  importOrder: ['<THIRD_PARTY_MODULES>', '^[./]'],
  importOrderSeparation: true,
  importOrderSortSpecifiers: true,
};
