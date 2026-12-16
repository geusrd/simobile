import { Component, OnInit } from '@angular/core';
import * as L from 'leaflet';

@Component({
  selector: 'app-cabang',
  templateUrl: './cabang.page.html',
  styleUrls: ['./cabang.page.scss'],
  standalone: false,
})
export class CabangPage implements OnInit {
  map: any;
  mapError = '';
  isOffline = false;

  branches = [
    {
      name: 'Cabang Pusat',
      address: 'Jl. Raya Kalirungkut No. 10, Surabaya',
      hours: '07.00 - 21.00 WIB',
      lat: -7.3112,
      lon: 112.7815,
    },
    {
      name: 'Cabang Selatan',
      address: 'Jl. Ahmad Yani No. 45, Surabaya',
      hours: '08.00 - 21.00 WIB',
      lat: -7.3265,
      lon: 112.7312,
    },
  ];

  constructor() {}

  ngOnInit() {
    this.initializeMap();
  }

  initializeMap() {
    if (!navigator.onLine) {
      this.mapError = 'Peta tidak dapat dimuat saat offline.';
      this.isOffline = true;
      return;
    }

    this.map = L.map('map').setView([this.branches[0].lat, this.branches[0].lon], 13);

    const tiles = L.tileLayer(
      'https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      { maxZoom: 20, subdomains: ['mt0', 'mt1', 'mt2', 'mt3'] }
    );
    tiles.on('tileerror', () => {
      this.mapError = 'Tile peta gagal dimuat. Berikut info cabang.';
      this.isOffline = true
    });
    tiles.addTo(this.map);

    var markerIcon = L.icon({
      iconUrl: 'https://toppng.com/uploads/preview/in-location-map-icon-navigation-symbol-ma-google-maps-marker-blue-11562916561qaf3tyejum.png',
      iconSize: [50, 50],
      iconAnchor: [25, 50],
      popupAnchor: [0, -50],
    });

    for (let b of this.branches) {
      let popupText = `<b>${b.name}</b><br>${b.address}<br>${b.hours}`;
      L.marker([b.lat, b.lon], { icon: markerIcon })
        .addTo(this.map)
        .bindPopup(popupText);
    }

    setTimeout(() => {
      if (this.map) {
        this.map.invalidateSize();
      }
    }, 200);
  }
}