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

  ngOnInit() {
    //this.products = this.produk.getProducts();
    this.defaultImage = this.produk.defaultImage;
    this.loadProductsWithCache();
  }

  loadProductsWithCache() {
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

  ionViewDidEnter() {
    this.fadeGrid();
  }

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

  setInput(name: string) {
    this.keyword = name;
    this.searchFocus = false;
    this.filter()
  }

  clearSearch() {
    this.keyword = "";
    this.filter();
  }

  chunkArray(arr: any[], chunkSize: number): any[][] {
    if (!arr) return [];
    const result = [];
    for (let i = 0; i < arr.length; i += chunkSize) {
      result.push(arr.slice(i, i + chunkSize));
    }
    return result;
  }

  filter() {
    if (!this.keyword || this.keyword.trim() === '') {
      this.products = this.produk.products;
    } else {
      this.products = this.produk.searchProductByName(this.keyword);
    }
  }

  formatPrice(price: number) {
    return 'Rp. ' + (price ? price.toLocaleString('id-ID') : '0');
  }

  isInCart(product: any) {
    if (this.getQuantity(product) < 1) return false;
    else return true;
  }

  getQuantity(product: any): number {
    const index = this.keranjang.cartItems.findIndex(i => i.product.id === product.id);
    return this.keranjang.cartItems[index]?.qty || 0;
  }

  getSubtotal(product: any): number {
    return this.getQuantity(product) * product.sellPrice;
  }

  selectProduct(product: any) {
    if (this.selectedProductId === product.id) return;
    if (this.getAvailableQuantity(product) < 1) return;
    this.selectedProductId = product.id;
    this.selectedQuantity = 1;
  }

  addToCart(product: any) {
    if (this.selectedProductId !== product.id) return;
    const result = this.keranjang.addToCart(product, this.selectedQuantity);
    if (result.success) this.cancelSelection();
  }

  getAvailableQuantity(product: any): number {
    return this.keranjang.getProductStock(product) - this.getQuantity(product);
  }

  changeSelectedQuantity(product: any, amount: number) {
    const quantity = this.selectedQuantity + amount;
    if (quantity < 1) return;
    if (amount > 0 && quantity > this.getAvailableQuantity(product)) return;
    this.selectedQuantity = quantity;
  }

  cancelSelection() {
    this.selectedProductId = "";
  }

  updateQuantity(product: any, amount: number = 1) {
    this.keranjang.updateQuantity(product.id, amount);
  }

  removeItem(id: string) {
    this.keranjang.removeFromCart(id);
  }
}
