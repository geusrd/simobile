<?php
// Endpoint POST: terima foto base64 + nama, simpan jadi file PNG
header("Access-Control-Allow-Origin: *");

// get base64 string
$base64Image = $_POST['base64'] ?? '';

// remove data URI prefix (e.g., 'data:image/png;base64,')
$commaPos = strpos($base64Image, ',');
if ($commaPos !== false) {
    $base64Image = substr($base64Image, $commaPos + 1);
}

// decode base64 string to binary data
$imageData = base64_decode($base64Image, true);

// letters, digits, _ and - only: blocks "../" paths escaping images/
$filename = preg_replace('/[^A-Za-z0-9_-]/', '', $_POST['name'] ?? '');

// Tolak jika nama kosong, base64 rusak, atau isinya bukan gambar
if ($filename === '' || $imageData === false || getimagesizefromstring($imageData) === false) {
    echo json_encode([
        "result" => "error",
        "message" => "foto tidak valid."
    ]);
    exit();
}

$filename .= '.png';

// specify directory to save image
$savePath = 'images/';
// Tulis file; balas {result, url} agar URL disimpan ke produk
if (file_put_contents($savePath . $filename, $imageData) !== false) {
    echo json_encode([
        "result" => "success",
	"url" => $savePath . $filename
    ]);
} else {
    echo json_encode([
        "result" => "error",
        "message" => "gagal menyimpan foto."
    ]);
}