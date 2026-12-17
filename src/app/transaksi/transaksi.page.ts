import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Transaksi } from '../services/transaksi';
import { Transaction } from '../models/transaction';
import { AnimationController } from '@ionic/angular';
import { OfflineSync } from '../services/offline-sync';

@Component({
  selector: 'app-transaksi',
  templateUrl: './transaksi.page.html',
  styleUrls: ['./transaksi.page.scss'],
  standalone: false,
})
// Halaman riwayat transaksi (data server + transaksi offline tertunda)
export class TransaksiPage implements OnInit {

  history: Transaction[] = [];
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private transaksi: Transaksi,
    private cdr: ChangeDetectorRef,
    private animationController: AnimationController,
    private offlineSync: OfflineSync,
  ) { }

  // Muat riwayat saat halaman pertama dibuat
  ngOnInit() {
    this.refresh();
  }

  // Muat ulang setiap kali tab Riwayat dibuka
  ionViewWillEnter() {
    this.refresh();
  }

  // Jalankan animasi setelah halaman tampil
  ionViewDidEnter() {
    this.slideItem();
  }

  // Format tanggal ISO ke zona waktu WIB
  formatDate(isoDate: string): string {
    return this.transaksi.formatDateWIB(isoDate);
  }

  // Animasi slide-in untuk semua item dengan class .slide
  slideItem() {
    const items = document.querySelectorAll('.slide');
    const animation = this.animationController.create();

    items.forEach(item => {
      animation.addElement(item);
    });

    animation
      .duration(500)
      .iterations(1)
      .keyframes([
        { offset: 0, transform: 'translateY(-30px)', opacity: 0 },
        { offset: 1, transform: 'translateY(0px)', opacity: 1 },
      ]);
    animation.play();
  }

  // Ambil riwayat: sinkron offline dulu, lalu panggil API
  async refresh() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    // Jika online, kirim dulu transaksi offline yang tertunda ke server
    if (navigator.onLine) {
      await this.offlineSync.syncPendingTransactions();
    }

    // Ubah transaksi tertunda (IndexedDB) ke bentuk Transaction, id diberi awalan PENDING-
    const pending = await this.offlineSync.getPendingTransactions();
    const pendingAsTransactions: Transaction[] = pending.map((p, idx) => ({
      id: `PENDING-${p.id ?? idx + 1}`,
      date: p.date,
      total: p.total,
      item: (p.rawItems || []).map(c => ({
        product: {
          ...c.product,
          id: String(c.product?.id ?? ''),
          profit: Number((c.product as any)?.profit ?? 0),
        },
        qty: c.qty,
        subtotal: Number(c.product?.sellPrice || 0) * Number(c.qty || 0),
      })),
    }));

    this.transaksi.getHistory().subscribe({
      next: (data) => {
        this.history = Array.isArray(data) ? data : [];
        this.isLoading = false;
        this.cdr.detectChanges();
        this.slideItem();
      },
      // Gagal ke server: tampilkan transaksi offline sebagai cadangan
      error: () => {
        this.history = pendingAsTransactions;
        this.isLoading = false;
        //this.errorMessage = 'Gagal memuat riwayat transaksi dari server.';
        if (pendingAsTransactions.length > 0) {
          this.errorMessage = '';
        } else {
          this.errorMessage = 'Gagal memuat riwayat transaksi dari server.';
        }
        this.cdr.detectChanges();
      }
    });
  }
}
