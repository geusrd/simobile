import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { Router } from '@angular/router';
import { Produk } from './services/produk';
import { Product } from './models/product';
import { Category } from './models/category';
import { interval, Subscription } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
// Komponen utama: splash screen, drawer menu, tema, dan muat data awal
export class AppComponent {
  showSplash: boolean = true;
  fadeSplash: boolean = false;
  isDark: boolean = false;

  refreshSubscription!: Subscription;

  constructor(private produk: Produk, private cdr: ChangeDetectorRef, private router: Router) {
    // Terapkan tema gelap/terang yang tersimpan di localStorage
    const darkTheme = localStorage.getItem("themeDark") ?? "false";

    this.isDark = darkTheme === "true";

    if (this.isDark)
      document.documentElement.classList.add('ion-palette-dark');
    else
      document.documentElement.classList.remove('ion-palette-dark');
  }

  ngOnInit() {
    // load categories and data from first app open
    this.loadData();
    // Muat ulang data dari server setiap 60 detik
    this.refreshSubscription = interval(60000).subscribe(async () => {
      console.log("reload data.");
      this.loadData();
    });
    this.startSplashTimer();
  }

  // Tampilkan splash 1 detik, lalu fade-out dan sembunyikan
  startSplashTimer() {
    setTimeout(() => {
      this.fadeSplash = true;
      this.cdr.detectChanges();
      setTimeout(() => {
        this.showSplash = false;
      }, 150);
    }, 1000);
  }

  // no login exists yet: logout replays the splash screen and lands on home
  logout() {
    this.showSplash = true;
    this.fadeSplash = false;
    this.router.navigate(['/home']);
    this.startSplashTimer();
  }

  // Ambil daftar kategori & produk dari API, simpan di service Produk
  loadData() {
    this.produk.loadCategories().subscribe({
      next: (response) => {
        if (response.result === "success") {
          this.produk.categories = response.data as Category[];
        }
      },
      error: (err) => {
        console.log("load categories list failed: " + err);
      }
    });

    this.produk.loadProducts().subscribe({
      next: (response) => {
        if (response.result === "success") {
          this.produk.products = response.data as Product[];
        }
      },
      error: (err) => {
        console.log("load products list failed: " + err);
      }
    });
  }

  // Dipanggil toggle Dark Mode; ganti tema dan simpan pilihannya
  toggleTheme(event: any) {
    const isChecked = event.detail.checked;
    this.isDark = isChecked;

    if (this.isDark)
      document.documentElement.classList.add('ion-palette-dark');
    else
      document.documentElement.classList.remove('ion-palette-dark');

    localStorage.setItem("themeDark", String(isChecked));
  }

  // Hentikan interval refresh agar tidak bocor memori
  ngOnDestroy() {
    this.refreshSubscription?.unsubscribe();
  }
}