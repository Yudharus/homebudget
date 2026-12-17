// tokens.json (sumber tunggal) → dist/tokens.css: CSS custom properties di :root + blok @theme Tailwind v4.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const t = JSON.parse(readFileSync(join(root, 'tokens.json'), 'utf8'))

const ref = (v) => (typeof v === 'string' ? v.replace(/\{([a-z0-9-]+)\}/g, 'var(--$1)') : v)
const fam = (v) => v.replace(/\\"/g, '"')

const vars = []
const lightVars = []
const theme = ['  --color-*: initial;', '  --color-transparent: transparent;', '  --color-current: currentColor;']

for (const c of t.color.tokens) {
  vars.push(`  --${c.name}: ${ref(c.value)};`)
  if (c.light) lightVars.push(`  --${c.name}: ${ref(c.light)};`)
  theme.push(`  --color-${c.name}: var(--${c.name});`)
}
for (const s of t.spacing.tokens) vars.push(`  --${s.name}: ${s.value};`)
for (const r of t.radius.tokens) {
  vars.push(`  --${r.name}: ${r.value};`)
  theme.push(`  --${r.name.replace('radius-', 'radius-')}: ${r.value};`)
}
for (const s of t.shadow.tokens) {
  vars.push(`  --${s.name}: ${s.value};`)
  if (s.light) lightVars.push(`  --${s.name}: ${s.light};`)
  theme.push(`  --shadow-${s.name.replace(/^shadow-/, '')}: ${s.value};`)
}
for (const s of t.size.tokens) {
  vars.push(`  --${s.name}: ${s.value};`)
  theme.push(`  --spacing-${s.name}: ${s.value};`)
}
for (const m of t.motion?.tokens ?? []) vars.push(`  --${m.name}: ${m.value};`)
for (const e of t.effect?.tokens ?? []) {
  vars.push(`  --${e.name}: ${e.value};`)
  if (e.light) lightVars.push(`  --${e.name}: ${e.light};`)
}
for (const [k, v] of Object.entries(t.type.families)) {
  vars.push(`  --font-family-${k}: ${fam(v)};`)
}
for (const g of t.type.groups) {
  for (const s of g.styles ?? []) {
    const n = `--text-${s.name}`
    theme.push(`  ${n}: ${s.fontSize};`)
    if (s.lineHeight) theme.push(`  ${n}--line-height: ${s.lineHeight};`)
    if (s.fontWeight) theme.push(`  ${n}--font-weight: ${s.fontWeight};`)
    if (s.letterSpacing) theme.push(`  ${n}--letter-spacing: ${s.letterSpacing};`)
  }
}

const css = `/* Dibangun otomatis dari packages/design-tokens/tokens.json. Jangan diedit manual. */
:root {
  color-scheme: dark;
${vars.join('\n')}
}

/* Mode terang: <html data-theme="light">. Komponen tidak berubah, hanya nilai token. */
[data-theme='light'] {
  color-scheme: light;
${lightVars.join('\n')}
}

@theme {
${theme.join('\n')}
}
`
mkdirSync(join(root, 'dist'), { recursive: true })
writeFileSync(join(root, 'dist', 'tokens.css'), css)
console.log(`tokens.css: ${t.color.tokens.length} warna, ${theme.length} entri @theme`)
