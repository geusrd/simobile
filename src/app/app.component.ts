import { Component } from '@angular/core';
import { Produk } from './services/produk';
import { Product } from './models/product';
import { Category } from './models/category';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  isDark: boolean = false;

  constructor(private produk: Produk) {
    this.isDark = document.documentElement.classList.contains('ion-palette-dark');
  }

  ngOnInit() {
    // load categories and data from first app open
    this.produk.loadCategories().subscribe(
      (response) => {
        if (response.result === "success") {
          this.produk.categories = response.data as Category[];
        }
      }
    );

    this.produk.loadProducts().subscribe(
      (response) => {
        if (response.result === "success") {
          this.produk.products = response.data as Product[];
        }
      }
    );
  }

  toggleTheme(event: any) {
    const isChecked = event.detail.checked;
    document.documentElement.classList.toggle('ion-palette-dark', isChecked);
    this.isDark = isChecked;
  }
}
