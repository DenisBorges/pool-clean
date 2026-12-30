export type ProductId = 'bicarbonate' | 'phReducer' | 'phIncreaser' | 'chlorine' | 'clarifier';
export type PhProductId = 'phReducer' | 'phIncreaser';
export type Unit = 'kg' | 'g' | 'L' | 'ml';

/** Linhas do formulário do ciclo, nesta ordem */
export type EntryId = 'bicarbonate' | 'ph' | 'chlorine' | 'clarifier';
export type LineId = EntryId | 'labor' | (string & {});

/** Itens somados no card de total */
export type ItemId = ProductId | 'labor' | (string & {});

/** price e size guardam o texto digitado, ex.: "1,5" */
export interface ProductPackage {
  price: string;
  size: string;
  unit: Unit;
}
/** Os cinco fixos mais os criados pela pessoa, pelo id. */
export type ProductCatalog = Record<ProductId, ProductPackage> & Record<string, ProductPackage>;

/** Produto criado pela pessoa. Preço e embalagem ficam no catálogo. */
export interface CustomProduct {
  id: string;
  name: string;
  /** removido do cadastro, mas mantido porque algum ciclo o usou */
  archived: boolean;
}

/** unit nulo = ainda não escolhida */
export interface Entry {
  quantity: string;
  unit: Unit | null;
}

export interface Cycle {
  id: string;
  cleaningId: string;
  number: number;
  name: string;
  /** epoch em ms */
  createdAt: number;
  /** null = "Não usei" */
  phProduct: PhProductId | null;
  entries: Record<EntryId, Entry>;
  /** lançamentos dos produtos criados pela pessoa, pelo id */
  extras: Record<string, Entry>;
  /** texto digitado, em reais */
  labor: string;
  /** null = usa os preços atuais */
  priceSnapshot: ProductCatalog | null;
}

export interface Cleaning {
  id: string;
  number: number;
  name: string;
  createdAt: number;
  closedAt: number | null;
}

export interface AppData {
  products: ProductCatalog;
  customProducts: CustomProduct[];
  cleanings: Cleaning[];
  cycles: Cycle[];
}
