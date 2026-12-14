import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ToastController } from '@ionic/angular';
import { Produk } from '../../services/produk';
import { Keranjang } from '../../services/keranjang';

@Component({
  selector: 'app-produk-detail',
  templateUrl: './produk-detail.page.html',
  styleUrls: ['./produk-detail.page.scss'],
  standalone: false,
})
export class ProdukDetailPage implements OnInit {

  id: number = -1;
  product: any;

  defaultImage: string = "";

  stockToAdd: number = 0;
  quantityToAdd = 0;

  constructor(
    private route: ActivatedRoute,
    private produk: Produk,
    private keranjang: Keranjang,
    private toastController: ToastController
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.id = Number(params['id']);
      this.quantityToAdd = 0;

      if (!Number.isNaN(this.id) && this.id !== -1) this.product = this.produk.searchProductByID(this.id);
    });

    this.defaultImage = this.produk.defaultImage;
  }

  getCategoryName(id: string): string {
    return this.produk.getCategoryName(id);
  }

  getProfit(product: any): number {
    return product.sellPrice - product.buyPrice;
  }

  formatPrice(price: number) {
    return 'Rp. ' + (price ? price.toLocaleString('id-ID') : '0');
  }

  getCartQuantity(product: any): number {
    const index = this.keranjang.cartItems.findIndex(i => i.product.id === product.id);
    return this.keranjang.cartItems[index]?.qty || 0;
  }

  getAvailableQuantity(product: any): number {
    return this.getStock(product) - this.getCartQuantity(product);
  }

  updateQuantity(product: any, amount: number) {
    const newQuantity = this.quantityToAdd + amount;
    const availableQuantity = this.getAvailableQuantity(product);

    if (newQuantity >= 1 && availableQuantity >= 1) {
      this.quantityToAdd = Math.min(newQuantity, availableQuantity);
    }
  }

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

  getStock(product: any): number {
    return this.produk.searchProductByID(product.id).stock;
  }

  addStock() {
    this.stockToAdd = 1;
  }

  updateStock(amount: number) {
    let newStock = this.stockToAdd + amount;
    if (newStock < 0) this.stockToAdd = 0;
    else this.stockToAdd = newStock;
  }

  saveStockToAdd(product: any) {
    // find product, if exist add
    this.produk.updateStock(product, this.stockToAdd);

    // reset temporary stock counter
    this.stockToAdd = 0;
    }
}
