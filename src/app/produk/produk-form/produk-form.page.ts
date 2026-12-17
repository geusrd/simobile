import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Produk } from '../../services/produk';
import { Product } from '../../models/product';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { ChangeDetectorRef } from '@angular/core';

@Component({
  selector: 'app-produk-form',
  templateUrl: './produk-form.page.html',
  styleUrls: ['./produk-form.page.scss'],
  standalone: false,
})
// Halaman form untuk tambah produk baru atau edit produk
export class ProdukFormPage implements OnInit {

  id: number = -1;
  product: any;

  categories: any[] = [];

  defaultImage: string = "";

  isAdd: boolean = false;

  // Nilai-nilai input form (terhubung lewat ngModel)
  newCategory: string = "";
  newName: string = "";
  newURL: string = this.defaultImage;
  newNet: string = "";
  newBrand: string = "";
  newDescription: string = "";
  newStock: string = "0";
  newBuyPrice: string = "";
  newSellPrice: string = "";

  // Gambar hasil kamera (base64) dan sumber gambar: URL/Camera
  base64: any;
  imageType: string = "URL";

  profit: number = 0;

  // warning
  categoryFilled: boolean = true;
  nameFilled: boolean = true;
  stockFilled: boolean = true;
  buyPriceFilled: boolean = true;
  sellPriceFilled: boolean = true;
  stockValid: boolean = true;
  buyPriceValid: boolean = true;
  sellPriceValid: boolean = true;

  productSaved: boolean = false;
  // Tombol OK alert sukses: muat ulang produk lalu kembali ke daftar
  alertButtons = [
    {
      text: 'OK',
      handler: () => {
        this.productSaved = false;
        this.produk.loadProducts().subscribe({
          next: (response) => {
            if (response.result === "success") {
              this.produk.products = response.data as Product[];
            }
          },
          error: (err) => {
            console.log("load products list failed: " + err);
          },
          complete: () => {
            this.router.navigate(['/produk']);
          }
        });
      }
    }
  ];

