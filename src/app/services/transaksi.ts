import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Transaction, TransactionItem } from '../models/transaction';
import { ApiResult } from '../models/api-response';
import { CartItem } from '../models/cart-item';

@Injectable({
  providedIn: 'root'
})
// Service transaksi: riwayat, detail, checkout, dan format tanggal
export class Transaksi {

  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) { }

  // Samakan format data transaksi dari server ke model Transaction
  private mapRawTransaction(raw: any): Transaction {
    const rawItems = Array.isArray(raw.items) ? raw.items : (Array.isArray(raw.item) ? raw.item : []);
    const mappedItems: TransactionItem[] = rawItems.map((it: any) => {
      // Format 1: item punya objek product lengkap
      if (it.product) {
        return {
          product: {
            id: String(it.product.id ?? ''),
            name: String(it.product.name ?? ''),
            brand: String(it.product.brand ?? ''),
            net: String(it.product.net ?? ''),
            buyPrice: Number(it.product.buyPrice ?? 0),
            sellPrice: Number(it.product.sellPrice ?? 0),
            profit: Number(it.product.profit ?? 0)
          },
          qty: Number(it.qty ?? 0),
          subtotal: Number(it.subtotal ?? 0)
        };
      }
      // Format 2: data produk langsung di item (field datar)
      return {
        product: {
          id: String(it.productId ?? it.productid ?? it.product_id ?? ''),
          name: String(it.name ?? ''),
          brand: String(it.brand ?? ''),
          net: String(it.net ?? ''),
          buyPrice: Number(it.buyPrice ?? 0),
          sellPrice: Number(it.sellPrice ?? 0),
          profit: Number(it.profit ?? 0)
        },
        qty: Number(it.qty ?? 0),
        subtotal: Number(it.subtotal ?? 0)
      };
    });

    return {
      id: String(raw.id ?? ''),
      date: String(raw.date ?? ''),
      total: Number(raw.total ?? 0),
      item: mappedItems
    };
  }

  // GET ke transactions_get.php n error handling nya
  getHistory(): Observable<Transaction[]> {
    return this.http.get<any>(this.baseUrl + 'transactions_get.php').pipe(
      map(res => {
        if (res && res.result === 'error') {
          throw new Error(res.message || 'Gagal mengambil data transaksi.');
        }
        const rows = Array.isArray(res) ? res : (Array.isArray(res?.data) ? res.data : []);
        return rows
          .map((r: any) => this.mapRawTransaction(r))
          .sort((a: Transaction, b: Transaction) => Number(b.id) - Number(a.id));
      })
    );
  }

  // GET ke transactions_detail.php n error handling nya
  getTransactionDetail(id: string): Observable<Transaction> {
    const cleanId = id.toString().replace('#', '');
    return this.http.get<any>(this.baseUrl + 'transactions_detail.php?id=' + cleanId).pipe(
      map(res => {
        if (res && res.result === 'error') {
          throw new Error(res.message || 'Transaksi tidak ditemukan.');
        }
        const raw = res?.data ? (Array.isArray(res.data) ? res.data[0] : res.data) : res;
        if (!raw || !raw.id) {
          throw new Error('Transaksi tidak ditemukan.');
        }
        return this.mapRawTransaction(raw);
      })
    );
  }

  // POST ke transactions_add.php 
  checkout(cartItems: CartItem[]): Observable<ApiResult> {
    const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
    const body = new URLSearchParams();

    const payload = cartItems.map(c => ({
      productId: c.product.id,
      qty: c.qty
    }));

    body.set('items', JSON.stringify(payload));
    const urlEncodedData = body.toString();

    return this.http.post<ApiResult>(
      this.baseUrl + 'transactions_add.php',
      urlEncodedData,
      { headers }
    );
  }

  //itung profit total saat ada transaksi
  getGrandProfit(transaction: Transaction): number {
    if (!transaction || !transaction.item) return 0;
    let grandProfit = 0;
    transaction.item.forEach(item => {
      const product: any = item.product || {};
      const qty = Number(item.qty || 0);
      // Pakai profit dari server, kalau 0 hitung jual - beli
      const rawProfit = Number(product.profit ?? 0);
      const computedProfit =
        rawProfit !== 0
          ? rawProfit
          : (Number(product.sellPrice ?? 0) - Number(product.buyPrice ?? 0));
      grandProfit += computedProfit * qty;
    });
    return grandProfit;
  }



  //Ngatur masalah format waktu
  private parseDateWIB(dateStr: string): Date | null {
    if (!dateStr) return null;
    const normalized = dateStr.includes('T')
      ? dateStr
      : dateStr.replace(' ', 'T') + '+07:00';
    const d = new Date(normalized);
    return isNaN(d.getTime()) ? null : d;
  }

  // Format tanggal jadi teks Indonesia zona WIB, mis. "17 Desember 2026, 10:00"
  formatDateWIB(dateStr: string): string {
    const d = this.parseDateWIB(dateStr);
    if (!d) return dateStr || '-';
    const tanggal = d.toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const jam = d.toLocaleTimeString('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit'
    });
    return `${tanggal}, ${jam}`;
  }

  // Kunci tanggal YYYY-MM-DD (WIB) untuk kelompokkan transaksi per hari
  getDateKeyWIB(dateInput: Date | string): string {
    const d = typeof dateInput === 'string' ? this.parseDateWIB(dateInput) : dateInput;
    if (!d || isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' });
  }
}