import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-tentang',
  templateUrl: './tentang.page.html',
  styleUrls: ['./tentang.page.scss'],
  standalone: false,
})
// Halaman statis "Tentang" aplikasi, tidak ada logika
export class TentangPage implements OnInit {

  constructor() { }

  ngOnInit() {
  }

}
