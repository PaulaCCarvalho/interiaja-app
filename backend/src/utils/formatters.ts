export function removeUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  const filteredEntries = Object.entries(obj).filter(([_, v]) => v !== undefined);
  return Object.fromEntries(filteredEntries) as Partial<T>;
}