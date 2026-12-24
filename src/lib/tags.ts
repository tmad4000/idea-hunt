// Some old clients submitted comma-separated tags, stored as a JSON string.
// Keep commas inside array elements intact and never mutate historical rows.
export function normalizeTags(value: unknown): string[] {
  if (typeof value === 'string') {
    return value.split(',').map(tag => tag.trim()).filter(Boolean);
  }
  return Array.isArray(value)
    ? value.filter((tag): tag is string => typeof tag === 'string' && !!tag.trim())
    : [];
}

export function readTags(stored: unknown): string[] {
  if (typeof stored !== 'string') return normalizeTags(stored);
  try {
    return normalizeTags(JSON.parse(stored));
  } catch {
    return normalizeTags(stored);
  }
}
