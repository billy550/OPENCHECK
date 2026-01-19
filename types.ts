export interface ChequeRecord {
  id: string;
  payee: string;
  amount: number;
  date: string;
  currency: 'HKD' | 'USD' | 'RMB';
  payeeZH?: string;
  payeeEN?: string;
}

export interface ChequeState {
  payee: string;
  amount: string; // Keep as string for input handling
  date: string;
  isCrossed: boolean;
  isBearer: boolean;
  language: 'ZH' | 'EN';
  payeeZH?: string;
  payeeEN?: string;
}

export enum CurrencyLabel {
  HKD = 'HK Dollars',
  USD = 'US Dollars',
  RMB = 'Renminbi',
}