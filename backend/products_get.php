<?php
require "./connection.php";

$keyword = $_GET['keyword'] ?? "";
$key = '%' . $keyword . '%';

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

if ($result->num_rows > 0) {
    while ($product = $result->fetch_assoc()) {
        $data[] = $product;
    }
}

echo json_encode([
    "result" => "success",
    "data" => $data
]);

$stmt->close();
$conn->close();
?>