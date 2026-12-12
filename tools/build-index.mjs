/**
 * Regenerate ./index.json — the format‑1 market index for this plugin.
 * Sources of truth: package.json (name/version/description/repository/engines/icon)
 * and locale/*.json (titles and descriptions shown by Discover).
 *
 * Usage: node tools/build-index.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(root, 'locale', 'en.json'), 'utf8'));
const zh = JSON.parse(fs.readFileSync(path.join(root, 'locale', 'zh.json'), 'utf8'));

const repoUrl = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
const title = { en: en.meta.title, zh: zh.meta.title };
const description = { en: en.meta.description, zh: zh.meta.description };

const index = {
  format: 1,
  title: { en: `${pkg.name} index`, zh: `${pkg.name} 索引源` },
  metadata: {
    categories: {
      ui: { title: { en: 'Interface', zh: '界面' } },
    },
    labels: {},
    sortKeys: {},
  },
  plugins: [
    {
      name: pkg.name,
      title,
      description,
      icon: 'icon.svg',
      author: pkg.author,
      homepage: repoUrl,
      repository: { url: repoUrl },
      metadata: {
        category: 'ui',
        keywords: ['screenshot', 'clipboard', '截图'],
        labels: [],
        sortKeys: {},
      },
      versions: [
        {
          version: pkg.version,
          publishTimestamp: Math.floor(Date.now() / 1000),
          source: { type: 'npm' },
          engines: { dsh: pkg.engines.dsh },
        },
      ],
    },
  ],
};

fs.writeFileSync(path.join(root, 'index.json'), `${JSON.stringify(index, null, 2)}\n`, 'utf8');
console.log(`wrote index.json for ${pkg.name}@${pkg.version}`);
