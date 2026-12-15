import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { Transaksi } from '../services/transaksi';
import { Transaction } from '../models/transaction';
import { AnimationController } from '@ionic/angular';

@Component({
  selector: 'app-transaksi',
  templateUrl: './transaksi.page.html',
  styleUrls: ['./transaksi.page.scss'],
  standalone: false,
})
export class TransaksiPage implements OnInit {

  history: Transaction[] = [];
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private transaksi: Transaksi,
    private cdr: ChangeDetectorRef,
    private animationController: AnimationController,
  ) { }

  ngOnInit() {
    this.refresh();
  }

  ionViewWillEnter() {
    this.refresh();
  }

  ionViewDidEnter() {
    this.slideItem();
  }

  formatDate(isoDate: string): string {
    return this.transaksi.formatDateWIB(isoDate);
  }

  slideItem() {
    const items = document.querySelectorAll('.slide');
    const animation = this.animationController.create();

    items.forEach(item => {
      animation.addElement(item);
    });

    animation
      .duration(500)
      .iterations(1)
      .keyframes([
        { offset: 0, transform: 'translateY(-30px)', opacity: 0 },
        { offset: 1, transform: 'translateY(0px)', opacity: 1 },
      ]);
    animation.play();
  }

  refresh() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.markForCheck();

    this.transaksi.getHistory().subscribe({
      next: (data) => {
        this.history = Array.isArray(data) ? data : [];
        this.isLoading = false;
        this.cdr.detectChanges();
        this.slideItem();
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Gagal memuat riwayat transaksi dari server.';
        this.cdr.detectChanges();
      }
    });
  }
}
