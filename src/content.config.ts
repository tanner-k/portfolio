import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { checkClientAssets } from './lib/client-publication';

const projectFiles = glob({ pattern: '**/*.md', base: './src/content/projects' });
const projectFields = z.object({
  title: z.string(),
  tagline: z.string(),
  summary: z.string(),
  year: z.string(),
  role: z.string(),
  status: z.string(),
  stack: z.array(z.string()),
  liveUrl: z.url().optional(),
  repoUrl: z.url().optional(),
  featured: z.boolean().default(false),
  order: z.number().default(99),
});

const projects = defineCollection({
  loader: {
    ...projectFiles,
    async load(context) {
      await projectFiles.load(context);
      if (!context.watcher) await checkClientAssets(context);
    },
  },
  schema: z.discriminatedUnion('kind', [
    projectFields.extend({
      kind: z.literal('client'),
      client: z.object({
        sector: z.string().trim().min(1),
        permission: z.enum(['pending', 'granted', 'denied']).default('pending'),
        outcome: z.string().trim().min(1),
      }),
    }),
    projectFields.extend({ kind: z.enum(['case-study', 'product', 'research']) }),
  ]),
});

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { projects, posts };
