import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  splitting: false,
  outExtension(ctx) {
    return {
      js: ctx.format === 'cjs' ? '.cjs' : '.js',
    };
  },
});
