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

    loadCategories(): Observable<ApiResult> {
        return this.http.get<ApiResult>(environment.apiUrl + "categories.php");
    }

    loadProducts(): Observable<ApiResult> {
        return this.http.get<ApiResult>(environment.apiUrl + "products_get.php");
    }

    getProducts(keyword = ""): any[] {
        return this.products.filter(product =>
            product.name.toLowerCase().includes(keyword.toLowerCase())
        );
    }

    getImageURL(name: string) {
        return environment.apiUrl + "images/" + name + ".png";
    }

    uploadImage(p_name: string, p_base64: string): Observable<ApiResult> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('name', p_name.toString());
        body.set('base64', p_base64.toString());
        const urlEncodedData = body.toString();

        return this.http.post<ApiResult>("https://ubaya.fun/hybrid/160424205/image_upload.php", urlEncodedData, { headers });
    }

    // based on produk form layout
    addProduct(product: Product): Observable<ApiResult> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('name', product.name);
        body.set('url', product.url);
        body.set('net', product.net);
        body.set('desc', product.description);
        body.set('cat', product.category);
        body.set('brand', product.brand);
        body.set('stock', product.stock.toString());
        body.set('buyPrice', product.buyPrice.toString());
        body.set('sellPrice', product.sellPrice.toString());
        const urlEncodedData = body.toString();

        return this.http.post<ApiResult>(environment.apiUrl + "products_add.php", urlEncodedData, { headers });
    }

    updateProduct(product: Product): Observable<ApiResult> | ApiResult {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', product.id.toString());
            body.set('name', product.name);
            body.set('url', product.url);
            body.set('net', product.net);
            body.set('desc', product.description);
            body.set('cat', product.category);
            body.set('brand', product.brand);
            body.set('stock', product.stock.toString());
            body.set('buyPrice', product.buyPrice.toString());
            body.set('sellPrice', product.sellPrice.toString());
            const urlEncodedData = body.toString();

            return this.http.post<ApiResult>(environment.apiUrl + "products_update.php", urlEncodedData, { headers });
        }

        return ({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }

    deleteProduct(product: Product): Observable<ApiResult> | ApiResult {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', product.id.toString());
            const urlEncodedData = body.toString();

            return this.http.post<ApiResult>(environment.apiUrl + "products_delete.php", urlEncodedData, { headers });
        }

        return ({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }

    searchProductByName(keyword: string) {
        return this.getProducts(keyword);
    }

    searchProductByID(id: number): any {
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

    // can add or subtract, for subtract use negative amount
    updateStock(product: Product, quantity: number): Observable<ApiResult> | ApiResult {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
            product.stock += quantity;

            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', product.id.toString());
            body.set('stock', product.stock.toString());
            const urlEncodedData = body.toString();

            return this.http.post<ApiResult>(environment.apiUrl + "products_update_stock.php", urlEncodedData, { headers });
        }

        return ({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }
}
