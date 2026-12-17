<?php
require "./connection.php";
// Endpoint POST: tambah produk baru dari form tambah produk

// Ambil data form; angka di-cast ke int agar aman
$name = $_POST['name'] ?? null;
$url = $_POST['url'] ?? null;
$net = $_POST['net'] ?? null;
$desc = $_POST['desc'] ?? null;
$cat = $_POST['cat'] ?? null;
$brand = $_POST['brand'] ?? null;
$stock = (int) ($_POST['stock'] ?? 0);
$buyPrice = (int) ($_POST['buyPrice'] ?? 0);
$sellPrice = (int) ($_POST['sellPrice'] ?? 0);

// Prepared statement INSERT: tanda ? mencegah SQL injection
$sql = "INSERT INTO products (name, url, net, description, category, brand, stock, buyPrice, sellPrice)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);";
$stmt = $conn->prepare($sql);
// "s" = string, "i" = integer, urutan sesuai kolom
$stmt->bind_param("ssssssiii", $name, $url, $net, $desc, $cat, $brand, $stock, $buyPrice, $sellPrice);

$arr = array();

// Berhasil: balas {result, id} dengan id produk yang baru dibuat
if ($stmt->execute()) {
    $arr = [
        "result" => "success",
	"id" => $stmt->insert_id
    ];
} else {
    $arr = [
        "result" => "error",
        "message" => "gagal menyimpan data produk baru: " . $stmt->error
    ];
}

echo json_encode($arr);

$stmt->close();
$conn->close();
?>