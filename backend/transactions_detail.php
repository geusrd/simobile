<?php
require "./connection.php";

$rawId = isset($_GET['id']) ? $_GET['id'] : '0';
$id = (int)str_replace('#', '', $rawId);

$stmt = $conn->prepare("SELECT * FROM transactions WHERE id = ?;");
$stmt->bind_param("i", $id);
$stmt->execute();
$result = $stmt->get_result();

if (!$result) {
    echo json_encode([
        "result" => "error",
        "message" => "gagal mengambil detail transaksi."
    ]);
    $stmt->close();
    $conn->close();
    exit();
}

if ($transaction = $result->fetch_assoc()) {
    $sql2 = "SELECT * FROM transaction_items WHERE transaction_id = ?;";
    $stmt2 = $conn->prepare($sql2);
    $stmt2->bind_param("i", $transaction['id']);
    $stmt2->execute();
    $result2 = $stmt2->get_result();

    $items = array();
    if ($result2 && $result2->num_rows > 0) {
        while ($item = $result2->fetch_assoc()) {
            $items[] = $item;
        }
    }
    $stmt2->close();

    $transaction["items"] = $items;

    echo json_encode([
        "result" => "success",
        "data" => $transaction
    ]);
} else {
    echo json_encode([
        "result" => "error",
        "message" => "Transaksi tidak ditemukan."
    ]);
}

$stmt->close();
$conn->close();
?>