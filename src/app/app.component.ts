import { Component, OnDestroy } from '@angular/core';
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
export class AppComponent {

  isDark: boolean;

  refreshSubscription!: Subscription;

  constructor(private produk: Produk) {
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

    this.refreshSubscription = interval(60000).subscribe(async () => {
      console.log("reload data.");
      this.loadData();
    });
  }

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

  toggleTheme(event: any) {
    const isChecked = event.detail.checked;
    this.isDark = isChecked;

    if (this.isDark)
      document.documentElement.classList.add('ion-palette-dark');
    else
      document.documentElement.classList.remove('ion-palette-dark');

    localStorage.setItem("themeDark", String(isChecked));
  }

  ngOnDestroy() {
    this.refreshSubscription?.unsubscribe();
  }
}