import { Component, OnInit } from '@angular/core';
import { Profil } from '../../services/profil';

@Component({
  selector: 'app-profil',
  templateUrl: './profil.page.html',
  styleUrls: ['./profil.page.scss'],
  standalone: false,
})
// Halaman tampilan profil user dan toko
export class ProfilPage implements OnInit {
  profiles: any[] = [];
  
  constructor(private profilService: Profil) { }

  // Ambil data profil dari service Profil
  ngOnInit() {
    this.profiles = this.profilService.profiles;
  }

}
