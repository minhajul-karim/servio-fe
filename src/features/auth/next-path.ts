export function isSafeNext(path: unknown): path is string {
  if (typeof path !== "string") {
    return false;
  }

  if (!path.startsWith("/")) {
    return false;
  }

  if (path.startsWith("//")) {
    return false;
  }

  if (path.includes("\\")) {
    return false;
  }

  return path.length > 0;
}
