import 'server-only';
import fs from 'fs';
import path from 'path';

// Bridge ids that have their own page (full record or ranking/state-list record), from
// scripts/build_page_ids.py. Lists and maps link only these; the rest would 404.
let ids: Set<string> | null = null;

export function hasBridgePage(id: string): boolean {
  if (!ids) ids = new Set<string>(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'meta', 'page-ids.json'), 'utf-8')));
  return ids.has(id);
}
