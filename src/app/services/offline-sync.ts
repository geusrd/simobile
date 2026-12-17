import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import Dexie, { Table } from 'dexie';
import { environment } from '../../environments/environment';
import { Product } from '../models/product';
import { ApiResult } from '../models/api-response';
import { CartItem } from '../models/cart-item';

// Bentuk data transaksi yang menunggu dikirim saat offline
export interface PendingTransaction {
  id?: number;
  date: string;
  total: number;
  items: { productId: string | number; qty: number }[];
  rawItems: CartItem[];
}

// Database lokal IndexedDB (lewat Dexie) untuk mode offline
class SimobileDb extends Dexie {
  products!: Table<Product, number>;
  pendingTransactions!: Table<PendingTransaction, number>;

  constructor() {
    super('SimobileOfflineDb');
    // Daftar tabel dan index di IndexedDB
    this.version(1).stores({
      products: 'id, name, category',
      pendingTransactions: '++id, date',
    });
  }
}

@Injectable({
  providedIn: 'root',
})
// Service mode offline: cache produk dan antrian transaksi
export class OfflineSync {
  private db = new SimobileDb();
  private isSyncing = false;

  constructor(private http: HttpClient) {
    // Saat internet kembali: refresh produk dan kirim antrian transaksi
    window.addEventListener('online', () => {
      this.getProducts();
      this.syncPendingTransactions();
    });

    if (navigator.onLine) {
      this.syncPendingTransactions();
    }
  }

  // Ambil produk dari server, kalau offline/gagal pakai cache IndexedDB
  getProducts(): Promise<Product[]> {
    if (!navigator.onLine) {
      return this.db.products.toArray();
    }

    return new Promise((resolve) => {
      this.http.get<ApiResult>(`${environment.apiUrl}products_get.php`).subscribe({
        next: async (res: any) => {
          const list: Product[] = Array.isArray(res) ? res : (res?.data || []);
          // Ganti cache lama dengan data produk terbaru
          await this.db.products.clear();
          await this.db.products.bulkPut(list);
          resolve(list);
        },
        error: async () => {
          const cached = await this.db.products.toArray();
          resolve(cached);
        },
      });
    });
  }

  // Simpan transaksi ke antrian IndexedDB saat tidak ada internet
  async saveOfflineTransaction(cartItems: CartItem[], total: number): Promise<number> {
    const payloadItems = cartItems.map(c => ({
      productId: c.product.id,
      qty: c.qty,
    }));

    return this.db.pendingTransactions.add({
      date: new Date().toISOString(),
      total: Number(total || 0),
      items: payloadItems,
      rawItems: cartItems,
    });
  }

  getPendingTransactions(): Promise<PendingTransaction[]> {
    return this.db.pendingTransactions.orderBy('id').toArray();
  }

  // Kirim antrian transaksi ke server satu per satu, urut id
  async syncPendingTransactions(): Promise<number> {
    // Cegah sync dobel atau sync saat offline
    if (this.isSyncing || !navigator.onLine) {
      return 0;
    }

    this.isSyncing = true;
    let syncedCount = 0;

    try {
      const pending = await this.db.pendingTransactions.orderBy('id').toArray();
      const headers = new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });

      for (const tx of pending) {
        const body = new URLSearchParams();
        body.set('items', JSON.stringify(tx.items));

        try {
          const res = await this.http
            .post<ApiResult>(`${environment.apiUrl}transactions_add.php`, body.toString(), { headers })
            .toPromise();

          // keep the transaction queued unless the server confirms it was saved
          if (res?.result !== 'success') {
            break;
          }

          if (tx.id !== undefined) {
            await this.db.pendingTransactions.delete(tx.id);
          }
          syncedCount++;
          // Gagal kirim: berhenti, sisa antrian dicoba lagi nanti
        } catch {
          break;
        }
      }
    } finally {
      this.isSyncing = false;
    }

    return syncedCount;
  }
}