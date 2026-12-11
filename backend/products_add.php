<?php
require "./connection.php";

extract($_POST);
$stock = (int) ($stock ?? 0);
$buyPrice = (int) ($buyPrice ?? 0);
$sellPrice = (int) ($sellPrice ?? 0);

$sql = "INSERT INTO products (name, url, net, description, category, brand, stock, buyPrice, sellPrice)
VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ssssssiii", $name, $url, $net, $desc, $cat, $brand, $stock, $buyPrice, $sellPrice);

$arr = array();

if ($stmt->execute()) {
    $arr = [
        "result" => "success"
    ];
} else {
    $arr = [
        "result" => "error",
        "message" => "gagal menyimpan data produk baru."
    ];
}

echo json_encode($arr);

$stmt->close();
$conn->close();
?>