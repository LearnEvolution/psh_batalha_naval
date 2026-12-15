// Gera publico/estilo.css com Tailwind CSS v4. Uso: npm run css
import { compile } from 'tailwindcss';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const raiz = path.resolve(import.meta.dirname, '..');
const pacote = path.dirname(createRequire(import.meta.url).resolve('tailwindcss/package.json'));
const fonte = fs.readFileSync(path.join(raiz, 'fonte/entrada.css'), 'utf8')
  .replace('/*@legado*/', '@layer components {\n' + fs.readFileSync(path.join(raiz, 'fonte/legado.css'), 'utf8') + '\n}');

const carregar = async (id, base) => {
  const arquivo = id === 'tailwindcss' ? path.join(pacote, 'index.css')
    : id.startsWith('tailwindcss/') ? path.join(pacote, id.slice(12) + (id.endsWith('.css') ? '' : '.css'))
    : path.resolve(base, id);
  return { path: arquivo, base: path.dirname(arquivo), content: fs.readFileSync(arquivo, 'utf8') };
};

// classes candidatas: qualquer "palavra" dos arquivos que montam a interface
const arquivos = ['extra.html', 'batalha.js', ...fs.readdirSync(path.join(raiz, 'publico')).filter(f => f.endsWith('.js')).map(f => 'publico/' + f)];
const texto = arquivos.map(f => fs.readFileSync(path.join(raiz, f), 'utf8')).join('\n');
const candidatas = [...new Set(texto.match(/[^\s"'`<>=;{}]+/g))];

const { build } = await compile(fonte, { base: raiz, loadStylesheet: carregar });
const css = build(candidatas);
fs.mkdirSync(path.join(raiz, 'publico'), { recursive: true });
fs.writeFileSync(path.join(raiz, 'publico/estilo.css'), css);
console.log(`publico/estilo.css gerado (${(css.length / 1024).toFixed(1)} KB)`);
