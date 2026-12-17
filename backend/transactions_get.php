<?php
require "./connection.php";

$sql = "SELECT * FROM transactions ORDER BY id;";
$result = $conn->query($sql);

if (!$result) {
    echo json_encode([
        "result" => "error",
        "message" => "gagal mengambil data transaksi."
    ]);

    $conn->close();
    exit();
}

$data = array();

if ($result->num_rows > 0) {
    while ($transaction = $result->fetch_assoc()) {
        $sql2 = "SELECT * FROM transaction_items WHERE transaction_id = ?;";
        $stmt = $conn->prepare($sql2);
        $stmt->bind_param("i", $transaction['id']);
        $stmt->execute();
        $result2 = $stmt->get_result();

        if (!$result2) {
            echo json_encode([
                "result" => "error",
                "message" => "gagal mengambil data detail transaksi."
            ]);

            $conn->close();
            exit();
        }

        $items = array();

        if ($result2->num_rows > 0) {
            while ($item = $result2->fetch_assoc()) {
                $items[] = $item;
            }
        }

        $transaction["items"] = $items;
        $data[] = $transaction;

	$stmt->close();
    }
}

echo json_encode([
    "result" => "success",
    "data" => $data
]);

$conn->close();
?>