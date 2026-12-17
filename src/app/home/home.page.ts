import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Transaksi } from '../services/transaksi';
import { Profil } from '../services/profil';
import { Transaction } from '../models/transaction';
import { AnimationController } from '@ionic/angular';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
// Halaman dashboard: ringkasan penjualan hari ini
export class HomePage implements OnInit {

  storeName: string = 'Toko Makmur Jaya';
  todayLabel: string = '';

  totalPenjualan: number = 0;
  estimasiUntung: number = 0;
  jumlahTransaksi: number = 0;
  barangTerjual: number = 0;
  produkTerlarisNama: string = '-';
  produkTerlarisDetail: string = 'Belum ada penjualan hari ini';

  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private transaksiService: Transaksi,
    private profilService: Profil,
    private cdr: ChangeDetectorRef,
    private animationController: AnimationController
  ) { }

  // Muat data dashboard saat halaman pertama dibuat
  ngOnInit() {
    this.loadDashboard();
  }

  // Refresh tiap halaman dibuka > transaksibaru dikonfirmasi langsung masuk laporan.
  // detectChanges() memaksa render walau navigasi pemicunya berasal dari
  // luar Angular zone (mis. handler alert konfirmasi keranjang).
  ionViewWillEnter() {
    this.loadDashboard();
  }

  // Jalankan animasi setelah halaman tampil
  ionViewDidEnter() {
    this.zoomContainer();
    this.fadeText();
  }

  // Animasi zoom-in untuk elemen ber-class .zoom
  zoomContainer() {
    const containerElements = document.querySelectorAll('.zoom');
    const animation = this.animationController.create();

    containerElements.forEach(element => {
      animation.addElement(element);
    });

    animation
      .duration(750)
      .iterations(1)
      .keyframes([
        { offset: 0, transform: 'scale(0)', opacity: '0' },
        { offset: 1, transform: 'scale(1)', opacity: '1' }
      ]);
    animation.play();
  }

  // Animasi fade-in untuk teks ber-class .fade
  fadeText() {
    const textElements = document.querySelectorAll('.fade');
    const animation = this.animationController.create();

    textElements.forEach(text => {
      animation.addElement(text);
    });

    animation
    .duration(1000)
    .delay(800)
    .iterations(1)
    .keyframes([
      { offset: 0, opacity: '0' },
      { offset: 1, opacity: '1' }
    ]);
    animation.play();
  }

  // Hitung ringkasan penjualan hari ini dari riwayat transaksi
  loadDashboard() {
    // Nama toko dari object user yang dipakai dipakai idx Page Profil).
    const activeUser = this.profilService.profiles?.[0];
    if (activeUser?.storeName) {
      this.storeName = activeUser.storeName;
    }

    // Tanggal hari ini (locale id-ID).
    const now = new Date();
    this.todayLabel = now.toLocaleDateString('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    const todayWibKey = this.transaksiService.getDateKeyWIB(now);

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    // Ambil semua transaksi dari server, lalu saring yang hari ini
    this.transaksiService.getHistory().subscribe({
      next: (allTransactions: Transaction[]) => {
        const list = Array.isArray(allTransactions) ? allTransactions : [];
        const todayTrx = list.filter(t => this.transaksiService.getDateKeyWIB(t.date) === todayWibKey);

        this.jumlahTransaksi = todayTrx.length;
        this.totalPenjualan = todayTrx.reduce((sum, t) => sum + Number(t.total || 0), 0);

        // Jumlahkan qty & untung, sekaligus hitung qty per produk
        let qtyTotal = 0;
        let profitTotal = 0;
        const qtyByProduct = new Map<string, { name: string; qty: number }>();

        for (const trx of todayTrx) {
          for (const item of (trx.item || [])) {
            const idKey = item.product?.id || item.product?.name || 'unknown';
            const name = item.product?.name || 'Produk';
            const qty = Number(item.qty || 0);
            const profitPerUnit = Number(item.product?.profit ?? (Number(item.product?.sellPrice || 0) - Number(item.product?.buyPrice || 0)));

            qtyTotal += qty;
            profitTotal += profitPerUnit * qty;

            const prev = qtyByProduct.get(idKey);
            qtyByProduct.set(idKey, { name, qty: (prev?.qty || 0) + qty });
          }
        }

        this.barangTerjual = qtyTotal;
        this.estimasiUntung = profitTotal;

        // Cari produk dengan qty terjual terbanyak
        let topName = '-';
        let topQty = 0;
        let hasTop = false;
        for (const v of qtyByProduct.values()) {
          if (!hasTop || v.qty > topQty) {
            topName = v.name;
            topQty = v.qty;
            hasTop = true;
          }
        }

        if (hasTop) {
          this.produkTerlarisNama = topName;
          this.produkTerlarisDetail = `${topQty} pcs terjual hari ini`;
        } else {
          this.produkTerlarisNama = '-';
          this.produkTerlarisDetail = 'Belum ada penjualan hari ini';
        }

        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Gagal memuat data dashboard dari server.';
        this.cdr.detectChanges();
      }
    });
  }

  // Format angka jadi Rupiah, contoh: Rp. 10.000
  formatPrice(price: number) {
    return 'Rp. ' + (price ? Number(price).toLocaleString('id-ID') : '0');
  }
}
