import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Transaksi } from '../../services/transaksi';
import { Transaction, TransactionItem } from '../../models/transaction';
import { OfflineSync } from '../../services/offline-sync';

@Component({
  selector: 'app-transaksi-detail',
  templateUrl: './transaksi-detail.page.html',
  styleUrls: ['./transaksi-detail.page.scss'],
  standalone: false,
})
// Halaman detail/struk satu transaksi (online atau offline)
export class TransaksiDetailPage implements OnInit {

  idTransaksi: string = '';
  transaction: Transaction | null = null;
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private transaksi: Transaksi,
    private cdr: ChangeDetectorRef,
    private offlineSync: OfflineSync,
  ) { }

  ngOnInit() {
    // Ambil id transaksi dari URL, lalu muat detailnya
    this.route.params.subscribe(params => {
      this.idTransaksi = params['id'] || '';
      if (this.idTransaksi) {
        this.loadDetail(this.idTransaksi);
      }
    });
  }

  // Muat detail: id PENDING- dari IndexedDB, selain itu dari API
  loadDetail(id: string) {
    this.isLoading = true;
    this.errorMessage = '';
    this.transaction = null;
    this.cdr.markForCheck();

    if (id.startsWith('PENDING-')) {
      this.loadPendingDetail(id);
      return;
    }

    this.transaksi.getTransactionDetail(id).subscribe({
      next: (data: any) => {
        this.isLoading = false;
        if (data && data.result === 'error') {
          this.errorMessage = data.message || 'Transaksi tidak ditemukan.';
        } else {
          this.transaction = data;
        }
        this.cdr.detectChanges();
      },
      // Server gagal: coba cari di transaksi offline
      error: () => {
        this.loadPendingDetail(id, true);
      }
    });
  }

  // Cari transaksi tertunda di IndexedDB lalu ubah ke bentuk Transaction
  loadPendingDetail(id: string, showServerErrorIfMissing: boolean = false) {
    this.offlineSync.getPendingTransactions().then((pendingList) => {
      const matched = pendingList.find((p, index) => {
        const generatedId = `PENDING-${p.id ?? index + 1}`;
        return generatedId === id || String(p.id) === id;
      });

      this.isLoading = false;

      if (matched) {
        // Hitung ulang subtotal tiap item dari harga jual x qty
        const items: TransactionItem[] = (matched.rawItems || []).map((c: any) => {
          const qty = Number(c.qty || 0);
          const sellPrice = Number(c.product?.sellPrice || 0);
          return {
            product: {
              ...c.product,
              id: String(c.product?.id ?? ''),
              profit: Number(c.product?.profit ?? 0),
            },
            qty,
            subtotal: sellPrice * qty,
          };
        });

        this.transaction = {
          id: matched.id !== undefined ? `PENDING-${matched.id}` : id,
          date: matched.date,
          total: Number(matched.total || 0),
          item: items,
        };
        this.errorMessage = '';
      } else {
        this.errorMessage = showServerErrorIfMissing
          ? 'Gagal memuat detail transaksi dari server.'
          : 'Detail transaksi offline tidak ditemukan.';
      }

      this.cdr.detectChanges();
    }).catch(() => {
      this.isLoading = false;
      this.errorMessage = 'Gagal memuat detail transaksi dari server.';
      this.cdr.detectChanges();
    });
  }

  // Format tanggal ISO ke zona waktu WIB
  formatDate(isoDate: string): string {
    return this.transaksi.formatDateWIB(isoDate);
  }

  // Total keuntungan transaksi, dihitung di service Transaksi
  getGrandProfit(t: Transaction): number {
    return this.transaksi.getGrandProfit(t);
  }
}