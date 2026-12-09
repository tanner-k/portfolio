import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublishedProject } from './client-publication';
import type { SiteSection } from './sections';

export const projectKindLabels = {
  client: 'Client work',
  'case-study': 'Independent case study',
  product: 'Product',
  research: 'Research',
} satisfies Record<CollectionEntry<'projects'>['data']['kind'], string>;

export const projectSections = {
  client: 'professional',
  'case-study': 'research',
  product: 'projects',
  research: 'research',
} satisfies Record<CollectionEntry<'projects'>['data']['kind'], SiteSection>;

export async function getPublishedProjects() {
  const projects = await getCollection('projects', ({ data }) => isPublishedProject(data));
  return projects.sort((a, b) => a.data.order - b.data.order);
}
