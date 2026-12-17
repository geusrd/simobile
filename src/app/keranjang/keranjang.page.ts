import { Component, OnInit, ChangeDetectorRef, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { ToastController, AlertController } from '@ionic/angular';
import { Keranjang } from '../services/keranjang';
import { Produk } from '../services/produk';
import { OfflineSync } from '../services/offline-sync';

@Component({
  selector: 'app-keranjang',
  templateUrl: './keranjang.page.html',
  styleUrls: ['./keranjang.page.scss'],
  standalone: false
})

// Halaman keranjang: cari produk, atur jumlah, lalu checkout
export class KeranjangPage implements OnInit {

  // State pencarian & status proses checkout
  searchKeyword: string = '';
  searchResults: any[] = [];
  hasSearched: boolean = false;
  isSubmitting: boolean = false;

  constructor(
    public cartService: Keranjang,
    public produkService: Produk,
    private router: Router,
    private toastController: ToastController,
    private alertController: AlertController,
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private offlineSync: OfflineSync,
  ) { }

  // Kosong: inisialisasi dilakukan di ionViewWillEnter
  ngOnInit() { }

  // Binding reaktif - live search template selalu membaca referensi live dari Keranjang.
  get cartItems(): any[] {
    return this.cartService.getCart();
  }

  // Lifecycle dipanggil setiap kali tab Keranjang dibuka — reset state pencarian ke kondisi default
  // paksa change detection buat getter cartItems (referensi live service) langsung

  ionViewWillEnter() {
    this.resetPage();
    this.syncProductsFromServer();
    this.cdr.detectChanges();
  }

  //untuk sinkronisasi data produk terbaru dari server ke cart, terutama stok dan harga jual
  private syncProductsFromServer() {
    this.produkService.loadProducts().subscribe({
      next: (res: any) => {
        if (Array.isArray(res)) {
          this.produkService.products = res;
        } else if (res && Array.isArray(res.data)) {
          this.produkService.products = res.data;
        }
        //sinkronin stok trbaru server ke item yg disimpen di cart
        for (const item of this.cartService.cartItems) {
          const fresh = this.produkService.products.find(p => Number(p.id) === Number(item.product.id));
          if (fresh) {
            item.product.stock = fresh.stock; //stok
            item.product.sellPrice = fresh.sellPrice; //harga jual
            item.subtotal = item.qty * Number(fresh.sellPrice); //subtotal baru
          }
        }
        this.cdr.markForCheck();
      },
      error: () => {
        //dalam keadaan offline, tetap pake daftar produk yang ada di memory/cache
      }
    });
  }

  // Dipanggil setelah halaman tampil, pastikan pencarian bersih lagi
  ionViewDidEnter() {
    this.resetPage();
    this.cdr.detectChanges();
  }

  // Fungsi untuk mengembalikan halaman ke kondisi default (pencarian kosong)
  resetPage() {
    this.searchKeyword = '';
    this.searchResults = [];
    this.hasSearched = false;
  }

  // Total harga semua item, dihitung oleh service Keranjang
  get totalPrice() {
    return this.cartService.getTotalPrice();
  }

  // Ubah angka jadi format Rupiah, contoh: Rp 10.000
  formatPrice(price: number): string {
    if (!price && price !== 0) return 'Rp 0';
    return 'Rp ' + Number(price).toLocaleString('id-ID');
  }

  // Live search: dipanggil tiap user mengetik di searchbar
  onSearchChange() {
    const keyword = this.searchKeyword.trim();
    if (keyword === '') {
      this.searchResults = [];
      this.hasSearched = false;
    } else {
      this.searchResults = this.produkService.searchProductByName(keyword);
      this.hasSearched = true;
    }
  }

  // Tambah produk hasil pencarian ke keranjang (cek stok dulu)
  selectSearchResult(product: any) {
    const stock = this.cartService.getProductStock(product);
    if (stock <= 0) {
      this.showToast('Stok produk habis!', 'warning');
      return;
    }

    const result = this.cartService.addToCart(product, 1);
    if (result.success) {
      this.searchKeyword = '';
      this.searchResults = [];
      this.hasSearched = false;
    } else {
      this.showToast(result.message || 'Gagal menambahkan produk', 'warning');
    }
  }

  getQuantity(item: any): number {
    // Dipanggil dari template dengan cart-item
    if (item && typeof item.qty === 'number') {
      return item.qty;
    }
    // if dipanggil dengan product, cari qty di service
    const found = this.cartService.cartItems.find(i => i.product.id === item?.product?.id || i.product.id === item?.id);
    return found?.qty || 0;
  }

  // Tambah qty +1, ditolak service jika melebihi stok
  increaseQty(item: any) {
    const result = this.cartService.updateQuantity(item.product.id, 1);
    if (!result.success) {
      this.showToast(result.message || 'Jumlah melebihi stok tersedia', 'warning');
    }
  }

  // Kurangi qty -1, minimal tetap 1
  decreaseQty(item: any) {
    if (item.qty <= 1) return;
    this.cartService.updateQuantity(item.product.id, -1);
  }

  // Hapus satu produk dari keranjang
  removeItem(productId: any) {
    this.cartService.removeFromCart(productId);
  }

  // Tampilkan alert konfirmasi, jika "Ya" keranjang dikosongkan
  async cancelTransaction() {
    if (this.cartItems.length === 0 || this.isSubmitting) return;

    const alert = await this.alertController.create({
      header: 'Konfirmasi Batal',
      message: 'Batalkan dan hapus pesanan?',
      buttons: [
        { text: 'Tidak', role: 'cancel' },
        {
          text: 'Ya',
          role: 'confirm',
          handler: () => {
            // Handler alert Ionic berjalan di luar Angular zone, sehingga
            // navigasi + toast di bawahnya tidak memicu change detection
            // (halaman tujuan tampak tidak terupdate sampai ada interaksi).
            // ngZone.run() menjamin semuanya jalan di dalam zone.
            this.ngZone.run(() => {
              this.cartService.clearCart();
              this.showToast('Transaksi dibatalkan.', 'danger');
              this.router.navigate(['/home']);
            });
          }
        }
      ]
    });
    await alert.present();
  }

  // Tampilkan alert konfirmasi sebelum checkout (pesan beda saat offline)
  async confirmTransaction() {
    if (this.cartItems.length === 0 || this.isSubmitting) return;

    // if (!navigator.onLine) {
    //   this.showToast('Checkout hanya dapat dilakukan saat online.', 'danger');
    //   return;
    // }
    let message = '';

    if (navigator.onLine) {
      message = 'Apakah Anda yakin untuk konfirmasi pesanan?';
    } else {
      message = 'Perangkat sedang offline. Transaksi akan disimpan ke IndexedDB dan disinkronkan saat online.';
    }

    const alert = await this.alertController.create({
      header: 'Konfirmasi Transaksi',
      message,
      buttons: [
        { text: 'Tidak', role: 'cancel' },
        {
          text: 'Ya',
          role: 'confirm',
          handler: () => {
            // Lihat catatan ngZone pada cancelTransaction di atas:
            // tanpa ini, halaman Riwayat/Dashboard tujuan kadang
            // tidak langsung terupdate setelah konfirmasi.
            this.ngZone.run(() => {
              this.processCheckout();
            });
          }
        }
      ]
    });
    await alert.present();
  }

  //untuk proses checkout, kirim data ke server, hapus cart lokal kla sukses
  private async processCheckout() {
    this.isSubmitting = true;
    this.cdr.markForCheck();

    // Offline: simpan transaksi ke IndexedDB, sinkron nanti saat online
    if (!navigator.onLine) {
      await this.offlineSync.saveOfflineTransaction(this.cartItems, this.totalPrice);
      this.isSubmitting = false;
      this.cartService.clearCart();
      this.resetPage();
      this.showToast('Transaksi disimpan offline dan akan disinkronkan saat online.', 'warning');
      this.cdr.markForCheck();
      this.router.navigate(['/transaksi']);
      return;
    }

    // Online: kirim transaksi ke server lewat endpoint API
    this.cartService.confirmTransaction().subscribe({
      next: (response) => {
        this.isSubmitting = false;
        if (response && response.result === 'success') {
          this.cartService.clearCart();
          this.resetPage();
          this.syncProductsFromServer();
          this.showToast(`Transaksi #${response.id} berhasil disimpan!`, 'success');
          this.cdr.markForCheck();
          this.router.navigate(['/transaksi']);
        } else {
          //jangan ngehapus cart kl gagal
          this.showToast(response?.message || 'Gagal memproses transaksi', 'danger');
          this.cdr.markForCheck();
        }
      },
      error: async () => {
        // jangan ngehapus cart kl error jaringan/server
        // this.isSubmitting = false;
        // this.showToast('Gagal terhubung ke server. Keranjang tetap tersimpan.', 'danger');
        // this.cdr.markForCheck();
        await this.offlineSync.saveOfflineTransaction(this.cartItems, this.totalPrice);
        this.isSubmitting = false;
        this.cartService.clearCart();
        this.resetPage();
        this.showToast('Koneksi gagal. Transaksi disimpan ke antrean offline.', 'warning');
        this.cdr.markForCheck();
        this.router.navigate(['/transaksi']);
      }
    });
  }

  // Helper untuk menampilkan pesan singkat (toast) di bawah layar
  private async showToast(message: string, color: string = 'dark') {
    const toast = await this.toastController.create({
      message: message,
      duration: 2200,
      color: color,
      position: 'bottom'
    });
    await toast.present();
  }
}
