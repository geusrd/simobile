// Interface object product is exportable to other files
export interface Product {
    id: number;
    name: string;
    // url = path gambar produk di server
    url: string;
    // net = isi bersih/ukuran, mis. "500 ml"
    net: string,
    description: string;
    // category = id kategori, bukan nama
    category: string;
    brand: string;
    stock: number;
    buyPrice: number;
    sellPrice: number;
}