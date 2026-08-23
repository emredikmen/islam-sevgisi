interface PostgreSqlError {
  code?: unknown;
  constraint?: unknown;
}

export function isUniqueConstraintViolation(
  error: unknown,
  constraints: readonly string[],
): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const databaseError = error as PostgreSqlError;
  return databaseError.code === '23505'
    && typeof databaseError.constraint === 'string'
    && constraints.includes(databaseError.constraint);
}
