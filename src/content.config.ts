import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { checkClientAssets, isPublishedProject } from './lib/client-publication';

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
      if (context.watcher) return projectFiles.load(context);

      // An empty glob returns without replacing cached entries.
      context.store.clear();
      await projectFiles.load(context);

      // Astro includes Markdown image imports from every stored entry in the build.
      for (const { id, data } of context.store.values()) {
        if (!isPublishedProject(data)) context.store.delete(id);
      }
      await checkClientAssets(context);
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
