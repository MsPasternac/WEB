<?php
require_once 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

$stmt = $pdo->prepare("INSERT INTO comments (post_id, user_id, user_name, text, time, created_at) 
                       VALUES (?, ?, ?, ?, ?, NOW())");
$stmt->execute([
    $data['post_id'],
    $data['user_id'],
    $data['user_name'],
    $data['text'],
    $data['time'] ?? 'только что'
]);

echo json_encode(['success' => true]);
?>