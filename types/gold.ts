export interface GoldPrice {
  id: number;
  name: string;
  buy: number;
  sell: number;
}

export interface GoldPriceData {
  data: GoldPrice[];
  updatedAt: string;
}

export interface PriceChange {
  [key: number]: {
    buyChange: 'up' | 'down' | 'none';
    sellChange: 'up' | 'down' | 'none';
  };
}

export interface GoldPriceDocument {
  _id?: string;
  id: number;
  name: string;
  buy: number;
  sell: number;
  updatedAt: Date;
}

export interface ShopSettings {
  _id?: string;
  shopName: string;
  shopAddress: string;
  shopHotline: string;
  shopNameFontSize: number;
  shopAddressFontSize: number;
  shopHotlineFontSize: number;
}