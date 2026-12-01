import { getCollection, type CollectionEntry } from 'astro:content';
import { isPublishedProject } from './client-publication';

export const projectKindLabels = {
  client: 'Client work',
  'case-study': 'Independent case study',
  product: 'Product',
  research: 'Research',
} satisfies Record<CollectionEntry<'projects'>['data']['kind'], string>;

export async function getPublishedProjects() {
  const projects = await getCollection('projects', ({ data }) => isPublishedProject(data));
  return projects.sort((a, b) => a.data.order - b.data.order);
}
