<?php
require "./connection.php";

$id = $_POST['id'] ?? null;
$stock = $_POST['stock'] ?? null;

$arr = array();

if (filter_var($id ?? null, FILTER_VALIDATE_INT) === false) {
    $arr = [
        "result" => "error",
        "message" => "id produk tidak valid."
    ];

    echo json_encode($arr);
    exit();
}

$stock = (int) ($stock ?? 0);

$sql = "UPDATE products SET stock = ? WHERE id = ?;";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ii", $stock, $id);

if ($stmt->execute()) {
    if ($stmt->affected_rows > 0) {
        $arr = [
            "result" => "success"
        ];
    } else {
        $arr = [
            "result" => "error",
            "message" => "produk tidak ditemukan."
        ];
    }
} else {
    $arr = [
        "result" => "error",
        "message" => "gagal mengubah stok produk."
    ];
}

echo json_encode($arr);

$stmt->close();
$conn->close();
