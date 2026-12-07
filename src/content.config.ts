import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const skillIdSchema = z.enum([
  'java',
  'spring-boot',
  'spring-security',
  'python',
  'postgresql',
  'sql',
  'apache-kafka',
  'apache-airflow',
  'apache-spark',
  'docker',
  'github-actions',
  'linux',
]);

const projects = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/projects' }),
  schema: z.object({
    title: z.string().min(3),
    code: z.string().regex(/^SYSTEM_\d{2}$/),
    category: z.string().min(2),
    status: z.enum(['PRODUCTION', 'LAB', 'ENTERPRISE_NDA']),
    summary: z.string().min(20),
    metrics: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
          detail: z.string().optional(),
        }),
      )
      .min(1),
    stack: z.array(skillIdSchema).min(1),
    topologyType: z.enum(['gateway', 'stream', 'warehouse', 'nda-mesh']),
    repoUrl: z.string().url().optional(),
    isNda: z.boolean().default(false),
    ndaOrganization: z.string().optional(),
    ndaNotice: z.string().optional(),
    year: z.string().default('2026'),
    role: z.string().default('Backend & Data Engineer'),
    featured: z.boolean().default(false),
    order: z.number().int().positive(),
  }),
});

const lab = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/lab' }),
  schema: z.object({
    title: z.string().min(3),
    code: z.string().min(3),
    category: z.enum([
      'Experiments Lab',
      'Architecture / RFC',
      'Postmortems',
      'Benchmarks',
    ]),
    publishedAt: z.coerce.date(),
    readTime: z.string().min(3),
    summary: z.string().min(20),
    stack: z.array(skillIdSchema).min(1),
    asciiPreview: z.string().min(10),
    relatedProjectSlug: z.string().optional(),
    featured: z.boolean().default(false),
    benchmarks: z
      .array(
        z.object({
          label: z.string(),
          value: z.string(),
        }),
      )
      .optional(),
  }),
});

export const collections = { projects, lab };
