import { readdir } from 'node:fs/promises';
import type { LoaderContext } from 'astro/loaders';

function isGrantedClient({ kind, client }: Record<string, unknown>) {
  return kind === 'client'
    && typeof client === 'object'
    && client !== null
    && 'permission' in client
    && client.permission === 'granted';
}

export function isPublishedProject(data: Record<string, unknown>) {
  return data.kind !== 'client' || isGrantedClient(data);
}

export async function checkClientAssets({ config, store }: LoaderContext) {
  const assets = await readdir(new URL('images/clients/', config.publicDir), { withFileTypes: true })
    .catch((error: NodeJS.ErrnoException) => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });

  for (const asset of assets) {
    const project = asset.isDirectory() && store.get(asset.name);
    if (!project || !isGrantedClient(project.data)) {
      throw new Error(`public/images/clients/${asset.name} requires a matching client project with granted permission.`);
    }
  }
}
