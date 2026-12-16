<?php
require "./connection.php";

$id = $_POST['id'] ?? null;
$name = $_POST['name'] ?? null;
$url = $_POST['url'] ?? null;
$net = $_POST['net'] ?? null;
$desc = $_POST['desc'] ?? null;
$cat = $_POST['cat'] ?? null;
$brand = $_POST['brand'] ?? null;
$stock = $_POST['stock'] ?? null;
$buyPrice = $_POST['buyPrice'] ?? null;
$sellPrice = $_POST['sellPrice'] ?? null;

$arr = array();

if (filter_var($id ?? null, FILTER_VALIDATE_INT) === false) {
    $arr = [
        "result" => "error",
        "message" => "id produk tidak valid."
    ];

    echo json_encode($arr);
    exit();
}

$id = (int) $id;
$stock = (int) ($stock ?? 0);
$buyPrice = (int) ($buyPrice ?? 0);
$sellPrice = (int) ($sellPrice ?? 0);

$sql = "UPDATE products SET name = ?, url = ?, net = ?, description = ?, category = ?,
brand = ?, stock = ?, buyPrice = ?, sellPrice = ? WHERE id = ?;";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ssssssiiii", $name, $url, $net, $desc, $cat, $brand, $stock, $buyPrice, $sellPrice, $id);

if ($stmt->execute()) {
    $arr = [
        "result" => "success",
	"id" => $id
    ];
} else {
    $arr = [
        "result" => "error",
        "message" => "gagal mengubah data produk: " . $stmt->error
    ];
}

echo json_encode($arr);

$stmt->close();
$conn->close();
?>
