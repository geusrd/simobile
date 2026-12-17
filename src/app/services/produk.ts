import { Service, inject } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../environments/environment';
import { Product } from '../models/product';
import { Category } from '../models/category';
import { ApiResult } from '../models/api-response';

@Service()
// Service data produk & kategori, komunikasi dengan endpoint PHP
export class Produk {

    private readonly http = inject(HttpClient);

    defaultImage = "assets/image/default.png";

    // Cache lokal kategori dan produk hasil load dari server
    categories: Category[] = [];
    products: Product[] = [];

    // GET daftar kategori dari categories.php
    loadCategories(): Observable<ApiResult> {
        return this.http.get<ApiResult>(environment.apiUrl + "categories.php");
    }

    // GET semua produk dari products_get.php
    loadProducts(): Observable<ApiResult> {
        return this.http.get<ApiResult>(environment.apiUrl + "products_get.php");
    }

    // Filter produk di cache berdasarkan nama (pencarian)
    getProducts(keyword = ""): any[] {
        return this.products.filter(product =>
            product.name.toLowerCase().includes(keyword.toLowerCase())
        );
    }

    // Gabungkan base URL API dengan path gambar
    getImageURL(path: string) {
        return environment.apiUrl + path;
    }

    // Upload gambar produk (base64) ke image_upload.php
    uploadImage(p_id: number, p_name: string, p_base64: string): Observable<ApiResult> {
        const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
        const body = new URLSearchParams();
        body.set('name', p_id.toString() + p_name);
        body.set('base64', p_base64.toString());
        const urlEncodedData = body.toString();

        return this.http.post<ApiResult>(environment.apiUrl + "image_upload.php", urlEncodedData, { headers });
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

    // Kirim data produk yang diedit ke products_update.php
    updateProduct(product: Product): Observable<ApiResult> {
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

        // Produk tidak ada di cache: kembalikan error tanpa request
        return of({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }

    // Hapus produk lewat products_delete.php
    deleteProduct(product: Product): Observable<ApiResult> {
        const index = this.products.findIndex(p => p.id === product.id);
        if (index !== -1) {
            const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
            const body = new URLSearchParams();
            body.set('id', product.id.toString());
            const urlEncodedData = body.toString();

            return this.http.post<ApiResult>(environment.apiUrl + "products_delete.php", urlEncodedData, { headers });
        }

        return of({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }

    // Alias pencarian produk berdasarkan nama
    searchProductByName(keyword: string) {
        return this.getProducts(keyword);
    }

    // Cari produk di cache berdasarkan id, null kalau tidak ada
    searchProductByID(id: number): any {
        const index = this.products.findIndex(p => p.id === id);
        return this.products[index] || null;
    }

    // Ubah id kategori jadi nama kategori
    getCategoryName(id: string): string {
        const index = this.categories.findIndex(c => c.id === id);
        return this.categories[index]?.name || "";
    }

    // Ubah nama kategori jadi id kategori
    getCategoryIDByName(name: string): string {
        const index = this.categories.findIndex(c => c.name === name);
        return this.categories[index]?.id || "";
    }

    // can add or subtract, for subtract use negative amount
    updateStock(product: Product, quantity: number): Observable<ApiResult> {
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

        return of({
            result: "error",
            message: "produk tidak ditemukan."
        });
    }
}
