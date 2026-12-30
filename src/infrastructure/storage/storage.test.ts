import { beforeEach, describe, expect, it } from 'vitest';
import { emptyCatalog } from '../../domain/products';
import type { AppData } from '../../domain/types';
import { cycleA, testCatalog, testCleaning } from '../../test/domainFixtures';
import { createBackupCodec } from './backup';
import { encodeEnvelope } from './envelope';
import { CORRUPTED_PREFIX, LocalStorageRepository, STORAGE_KEY } from './LocalStorageRepository';
import { migrate } from './migrations';

let ids = 0;
const deps = { clock: () => 5000, createId: () => `id${(ids += 1)}` };
const sample = (): AppData => ({
  products: testCatalog(),
  customProducts: [],
  cleanings: [testCleaning()],
  cycles: [cycleA()],
});
const repository = (getStorage?: () => Storage) =>
  new LocalStorageRepository({ ...deps, ...(getStorage ? { getStorage } : {}) });
const fakeStorage = (overrides: Partial<Storage>): Storage => ({
  length: 0,
  key: () => null,
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
  clear: () => undefined,
  ...overrides,
});
const corruptedCopies = () =>
  Object.keys(localStorage).filter((key) => key.startsWith(CORRUPTED_PREFIX));

beforeEach(() => {
  localStorage.clear();
  ids = 0;
});

describe('LocalStorageRepository (seção 16.4)', () => {
  it('informa quando está vazio e relê o que gravou', () => {
    const repo = repository();
    expect(repo.load()).toEqual({ status: 'empty' });
    expect(repo.save(sample())).toEqual({ ok: true });
    expect(repo.load()).toEqual({ status: 'ok', data: sample() });
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')).toMatchObject({
      schemaVersion: 2,
      savedAt: 5000,
    });
  });

  it.each(['{quebrado', '{"schemaVersion":1,"data":{"cleanings":5}}', '[]', 'null'])(
    'preserva uma cópia de dados ilegíveis: %s',
    (raw) => {
      localStorage.setItem(STORAGE_KEY, raw);
      const repo = repository();
      expect(repo.load()).toEqual({ status: 'corrupted', raw });
      repo.load();
      expect(corruptedCopies()).toHaveLength(1);
      expect(localStorage.getItem(corruptedCopies()[0] ?? '')).toBe(raw);
      expect(localStorage.getItem(STORAGE_KEY)).toBe(raw);
    },
  );

  it('não sobrescreve se a cópia de segurança falhar', () => {
    const repo = repository(() =>
      fakeStorage({
        getItem: () => '{quebrado',
        setItem: () => {
          throw new DOMException('cheio', 'QuotaExceededError');
        },
      }),
    );
    expect(repo.load().status).toBe('corrupted');
    expect(repo.save(sample())).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('não grava por cima de uma versão mais nova', () => {
    const newer = '{"schemaVersion":3,"data":{}}';
    localStorage.setItem(STORAGE_KEY, newer);
    const repo = repository();
    expect(repo.load()).toEqual({ status: 'newer-version' });
    expect(repo.save(sample()).ok).toBe(false);
    expect(repository().save(sample()).ok).toBe(false);
    expect(localStorage.getItem(STORAGE_KEY)).toBe(newer);
  });

  it('aguenta armazenamento que lança erro na leitura', () => {
    const repo = repository(() => {
      throw new DOMException('bloqueado', 'SecurityError');
    });
    expect(repo.load()).toEqual({ status: 'unavailable' });
    expect(repo.save(sample())).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('informa cota cheia', () => {
    const repo = repository(() =>
      fakeStorage({
        setItem: () => {
          throw new DOMException('cheio', 'QuotaExceededError');
        },
      }),
    );
    expect(repo.save(sample())).toEqual({ ok: false, reason: 'quota' });
  });

  it('adota ciclo órfão', () => {
    localStorage.setItem(STORAGE_KEY, encodeEnvelope({ ...sample(), cleanings: [] }, 1));
    const result = repository().load();
    expect(result.status === 'ok' && result.data.cleanings[0]?.name).toBe('Limpeza 1');
  });
});

describe('migrações', () => {
  it('aplica os passos em sequência', () => {
    const steps = { 1: (d: unknown) => `${d}-v2`, 2: (d: unknown) => `${d}-v3` };
    expect(migrate('v1', 1, steps, 3)).toBe('v1-v2-v3');
    expect(migrate('v3', 3, steps, 3)).toBe('v3');
    expect(() => migrate('v1', 1, {}, 2)).toThrow();
  });
});

describe('backup', () => {
  const codec = createBackupCodec(deps);

  it('exporta e reimporta sem diferença', () => {
    expect(codec.parse(codec.serialize(sample(), 1))).toEqual(sample());
  });

  it.each(['', 'abc', '[]', '{}', '3', '{"schemaVersion":9,"data":{}}', '{"jobs":5}'])(
    'recusa %j',
    (text) => {
      expect(codec.parse(text)).toBeNull();
    },
  );

  it('importa o formato antigo', () => {
    const legacy = {
      cfg: {
        bic: { price: '40', size: '2', unit: 'kg' },
        down: { price: '31', size: '1', unit: 'L' },
        up: { price: '35', size: '', unit: 'kg' },
        clo: { price: '180', size: '10', unit: 'kg' },
        cla: { price: '28', size: '1', unit: 'L' },
      },
      jobs: [{ id: 'l1', n: 1, name: 'Exemplo', at: 1798488496580, closed: null }],
      cycles: [
        {
          id: 'c1',
          job: 'l1',
          n: 1,
          name: 'Pré Decantação',
          at: 1798488496580,
          phType: '',
          bic: { q: '660', u: 'g' },
          ph: { q: '' },
          clo: { q: '247,5', u: 'g' },
          cla: { q: '0', u: 'ml' },
          mao: { q: '' },
          frozen: null,
        },
      ],
    };
    const data = codec.parse(JSON.stringify(legacy));
    expect(data?.products).toEqual(testCatalog());
    expect(data?.cleanings).toEqual([
      { id: 'l1', number: 1, name: 'Exemplo', createdAt: 1798488496580, closedAt: null },
    ]);
    expect(data?.cycles[0]).toMatchObject({
      cleaningId: 'l1',
      phProduct: null,
      entries: { bicarbonate: { quantity: '660', unit: 'g' }, ph: { quantity: '', unit: null } },
      priceSnapshot: null,
    });
  });

  it('completa campos ausentes do formato antigo', () => {
    const data = codec.parse('{"cycles":[{"phType":"up","frozen":{}}]}');
    expect(data?.products).toEqual(emptyCatalog());
    expect(data?.cleanings[0]?.name).toBe('Limpeza 1');
    expect(data?.cycles[0]).toMatchObject({
      name: 'Ciclo 1',
      phProduct: 'phIncreaser',
      createdAt: 5000,
      priceSnapshot: emptyCatalog(),
    });
  });
});

describe('migração v1 -> v2', () => {
  it('mantém o que já estava salvo', () => {
    const old = sample();
    const cycles = old.cycles.map((cycle) => ({ ...cycle, extras: undefined }));
    const data = { products: old.products, cleanings: old.cleanings, cycles };
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, savedAt: 1, data }));
    expect(repository().load()).toEqual({ status: 'ok', data: sample() });
  });
});
