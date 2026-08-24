import eslint from '@eslint/js';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  eslint.configs.recommended,
  ...nextVitals,
  ...nextTypescript,
  { ignores: ['.next/**', 'coverage/**', 'next-env.d.ts'] },
);
