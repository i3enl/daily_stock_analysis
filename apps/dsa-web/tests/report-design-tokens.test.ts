// @vitest-environment node

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

type ColorToken = { $value: { hex: string } };
type DimensionToken = { $value: { value: number; unit: string } };
type TypographyToken = {
  $value: {
    fontFamily: string;
    fontSize: { value: number; unit: string };
    fontWeight: number;
  };
};
type DesignTokens = {
  color: Record<string, ColorToken>;
  spacing: Record<string, DimensionToken>;
  rounded: Record<string, DimensionToken>;
  typography: Record<string, TypographyToken>;
};

const repoRoot = resolve(__dirname, '..', '..', '..');
const css = readFileSync(resolve(__dirname, '..', 'src', 'index.css'), 'utf8');
const designTokens = JSON.parse(readFileSync(resolve(repoRoot, 'design-tokens.json'), 'utf8')) as DesignTokens;
const rootBlock = css.match(/:root\s*\{([\s\S]*?)\n\}/)?.[1] ?? '';

const expectCssVariable = (name: string, value: string | number) => {
  expect(rootBlock).toContain(`${name}: ${value};`);
};

const tokenEntries = <Token extends { $value: unknown }>(tokens: Record<string, Token | string>) =>
  Object.entries(tokens).filter((entry): entry is [string, Token] => {
    const [, token] = entry;
    return typeof token === 'object' && token !== null && '$value' in token;
  });

describe('report design token bridge', () => {
  it('mirrors the generated DESIGN.md token export into namespaced web report CSS variables', () => {
    for (const [name, token] of tokenEntries(designTokens.color)) {
      expectCssVariable(`--dsa-report-color-${name}`, token.$value.hex.toLowerCase());
    }

    for (const [name, token] of tokenEntries(designTokens.spacing)) {
      expectCssVariable(`--dsa-report-spacing-${name}`, `${token.$value.value}${token.$value.unit}`);
    }

    for (const [name, token] of tokenEntries(designTokens.rounded)) {
      expectCssVariable(`--dsa-report-radius-${name}`, `${token.$value.value}${token.$value.unit}`);
    }

    for (const [name, token] of tokenEntries(designTokens.typography)) {
      expectCssVariable(`--dsa-report-font-${name}`, `"${token.$value.fontFamily}"`);
      expectCssVariable(`--dsa-report-text-${name}`, `${token.$value.fontSize.value}${token.$value.fontSize.unit}`);
      expectCssVariable(`--dsa-report-weight-${name}`, token.$value.fontWeight);
    }
  });

  it('uses the bridged tokens on report and market-review rendering surfaces', () => {
    expect(css).toContain('.home-report-hero {');
    expect(css).toContain('background: var(--dsa-report-color-surface-raised);');
    expect(css).toContain('.home-panel-card {');
    expect(css).toContain('--terminal-card-border: var(--dsa-report-color-border);');
    expect(css).toContain('.home-markdown-prose,\n.market-review-markdown {');
    expect(css).toContain('color: var(--dsa-report-color-text-primary);');
    expect(css).toContain('font-size: var(--dsa-report-text-body);');
    expect(css).toContain('.home-markdown-prose :where(blockquote) {');
    expect(css).toContain('background: var(--dsa-report-accent-soft);');
  });
});
