export function formatLocalDate(now?: Date): string
export function bumpVersionInDir(
  rootDir: string,
  nextVersion: string,
  summary: string,
  date?: string,
): { prevVersion: string; nextVersion: string; date: string; updatedFiles: string[] }
