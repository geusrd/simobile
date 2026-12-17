<?php
require "./connection.php";
// Endpoint POST: hapus produk berdasarkan id

$id = $_POST['id'] ?? null;

$arr = array();

// Validasi: id harus bilangan bulat, kalau tidak langsung error
if (filter_var($id ?? null, FILTER_VALIDATE_INT) === false) {
    $arr = [
        "result" => "error",
        "message" => "id produk tidak valid."
    ];

    echo json_encode($arr);
    exit();
}

$id = (int) $id;

// Hapus baris produk dengan id tersebut
$sql = "DELETE FROM products WHERE id = ?;";
$stmt = $conn->prepare($sql);
$stmt->bind_param("i", $id);

if ($stmt->execute()) {
    // affected_rows 0 berarti id tidak ada di database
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
        "message" => "gagal menghapus data produk."
    ];
}

echo json_encode($arr);

$stmt->close();
$conn->close();
