<?php
require "./connection.php";

date_default_timezone_set('Asia/Jakarta');

$itemsJson = isset($_POST['items']) ? $_POST['items'] : '';
$items = json_decode($itemsJson, true);

if (!is_array($items) || count($items) === 0) {
    echo json_encode([
        "result" => "error",
        "message" => "Keranjang kosong atau format tidak valid."
    ]);
    $conn->close();
    exit();
}

$conn->begin_transaction();

try {
    $grandTotal = 0;
    $validatedItems = array();

    foreach ($items as $it) {
        $rawId = isset($it['productId']) ? (string)$it['productId'] : '';
        $qty = isset($it['qty']) ? (int)$it['qty'] : 0;

        if ($qty <= 0) {
            throw new Exception("Jumlah beli (qty) harus lebih dari 0.");
        }

        $numericId = (int)preg_replace('/[^0-9]/', '', $rawId);

        $stmtProd = $conn->prepare("SELECT * FROM products WHERE id = ? FOR UPDATE;");
        $stmtProd->bind_param("i", $numericId);
        $stmtProd->execute();
        $resProd = $stmtProd->get_result();
        $prod = $resProd->fetch_assoc();
        $stmtProd->close();

        if (!$prod) {
            throw new Exception("Produk dengan ID " . $rawId . " tidak ditemukan.");
        }
        if ((int)$prod['stock'] < $qty) {
            throw new Exception("Stok tidak mencukupi untuk " . $prod['name'] . " (sisa: " . $prod['stock'] . ").");
        }

        $buyPrice = (int)$prod['buyPrice'];
        $sellPrice = (int)$prod['sellPrice'];
        $profitUnit = $sellPrice - $buyPrice;
        $subtotal = $sellPrice * $qty;
        $grandTotal += $subtotal;

        $formattedProductId = (strpos($rawId, 'P') === 0)
            ? $rawId
            : ('P' . str_pad((string)$numericId, 3, '0', STR_PAD_LEFT));

        $validatedItems[] = [
            "numericId" => $numericId,
            "productId" => $formattedProductId,
            "name" => $prod['name'],
            "brand" => $prod['brand'],
            "net" => $prod['net'],
            "buyPrice" => $buyPrice,
            "sellPrice" => $sellPrice,
            "profit" => $profitUnit,
            "qty" => $qty,
            "subtotal" => $subtotal
        ];
    }

    $nowWib = date('Y-m-d H:i:s');
    $stmtTrx = $conn->prepare("INSERT INTO transactions (date, total) VALUES (?, ?);");
    $stmtTrx->bind_param("si", $nowWib, $grandTotal);
    if (!$stmtTrx->execute()) {
        throw new Exception("Gagal menyimpan data transaksi.");
    }
    $newTrxId = $conn->insert_id;
    $stmtTrx->close();

    $stmtDetail = $conn->prepare("INSERT INTO transaction_items (transaction_id, productid, name, brand, net, buyPrice, sellPrice, profit, qty, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);");
    $stmtStock = $conn->prepare("UPDATE products SET stock = stock - ? WHERE id = ?;");

    foreach ($validatedItems as $v) {
        $stmtDetail->bind_param(
            "issssiiiii",
            $newTrxId,
            $v['productId'],
            $v['name'],
            $v['brand'],
            $v['net'],
            $v['buyPrice'],
            $v['sellPrice'],
            $v['profit'],
            $v['qty'],
            $v['subtotal']
        );
        if (!$stmtDetail->execute()) {
            throw new Exception("Gagal menyimpan item transaksi.");
        }

        $stmtStock->bind_param("ii", $v['qty'], $v['numericId']);
        if (!$stmtStock->execute()) {
            throw new Exception("Gagal mengurangi stok produk.");
        }
    }
    $stmtDetail->close();
    $stmtStock->close();

    $conn->commit();
    echo json_encode([
        "result" => "success",
        "id" => (string)$newTrxId
    ]);

} catch (Exception $e) {
    $conn->rollback();
    echo json_encode([
        "result" => "error",
        "message" => $e->getMessage()
    ]);
}

$conn->close();
?>