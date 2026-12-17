import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { Produk } from '../../services/produk';
import { Product } from '../../models/product';
import { Keranjang } from '../../services/keranjang';
import { AlertController } from '@ionic/angular/lazy';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-produk-detail',
  templateUrl: './produk-detail.page.html',
  styleUrls: ['./produk-detail.page.scss'],
  standalone: false,
})
// Halaman detail produk: info, tambah ke keranjang, tambah stok, hapus
export class ProdukDetailPage implements OnInit {

  id: number = -1;
  product: any;

  defaultImage: string = "";

  stockToAdd: number = 0;
  quantityToAdd = 0;

  productDeleted: boolean = false;
  // Tombol OK pada alert sukses hapus: muat ulang produk lalu kembali
  alertButtons = [
    {
      text: 'OK',
      handler: () => {
        this.productDeleted = false;
        this.produk.loadProducts().subscribe({
          next: (response) => {
            if (response.result === 'success')
              this.produk.products = response.data as Product[];
          },
          error: (err) => {
            console.log("load products list failed: " + err);
          },
          complete: () => {
            this.router.navigate(['/produk']);
          }
        })
      }
    }
  ]

  constructor(
    private route: ActivatedRoute,
    private produk: Produk,
    private keranjang: Keranjang,
    private toastController: ToastController,
    private router: Router,
    private alertController: AlertController,
    private cdr: ChangeDetectorRef
  ) { }

  // Ambil id dari URL lalu cari produknya di daftar lokal
  ngOnInit() {
    this.route.params.subscribe(params => {
      this.id = Number(params['id']);
      this.quantityToAdd = 0;

      if (!Number.isNaN(this.id) && this.id !== -1) this.product = this.produk.searchProductByID(this.id);
    });

    this.defaultImage = this.produk.defaultImage;
  }

  // Ubah id kategori menjadi nama kategori
  getCategoryName(id: string): string {
    return this.produk.getCategoryName(id);
  }

  // Keuntungan per barang = harga jual - harga beli
  getProfit(product: any): number {
    return product.sellPrice - product.buyPrice;
  }

  formatPrice(price: number) {
    return 'Rp. ' + (price ? price.toLocaleString('id-ID') : '0');
  }

  // Jumlah produk ini yang sudah ada di keranjang
  getCartQuantity(product: any): number {
    const index = this.keranjang.cartItems.findIndex(i => i.product.id === product.id);
    return this.keranjang.cartItems[index]?.qty || 0;
  }

  // Sisa stok yang masih bisa dimasukkan ke keranjang
  getAvailableQuantity(product: any): number {
    return this.getStock(product) - this.getCartQuantity(product);
  }

  // Ubah jumlah pilihan, tidak boleh melebihi sisa stok
  updateQuantity(product: any, amount: number) {
    const newQuantity = this.quantityToAdd + amount;
    const availableQuantity = this.getAvailableQuantity(product);

    if (newQuantity >= 1 && availableQuantity >= 1) {
      this.quantityToAdd = Math.min(newQuantity, availableQuantity);
    }
  }

  // Masukkan ke keranjang lalu tampilkan toast sukses/gagal
  async addToCart(product: any) {
    const quantity = this.quantityToAdd;
    if (quantity < 1) return;

    const result = this.keranjang.addToCart(product, quantity);
    if (result.success) this.quantityToAdd = 0;

    const toast = await this.toastController.create({
      message: result.success
        ? `${quantity} barang berhasil ditambahkan ke keranjang.`
        : result.message || 'Gagal menambahkan produk.',
      color: result.success ? 'success' : 'warning',
      duration: 1800,
      position: 'bottom'
    });
    await toast.present();
  }

  // Ambil stok terbaru dari daftar produk di service
  getStock(product: any): number {
    return this.produk.searchProductByID(product.id).stock;
  }

  // Mulai mode tambah stok dengan nilai awal 1
  addStock() {
    this.stockToAdd = 1;
  }

  // Ubah jumlah stok tambahan, minimal 0
  updateStock(amount: number) {
    let newStock = this.stockToAdd + amount;
    if (newStock < 0) this.stockToAdd = 0;
    else this.stockToAdd = newStock;
  }

  // Kirim tambahan stok ke server lewat endpoint
  saveStockToAdd(product: any) {
    const amount = this.stockToAdd;
    // updateStock already raised product.stock locally; undo it if the server did not save
    this.produk.updateStock(product, amount).subscribe({
      next: (response) => {
        if (response.result !== 'success') product.stock -= amount;
      },
      error: () => {
        product.stock -= amount;
      }
    });

    // reset temporary stock counter
    this.stockToAdd = 0;
  }

  // Hapus produk di server; jika sukses tampilkan alert
  deleteProduct() {
    this.produk.deleteProduct(this.product).subscribe(
      (response) => {
        if (response.result === 'success') {
          this.productDeleted = true;
          this.cdr.detectChanges();
        }
      }
    )
  }

  // Tampilkan dialog konfirmasi sebelum menghapus
  async confirmDelete() {
    const alert = await this.alertController.create({
      header: 'Konfirmasi Hapus',
      message: 'Hapus produk?',
      buttons: [
        {
          text: 'Batal',
          role: 'cancel'
        },
        {
          text: 'Hapus',
          role: 'confirm',
          handler: () => {
            this.deleteProduct();
          }
        }
      ]
    });

    await alert.present();
  }
}
