import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { Transaksi } from './transaksi';
import { CartItem } from '../models/cart-item';
import { ApiResult } from '../models/api-response';

@Injectable({
  providedIn: 'root'
})
// Service keranjang belanja kasir, disimpan di localStorage
export class Keranjang {

  private readonly STORAGE_KEY = 'simobile_cart';
  cartItems: CartItem[] = [];

  constructor(
    private transaksiService: Transaksi
  ) { 
    this.restoreCart();
  }

  //mulihin keranjang dari localStorage sewaktu apk dibuka
  restoreCart() {
    const storedValue = localStorage.getItem(this.STORAGE_KEY);
    try {
      this.cartItems = storedValue ? JSON.parse(storedValue) : [];
    } catch {
      this.cartItems = [];
    }
  }

  // Simpan isi keranjang ke localStorage setiap ada perubahan
  private saveCart() {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify(this.cartItems));
  }

  // Ambil harga jual, dukung nama field Inggris atau Indonesia
  getProductPrice(product: any): number {
    return Number(product.sellPrice ?? product.hargaJual ?? 0);
  }

  // Ambil stok produk, dukung nama field Inggris atau Indonesia
  getProductStock(product: any): number {
    return Number(product.stock ?? product.stok ?? 0);
  }

  getCart(): CartItem[] {
    return this.cartItems;
  }

  // Tambah produk ke keranjang, cek stok dulu sebelum ditambah
  addToCart(product: any, qty: number = 1): { success: boolean; message?: string } {
    const availableStock = this.getProductStock(product);
    if (availableStock <= 0) {
      return { success: false, message: 'Stok produk habis' };
    }

    const existingItem = this.cartItems.find(item => Number(item.product.id) === Number(product.id));
    const currentQtyInCart = existingItem ? existingItem.qty : 0;
    const price = this.getProductPrice(product);

    if (currentQtyInCart + qty > availableStock) {
      return { success: false, message: 'Jumlah melebihi stok tersedia' };
    }

    // Produk sudah ada: tambah qty, kalau belum: buat item baru
    if (existingItem) {
      existingItem.qty += qty;
      existingItem.subtotal = existingItem.qty * price;
    } else {
      this.cartItems.push({
        product: product,
        qty: qty,
        subtotal: qty * price
      });
    }

    this.saveCart();
    return { success: true };
  }

  // Ubah qty item (+1/-1), dibatasi stok dan minimal 1
  updateQuantity(productId: any, delta: number): { success: boolean; message?: string } {
    const item = this.cartItems.find(i => Number(i.product.id) === Number(productId));
    if (!item) return { success: false, message: 'Item tidak ditemukan' };

    let newQty = item.qty + delta;
    const availableStock = this.getProductStock(item.product);
    const price = this.getProductPrice(item.product);

    if (newQty > availableStock) {
      newQty = availableStock;
    }

    if (newQty < 1) {
      return { success: false, message: 'Batas minimal 1 item' };
    }

    item.qty = newQty;
    item.subtotal = item.qty * price;
    this.saveCart();
    return { success: true };
  }

  // Hapus satu produk dari keranjang berdasarkan id
  removeFromCart(productId: any) {
    const index = this.cartItems.findIndex(item => Number(item.product.id) === Number(productId));
    if (index !== -1) {
      this.cartItems.splice(index, 1);
      this.saveCart();
    }
  }

  // Kosongkan keranjang, dipanggil setelah transaksi berhasil
  clearCart() {
    this.cartItems.length = 0;
    localStorage.removeItem(this.STORAGE_KEY);
  }

  // Jumlahkan semua subtotal untuk total bayar
  getTotalPrice(): number {
    return this.cartItems.reduce((sum, item) => sum + (item.subtotal || 0), 0);
  }

  //Kirim pesanan ke transactions_add.php
  confirmTransaction(): Observable<ApiResult> {
    return this.transaksiService.checkout(this.cartItems);
  }
}