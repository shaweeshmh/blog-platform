// Integration tests empty every table before each test, so they refuse to run
// against a database whose name doesn't make it obvious it's disposable.
export function assertTestDatabase(url: string | undefined) {
  const name = url ? new URL(url).pathname.slice(1) : "";
  if (!name.endsWith("_test")) {
    throw new Error(
      `Refusing to run integration tests against the "${name}" database. Its name must end in "_test".`,
    );
  }
  return url as string;
}
