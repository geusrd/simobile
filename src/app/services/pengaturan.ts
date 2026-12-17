import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
// Service pengaturan aplikasi yang dipakai bersama antar halaman
export class Pengaturan {
  // true = mode gelap aktif
  isDark: boolean = false;
}
