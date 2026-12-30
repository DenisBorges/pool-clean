export const CURRENT_SCHEMA_VERSION = 2;

/** Cada migração leva os dados da versão N para N + 1. */
export type Migration = (data: unknown) => unknown;

/** v2: produtos criados pela pessoa. */
export const addCustomProducts: Migration = (data) => {
  const old = data as { cycles: object[] };
  return {
    ...old,
    customProducts: [],
    cycles: old.cycles.map((cycle) => ({ ...cycle, extras: {} })),
  };
};

export const MIGRATIONS: Readonly<Record<number, Migration>> = { 1: addCustomProducts };

export function migrate(
  data: unknown,
  fromVersion: number,
  migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  toVersion: number = CURRENT_SCHEMA_VERSION,
): unknown {
  let result = data;
  for (let version = fromVersion; version < toVersion; version += 1) {
    const step = migrations[version];
    if (!step) throw new Error(`Sem migração a partir da versão ${version}`);
    result = step(result);
  }
  return result;
}
