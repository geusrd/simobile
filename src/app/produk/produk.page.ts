import { Component, OnInit } from '@angular/core';
import { Produk } from '../services/produk';
import { Keranjang } from '../services/keranjang';
import { ChangeDetectorRef } from '@angular/core';
import { AnimationController } from '@ionic/angular';
import { OfflineSync } from '../services/offline-sync';

@Component({
  selector: 'app-produk',
  templateUrl: './produk.page.html',
  styleUrls: ['./produk.page.scss'],
  standalone: false,
})
// Halaman daftar produk: cari produk dan pilih jumlah ke keranjang
export class ProdukPage implements OnInit {

  products: any[] = [];

  defaultImage: string = "";

  keyword: string = "";
  searchFocus: boolean = false;

  gridColumn: number = 3;
  selectedProductId = "";
  selectedQuantity = 1;

  constructor(
    private produk: Produk,
    private keranjang: Keranjang,
    private cdr: ChangeDetectorRef,
    private animationController: AnimationController,
    private offlineSync: OfflineSync,
  ) { }

  // Saat halaman dibuat: ambil gambar default lalu muat produk
  ngOnInit() {
    //this.products = this.produk.getProducts();
    this.defaultImage = this.produk.defaultImage;
    this.loadProductsWithCache();
  }

  // Ambil produk dari cache offline (IndexedDB), lalu tampilkan
  loadProductsWithCache() {
    // Hanya timpa daftar jika cache berisi data
    this.offlineSync.getProducts().then((list) => {
      if (list && list.length > 0) {
        this.produk.products = list;
      }
      this.filter();
      this.cdr.detectChanges();
    });
  }

  // Refresh tiap halaman dibuka agar produk baru / edit stok langsung terlihat.
  ionViewWillEnter() {
    // this.filter();
    // this.cdr.detectChanges();
    this.loadProductsWithCache();
  }

  // Setelah halaman tampil, jalankan animasi grid
  ionViewDidEnter() {
    this.fadeGrid();
  }

  // Animasi grid produk muncul dari atas ke bawah
  fadeGrid() {
    const gridElement = document.querySelector('app-produk:not(.ion-page-hidden) #unfurl');
    if (!gridElement) return;
    const animation = this.animationController
    .create()
    .addElement(gridElement)
    .duration(2000)
    .iterations(1)
    .keyframes([
      { offset: 0, clipPath: 'inset(0 0 100% 0)' },
      { offset: 1, clipPath: 'inset(0 0 0% 0)' },
    ]);
    animation.play();
  }

  // Pilih saran pencarian lalu langsung filter
  setInput(name: string) {
    this.keyword = name;
    this.searchFocus = false;
    this.filter()
  }

  // Kosongkan kata kunci dan tampilkan semua produk
  clearSearch() {
    this.keyword = "";
    this.filter();
  }

  // Bagi array jadi beberapa baris (dipakai grid 2 kolom)
  chunkArray(arr: any[], chunkSize: number): any[][] {
    if (!arr) return [];
    const result = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      result.push(arr.slice(i, i + chunkSize));
    }
    return result;
  }

  // Filter produk berdasarkan kata kunci; kosong = semua produk
  filter() {
    if (!this.keyword || this.keyword.trim() === '') {
      this.products = this.produk.products;
    } else {
      this.products = this.produk.searchProductByName(this.keyword);
    }
  }

  // Format angka ke Rupiah, contoh: Rp. 10.000
  formatPrice(price: number) {
    return 'Rp. ' + (price ? price.toLocaleString('id-ID') : '0');
  }

  // Cek apakah produk sudah ada di keranjang
  isInCart(product: any) {
    if (this.getQuantity(product) < 1) return false;
    else return true;
  }

  // Jumlah produk ini yang sudah ada di keranjang
  getQuantity(product: any): number {
    const index = this.keranjang.cartItems.findIndex(i => i.product.id === product.id);
    return this.keranjang.cartItems[index]?.qty || 0;
  }

  // Subtotal = jumlah di keranjang x harga jual
  getSubtotal(product: any): number {
    return this.getQuantity(product) * product.sellPrice;
  }

  // Buka pemilih jumlah, hanya jika stok masih tersedia
  selectProduct(product: any) {
    if (this.selectedProductId === product.id) return;
    if (this.getAvailableQuantity(product) < 1) return;
    this.selectedProductId = product.id;
    this.selectedQuantity = 1;
  }

  // Masukkan jumlah terpilih ke keranjang, tutup pemilih jika sukses
  addToCart(product: any) {
    if (this.selectedProductId !== product.id) return;
    const result = this.keranjang.addToCart(product, this.selectedQuantity);
    if (result.success) this.cancelSelection();
  }

  // Sisa stok yang masih bisa ditambahkan = stok - isi keranjang
  getAvailableQuantity(product: any): number {
    return this.keranjang.getProductStock(product) - this.getQuantity(product);
  }

  // Ubah jumlah pilihan, dibatasi minimal 1 dan maksimal sisa stok
  changeSelectedQuantity(product: any, amount: number) {
    const quantity = this.selectedQuantity + amount;
    if (quantity < 1) return;
    if (amount > 0 && quantity > this.getAvailableQuantity(product)) return;
    this.selectedQuantity = quantity;
  }

  // Tutup pemilih jumlah
  cancelSelection() {
    this.selectedProductId = "";
  }

  // Tambah/kurangi jumlah item langsung di keranjang
  updateQuantity(product: any, amount: number = 1) {
    this.keranjang.updateQuantity(product.id, amount);
  }

  // Hapus produk dari keranjang
  removeItem(id: string) {
    this.keranjang.removeFromCart(id);
  }
}
