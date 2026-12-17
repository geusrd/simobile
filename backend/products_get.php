<?php
require "./connection.php";
// Endpoint GET: ambil daftar produk, bisa difilter dengan keyword

$keyword = $_GET['keyword'] ?? "";
// Tambah % di kiri-kanan agar LIKE cocok di posisi mana saja
$key = '%' . $keyword . '%';

// Cari nama produk tanpa peduli huruf besar/kecil
$sql = "SELECT * FROM products WHERE LOWER(name) LIKE LOWER(?);";
$stmt = $conn->prepare($sql);
$stmt->bind_param("s", $key);
$stmt->execute();

$result = $stmt->get_result();

if (!$result) {
    echo json_encode([
        "result" => "error",
        "message" => "gagal mengambil data produk."
    ]);

    $conn->close();
    exit();
}

$data = array();

// Kumpulkan semua baris hasil query ke array $data
if ($result->num_rows > 0) {
    while ($product = $result->fetch_assoc()) {
        $data[] = $product;
    }
}

// Balas JSON {result, data}; data kosong jika tidak ada hasil
echo json_encode([
    "result" => "success",
    "data" => $data
]);

$stmt->close();
$conn->close();
?>