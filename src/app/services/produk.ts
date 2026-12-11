import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models/product';
import { Category } from '../models/category';
import { ApiResult } from '../models/api-response';

@Service()
export class Produk {

    private readonly http = inject(HttpClient);

    defaultImage = "assets/image/default.png";

    categories: Category[] = [];
    products: Product[] = [];

    loadProducts(): Observable<ApiResult> {
        return this.http.get<ApiResult>(environment.apiUrl + "products_get.php");
    }

    getProducts(keyword = ""): any[] {
        return this.products.filter(product =>
            product.name.toLowerCase().includes(keyword.toLowerCase())
        );
    }

    // based on produk form layout
    addProduct(p_cat: string, p_name: string, p_url: string, p_net: string, p_brand: string, p_desc: string, p_stock: number, p_bprice: number, p_sprice: number):
    Observable<ApiResult> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('name', p_name);
        body.set('url', p_url);
        body.set('net', p_net);
        body.set('desc', p_desc);
        body.set('cat', p_cat);
        body.set('brand', p_brand);
        body.set('stock', p_stock.toString());
        body.set('buyPrice', p_bprice.toString());
        body.set('sellPrice', p_sprice.toString());
        const urlEncodedData = body.toString();

        return this.http.post<ApiResult>(environment.apiUrl + "products_add.php", urlEncodedData, { headers });
    }

    updateProduct(p_id: string, p_cat: string, p_name: string, p_url: string, p_net: string, p_brand: string, p_desc: string, p_stock: number, p_bprice: number, p_sprice: number):
    Observable<ApiResult> | ApiResult {
        const index = this.products.findIndex(p => p.id === p_id);
        if (index !== -1) {
            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', p_id.toString());
            body.set('name', p_name);
            body.set('url', p_url);
            body.set('net', p_net);
            body.set('desc', p_desc);
            body.set('cat', p_cat);
            body.set('brand', p_brand);
            body.set('stock', p_stock.toString());
            body.set('buyPrice', p_bprice.toString());
            body.set('sellPrice', p_sprice.toString());
            const urlEncodedData = body.toString();

            return this.http.post<ApiResult>(environment.apiUrl + "products_update.php", urlEncodedData, { headers });
        }

        return ({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }

    searchProductByName(keyword: string) {
        const result = [];
        let count = 0;
        let max = 10;

        for (let i = 0; i < this.products.length; i++) {
            if (this.products[i].name.toLowerCase().includes(keyword.toLowerCase().trim())) {
                if (count < max) {
                    result.push(this.products[i]);
                    count++;
                } else break;
            }
        }

        return result;
    }

    searchProductByID(id: string): any {
        const index = this.products.findIndex(p => p.id === id);
        return this.products[index] || null;
    }

    getCategoryName(id: string): string {
        const index = this.categories.findIndex(c => c.id === id);
        return this.categories[index]?.name || "";
    }

    getCategoryIDByName(name: string): string {
        const index = this.categories.findIndex(c => c.name === name);
        return this.categories[index]?.id || "";
    }

    updateStock(id: string, quantity: number) { // can add or subtract, for subtract use negative amount
        let product = this.searchProductByID(id);

        if (product !== null) {
            product.stock += quantity;
        }
    }
}
