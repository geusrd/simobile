import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { Transaksi } from '../../services/transaksi';
import { Transaction } from '../../models/transaction';

@Component({
  selector: 'app-transaksi-detail',
  templateUrl: './transaksi-detail.page.html',
  styleUrls: ['./transaksi-detail.page.scss'],
  standalone: false,
})
export class TransaksiDetailPage implements OnInit {

  idTransaksi: string = '';
  transaction: Transaction | null = null;
  isLoading: boolean = false;
  errorMessage: string = '';

  constructor(
    private route: ActivatedRoute,
    private transaksi: Transaksi,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.idTransaksi = params['id'] || '';
      if (this.idTransaksi) {
        this.loadDetail(this.idTransaksi);
      }
    });
  }

  loadDetail(id: string) {
    this.isLoading = true;
    this.errorMessage = '';
    this.transaction = null;
    this.cdr.markForCheck();

    this.transaksi.getTransactionDetail(id).subscribe({
      next: (data: any) => {
        this.isLoading = false;
        if (data && data.result === 'error') {
          this.errorMessage = data.message || 'Transaksi tidak ditemukan.';
        } else {
          this.transaction = data;
        }
        this.cdr.detectChanges();
      },
      error: () => {
        this.isLoading = false;
        this.errorMessage = 'Gagal memuat detail transaksi dari server.';
        this.cdr.detectChanges();
      }
    });
  }

  formatDate(isoDate: string): string {
    return this.transaksi.formatDateWIB(isoDate);
  }

  getGrandProfit(t: Transaction): number {
    return this.transaksi.getGrandProfit(t);
  }
}