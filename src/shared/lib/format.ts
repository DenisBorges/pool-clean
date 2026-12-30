const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export const formatMoney = (value: number): string => currency.format(value);

export const formatDate = (epoch: number): string => new Date(epoch).toLocaleDateString('pt-BR');

export const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;
