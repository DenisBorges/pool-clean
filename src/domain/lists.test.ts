import { describe, expect, it } from 'vitest';
import { cycleA, cycleB, testCatalog, testCleaning, testCycle } from '../test/domainFixtures';
import { listCleanings, normalizeSearch, searchCleanings } from './cleaningList';
import {
  createCleaning,
  hasAnyInput,
  nextCleaningNumber,
  nextCycleNumber,
  normalizeData,
  sortCycles,
} from './factories';
import { displayName, emptyCatalog, unitsOfFamily } from './products';
import { cleaningSummary, cycleSummary } from './summaryText';

const money = (value: number) => `R$ ${value.toFixed(2).replace('.', ',')}`;
const catalog = testCatalog();

describe('resumo (seção 5.6)', () => {
  it('descreve um ciclo só com linhas de custo', () => {
    expect(cycleSummary(cycleA(), catalog, money)).toBe(
      'Pré Decantação\nBicarbonato de sódio (660 g): R$ 13,20\nCloro (247,5 g): R$ 4,46\nTotal: R$ 17,66',
    );
  });

  it('nomeia o pH e não põe parênteses na mão de obra', () => {
    const cycle = testCycle({
      name: ' ',
      phProduct: 'phReducer',
      entries: { ph: ['250', 'ml'] },
      labor: '150',
    });
    expect(cycleSummary(cycle, catalog, money)).toBe(
      'Sem nome\nRedutor de pH (250 ml): R$ 7,75\nMão de obra: R$ 150,00\nTotal: R$ 157,75',
    );
  });

  it('descreve a limpeza inteira', () => {
    const text = cleaningSummary(testCleaning(), [cycleA(), cycleB()], catalog, money);
    expect(text.startsWith('Limpeza 1\n\nPré Decantação\n')).toBe(true);
    expect(text.endsWith('Total: R$ 14,00\n\nTotal da limpeza: R$ 31,66')).toBe(true);
  });
});

describe('histórico', () => {
  const cleaning = (id: string, createdAt: number, closedAt: number | null, name = id) => ({
    ...createCleaning({ id, number: 1, now: createdAt }),
    name,
    closedAt,
  });
  const data = {
    products: catalog,
    customProducts: [],
    cleanings: [
      cleaning('closedOld', 1, 10),
      cleaning('openOld', 2, null, 'Casa do João'),
      cleaning('closedNew', 3, 20),
      cleaning('openNew', 4, null),
    ],
    cycles: [{ ...cycleA(), cleaningId: 'openOld' }],
  };

  it('ordena abertas antes e encerradas pela data de encerramento', () => {
    const items = listCleanings(data);
    expect(items.map((item) => item.cleaning.id)).toEqual([
      'openNew',
      'openOld',
      'closedNew',
      'closedOld',
    ]);
    expect(items[1]).toMatchObject({ cycleCount: 1, totals: { total: 17.66 } });
  });

  it('busca por nome ou data sem maiúsculas nem acentos', () => {
    const items = listCleanings(data);
    const date = (epoch: number) => `dia-${epoch}`;
    expect(searchCleanings(items, 'joao', date)).toHaveLength(1);
    expect(searchCleanings(items, 'DIA-20', date)).toHaveLength(1);
    expect(searchCleanings(items, '  ', date)).toHaveLength(4);
    expect(searchCleanings(items, 'nada', date)).toHaveLength(0);
    expect(normalizeSearch(' ÁÇãO ')).toBe('acao');
  });
});

describe('criação e invariantes (seção 4.4)', () => {
  it('numera pelo maior existente', () => {
    expect(nextCleaningNumber([])).toBe(1);
    expect(nextCleaningNumber([testCleaning(7)])).toBe(8);
    expect(nextCycleNumber([cycleA(), cycleB()], 'l1')).toBe(3);
    expect(nextCycleNumber([cycleA()], 'outra')).toBe(1);
  });

  it('ordena por data e depois por número', () => {
    const later = testCycle({ id: 'x', number: 1, createdAt: 2000 });
    expect(sortCycles([cycleB(), later, cycleA()]).map((c) => c.id)).toEqual(['a', 'x', 'b']);
  });

  it('detecta se algo foi preenchido', () => {
    expect(hasAnyInput([testCycle()])).toBe(false);
    expect(hasAnyInput([testCycle({ labor: '1' })])).toBe(true);
    expect(hasAnyInput([cycleB()])).toBe(true);
  });

  it('adota ciclos órfãos e dá um ciclo à limpeza vazia', () => {
    let next = 0;
    const result = normalizeData(
      {
        products: emptyCatalog(),
        customProducts: [],
        cleanings: [testCleaning(3)],
        cycles: [
          testCycle({ id: 'o1', cleaningId: 'sumiu', createdAt: 500 }),
          testCycle({ id: 'o2', cleaningId: 'sumiu', createdAt: 600 }),
        ],
      },
      () => `novo${(next += 1)}`,
    );
    expect(result.cleanings[1]).toMatchObject({ name: 'Limpeza 4', createdAt: 500 });
    expect(result.cycles.filter((c) => c.cleaningId === 'novo1')).toHaveLength(2);
    expect(result.cycles.filter((c) => c.cleaningId === 'l1')).toHaveLength(1);
  });

  it('mostra nomes vazios e unidades da família', () => {
    expect(displayName('  ')).toBe('Sem nome');
    expect(unitsOfFamily('mass')).toEqual(['kg', 'g']);
  });
});
