// Interface object transaksi is exportable to other files
export interface TransactionProduct{
    id: string;
    name: string;
    brand: string;
    net: string;
    buyPrice: number;
    sellPrice: number;
    // profit = keuntungan per unit (jual - beli)
    profit: number;
}

// detail setiap item dalam transaksi
export interface TransactionItem {
    product: TransactionProduct;
    qty: number;
    subtotal: number;
}

// struktur utama transaksi dalam Nested JSON
export interface Transaction{
    id: string;
    // date = waktu transaksi dari server (WIB)
    date: string;
    item: TransactionItem[];
    total: number;
}