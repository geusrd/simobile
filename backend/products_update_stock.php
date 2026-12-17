<?php
require "./connection.php";
// Endpoint POST: ubah stok saja, misalnya setelah transaksi kasir

$id = $_POST['id'] ?? null;
$stock = $_POST['stock'] ?? null;

$arr = array();

// Validasi: id harus bilangan bulat
if (filter_var($id ?? null, FILTER_VALIDATE_INT) === false) {
    $arr = [
        "result" => "error",
        "message" => "id produk tidak valid."
    ];

    echo json_encode($arr);
    exit();
}

$stock = (int) ($stock ?? 0);

// UPDATE kolom stock saja untuk produk dengan id tersebut
$sql = "UPDATE products SET stock = ? WHERE id = ?;";
$stmt = $conn->prepare($sql);
$stmt->bind_param("ii", $stock, $id);

if ($stmt->execute()) {
    // affected_rows 0: id tidak ada (atau stok sama persis)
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
