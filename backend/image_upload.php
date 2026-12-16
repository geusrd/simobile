<?php
header("Access-Control-Allow-Origin: *");

// get base64 string
$base64Image = $_POST['base64'];

// remove data URI prefix (e.g., 'data:image/png;base64,')
list($type, $base64Image) = explode(';', $base64Image);
list(, $base64Image) = explode(',', $base64Image);

// decode base64 string to binary data
$imageData = base64_decode($base64Image);

// set a filename
$words = preg_split('/\s+/', $_POST['name'], -1, PREG_SPLIT_NO_EMPTY);
$filename = "";

foreach($words as $word) {
    $filename .= $word;
}

$filename .= '.png';

// specify directory to save image
$savePath = 'images/';
if (file_put_contents($savePath . $filename, $imageData) !== false) {
    echo json_encode([
        "result" => "success",
	"url" => $savePath . $filename
    ]);
} else {
    echo json_encode([
        "result" => "error",
        "message" => "gagal menyimpan foto."
    ]);
}