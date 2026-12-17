<?php
// File bersama: dipanggil semua endpoint untuk header & koneksi MySQL

// config CORS & JSON format
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: *");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

// Browser kirim preflight OPTIONS dulu (CORS), cukup balas kosong
if($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit();
}

// Get database credentials from config.local.php
require __DIR__ . '/config.local.php';

// Matikan exception mysqli, error dicek manual lewat if
mysqli_report(MYSQLI_REPORT_OFF);

// Buka koneksi ke database MySQL, dipakai lewat variabel $conn
$conn=new mysqli($db_host, $db_user, $db_password, $db_name);

// check failed connection
if ($conn->connect_error) {
    http_response_code(500);
    // change php to json response
    echo json_encode([
            "result" => "error",
            "message" => "koneksi database gagal"
    ]);
    exit();
}

?>