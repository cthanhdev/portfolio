// @vitest-environment node
import fs from 'node:fs';
import path from 'node:path';
import { build, type Plugin } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { SKILLS } from '@data/skills';
import type { SearchIndexItem } from '../../src/pages/search-index.json';

const FORBIDDEN_PLACEHOLDERS = [
  '[DEV_HANDLE]',
  '[YOUR_NAME]',
  '[COMPANY_',
  '[UNIVERSITY_NAME]',
  'dev-handle.dev',
];

function parseSimpleFrontmatter(raw: string): Record<string, unknown> {
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const lines = match[1].split(/\r?\n/);
  const data: Record<string, unknown> = {};
  let currentKey: string | null = null;
  let currentArray: string[] | null = null;

  for (const line of lines) {
    if (/^\s+-\s+/.test(line) && currentKey && currentArray) {
      const val = line.replace(/^\s+-\s+/, '').trim().replace(/^["']|["']$/g, '');
      if (!val.includes(':')) {
        currentArray.push(val);
      }
      continue;
    }

    const kv = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kv) continue;

    if (currentKey && currentArray) {
      data[currentKey] = currentArray;
      currentArray = null;
    }

    const key = kv[1];
    const rawVal = kv[2].trim();
    currentKey = key;

    if (rawVal === '') {
      currentArray = [];
      data[key] = currentArray;
    } else if (rawVal === 'true' || rawVal === 'false') {
      data[key] = rawVal === 'true';
    } else if (/^\d+$/.test(rawVal)) {
      data[key] = Number(rawVal);
    } else {
      data[key] = rawVal.replace(/^["']|["']$/g, '');
    }
  }

  return data;
}

function loadMdxCollection(dirName: 'projects' | 'lab') {
  const baseDir = path.resolve(process.cwd(), 'src/content', dirName);
  const files = fs.readdirSync(baseDir).filter((f) => f.endsWith('.mdx'));
  return files.map((file) => {
    const raw = fs.readFileSync(path.join(baseDir, file), 'utf8');
    const fm = parseSimpleFrontmatter(raw);
    if (dirName === 'lab' && typeof fm.publishedAt === 'string') {
      fm.publishedAt = new Date(fm.publishedAt);
    }
    return {
      id: file.replace(/\.mdx$/, ''),
      data: fm,
    };
  });
}

async function loadSearchIndexModule(): Promise<{
  buildSearchIndex: () => Promise<SearchIndexItem[]>;
  GET: (ctx: unknown) => Promise<Response>;
}> {
  const projects = loadMdxCollection('projects');
  const lab = loadMdxCollection('lab');

  const astroContentMockPlugin: Plugin = {
    name: 'mock-astro-content',
    setup(pluginBuild) {
      pluginBuild.onResolve({ filter: /^astro:content$/ }, () => ({
        path: 'astro:content',
        namespace: 'mock-astro-content',
      }));
      pluginBuild.onLoad({ filter: /.*/, namespace: 'mock-astro-content' }, () => ({
        contents: `
          const projects = ${JSON.stringify(projects)}.map((p) => ({ ...p }));
          const lab = ${JSON.stringify(lab)}.map((n) => ({
            ...n,
            data: { ...n.data, publishedAt: new Date(n.data.publishedAt) },
          }));
          export async function getCollection(name) {
            if (name === 'projects') return projects;
            if (name === 'lab') return lab;
            return [];
          }
        `,
        loader: 'js',
      }));
      pluginBuild.onResolve({ filter: /^@data\// }, (args) => ({
        path: path.resolve(process.cwd(), 'src/data', `${args.path.slice(6)}.ts`),
      }));
    },
  };

  const result = await build({
    entryPoints: [path.resolve(process.cwd(), 'src/pages/search-index.json.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'node',
    plugins: [astroContentMockPlugin],
  });

  const code = result.outputFiles[0]?.text ?? '';
  const dataUrl = `data:text/javascript;base64,${Buffer.from(code, 'utf8').toString('base64')}`;
  return import(/* @vite-ignore */ dataUrl);
}

describe('search-index.json build-time index', () => {
  it('builds a complete, non-empty search index covering pages, skills, projects, and lab notes', async () => {
    const { buildSearchIndex, GET } = await loadSearchIndexModule();
    const items = await buildSearchIndex();

    expect(items.length).toBeGreaterThanOrEqual(8 + SKILLS.length + 4 + 4);

    // Unique IDs and valid internal hrefs
    const ids = new Set(items.map((item) => item.id));
    expect(ids.size).toBe(items.length);

    for (const item of items) {
      expect(item.title.trim().length).toBeGreaterThan(0);
      expect(item.subtitle.trim().length).toBeGreaterThan(0);
      expect(item.description.trim().length).toBeGreaterThan(0);
      expect(item.href.startsWith('/')).toBe(true);
      expect(Array.isArray(item.tags)).toBe(true);
    }

    // Core routes & Replay Intro action
    const hrefs = items.map((i) => i.href);
    expect(hrefs).toEqual(
      expect.arrayContaining(['/', '/about', '/skills', '/projects', '/lab', '/contact', '/resume']),
    );
    expect(items.some((i) => i.action === 'replay-intro')).toBe(true);

    // Skills coverage (all 12)
    const skillItems = items.filter((i) => i.group === 'Tech Stack');
    expect(skillItems).toHaveLength(12);
    for (const skill of SKILLS) {
      expect(skillItems.some((i) => i.iconId === skill.id && i.title === skill.name)).toBe(true);
    }

    // Projects & Lab coverage
    const projectItems = items.filter((i) => i.group === 'Projects');
    const labItems = items.filter((i) => i.group === 'Lab Notes');
    expect(projectItems).toHaveLength(4);
    expect(labItems).toHaveLength(4);

    // GET route handler returns JSON payload
    const response = await GET({});
    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    const parsed = await response.json();
    expect(parsed.version).toBe(1);
    expect(parsed.items).toHaveLength(items.length);
  });

  it('contains zero Stitch placeholder tokens in the search index', async () => {
    const { buildSearchIndex } = await loadSearchIndexModule();
    const serialized = JSON.stringify(await buildSearchIndex());

    for (const placeholder of FORBIDDEN_PLACEHOLDERS) {
      expect(serialized).not.toContain(placeholder);
    }
  });
});