  constructor(
    private route: ActivatedRoute,
    private produk: Produk,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  // Baca id dari URL: tidak ada id = tambah, ada id = edit
  ngOnInit() {
    this.route.params.subscribe(params => {
      this.id = Number(params['id']);

      this.isAdd = Number.isNaN(this.id) || this.id === -1;

      if (!Number.isNaN(this.id) && this.id !== -1) {
        this.product = this.produk.searchProductByID(this.id);
        // product list not loaded yet (e.g. page opened directly): go back instead of crashing
        if (!this.product) {
          this.router.navigate(['/produk']);
          return;
        }

        // Isi form dengan data produk yang akan diedit
        this.newCategory = this.produk.getCategoryName(this.product.category);
        this.newName = this.product.name;
        this.newURL = this.product.url || this.defaultImage;
        this.newNet = this.product.net;
        this.newBrand = this.product.brand;
        this.newDescription = this.product.description;
        this.newStock = this.product.stock.toString();
        this.newBuyPrice = this.product.buyPrice.toString();
        this.newSellPrice = this.product.sellPrice.toString();

        this.calculateProfit();
      }
    });

    this.categories = this.produk.categories;
    this.defaultImage = this.produk.defaultImage;
  }

  // Ambil foto dari kamera, simpan sebagai base64 untuk preview
  async captureImage() {
    const image = await Camera.getPhoto({
      quality: 50,
      resultType: CameraResultType.Base64,
      source: CameraSource.Camera,
    });

    const base64Image = 'data:image/png;base64,' + image.base64String;
    this.base64 = base64Image;
    this.cdr.detectChanges();
  }

  // Format angka ke Rupiah
  formatPrice(price: number) {
    return 'Rp. ' + (price ? price.toLocaleString('id-ID') : '0');
  }

  getProfit(product: any) {
    return product.sellPrice - product.buyPrice;
  }

  // Validasi input: wajib diisi dan harus angka (regex)
  checkValid() {
    if (this.newCategory == '') this.categoryFilled = false;
    else this.categoryFilled = true;

    if (this.newName == '') this.nameFilled = false;
    else this.nameFilled = true;

    if (this.newStock == '') this.stockFilled = false;
    else this.stockFilled = true;

    if (this.newBuyPrice == '' || this.newBuyPrice == '0') this.buyPriceFilled = false;
    else this.buyPriceFilled = true;

    if (this.newSellPrice == '' || this.newSellPrice == '0') this.sellPriceFilled = false;
    else this.sellPriceFilled = true;

    if (/^\d+$/.test(this.newStock)) this.stockValid = true;
    else this.stockValid = false;

    if (/^\d+$/.test(this.newBuyPrice)) this.buyPriceValid = true;
    else this.buyPriceValid = false;

    if (/^\d+$/.test(this.newSellPrice)) this.sellPriceValid = true;
    else this.sellPriceValid = false;
  }

  // Pesan peringatan sesuai jenis field: stock, buy, atau sell
  getWarningMessage(type: string): string {
    if (type == 'stock') {
      if (!this.stockFilled) return "Stok produk harus diisi minimal 0!";
      else if (!this.stockValid) return "Stok produk hanya dapat diisi angka numerik!";
    } else if (type == 'buy') {
      if (!this.buyPriceFilled) return "Harga beli produk harus diisi!";
      else if (!this.buyPriceValid) return "Harga beli produk hanya dapat diisi angka numerik!";
    } else {
      if (!this.sellPriceFilled) return "Harga jual produk harus diisi!";
      else if (!this.sellPriceValid) return "Harga jual produk hanya dapat diisi angka numerik!";
    }

    return "";
  }

  // Hitung keuntungan hanya jika kedua harga valid
  calculateProfit() {
    if ((this.buyPriceFilled && this.buyPriceValid) && (this.sellPriceFilled && this.sellPriceValid))
      this.profit = Number(this.newSellPrice) - Number(this.newBuyPrice);
  }

  // Validasi, susun objek Product, lalu kirim ke server
  saveData() {
    this.checkValid();

    // Berhenti jika ada field yang tidak valid
    if (!this.categoryFilled || !this.nameFilled || !this.stockFilled || !this.buyPriceFilled || !this.sellPriceFilled ||
      !this.stockValid || !this.buyPriceValid || !this.sellPriceValid
    ) return;

    let category = this.produk.getCategoryIDByName(this.newCategory);
    let stock = Number(this.newStock);
    let buyPrice = Number(this.newBuyPrice);
    let sellPrice = Number(this.newSellPrice);

    const newProduct: Product = {
      id: this.id,
      name: this.newName,
      url: this.newURL,
      net: this.newNet,
      description: this.newDescription,
      category: category,
      brand: this.newBrand,
      stock: stock,
      buyPrice: buyPrice,
      sellPrice: sellPrice
    }

    if (!Number.isNaN(this.id) && this.id !== -1) { // edit
      this.produk.updateProduct(newProduct).subscribe(
        (response: any) => {
          if (response.result === 'success') {
            if (this.imageType == 'Camera') {
              this.uploadImage(newProduct);
            } else this.finishSave();
          } else {
            console.log(response.message)
          }
        }
      );
    } else {
      // Mode tambah: kirim produk baru ke server
      this.produk.addProduct(newProduct).subscribe(
        (response: any) => {
          if (response.result === 'success') {
            if (this.imageType == 'Camera') {
              const product = { ...newProduct, id: Number(response.id) };
              // add to local list so updateProduct can find the new product
              this.produk.products.push(product);
              this.uploadImage(product);
            } else this.finishSave();
          } else {
            console.log(response.message)
          }
        }
      );
    }
  }

  // Upload foto ke server, lalu simpan URL gambarnya ke produk
  uploadImage(saved: Product) {
    this.produk.uploadImage(saved.id, this.newName, this.base64).subscribe(
      (response: any) => {
        if (response.result === 'success') {
          this.newURL = this.produk.getImageURL(response.url);

          // use the values just saved, not the stale copy in the product list
          const product = {
            ...saved,
            url: this.newURL
          };

          this.produk.updateProduct(product).subscribe(
            (updateResponse) => {
              if (updateResponse.result !== 'success') {
                console.log(updateResponse.message);
              }

              this.finishSave();
            }
          )
        } else {
          console.log(response.message);
          this.finishSave();
        }
      }
    )
  }

  // Tampilkan alert sukses lalu kosongkan form
  finishSave() {
    this.productSaved = true;
    this.cdr.detectChanges();
    this.clearData();
  }

  // Reset semua input dan status peringatan ke awal
  clearData() {
    this.newCategory = "";
    this.newName = "";
    this.newURL = this.defaultImage;
    this.newNet = "";
    this.newBrand = "";
    this.newDescription = "";
    this.newStock = "0";
    this.newBuyPrice = "";
    this.newSellPrice = "";

    this.base64 = "";
    this.imageType = "URL";

    this.categoryFilled = true;
    this.nameFilled = true;
    this.stockFilled = true;
    this.buyPriceFilled = true;
    this.sellPriceFilled = true;
    this.stockValid = true;
    this.buyPriceValid = true;
    this.sellPriceValid = true;
  }
}
