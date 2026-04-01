<?php
require_once 'config.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Не авторизован']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['post_id']) || !isset($data['text'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Недостаточно данных']);
    exit;
}

$userId = $_SESSION['user_id'];
$postId = $data['post_id'];
$text = trim($data['text']);

$stmt = $pdo->prepare("SELECT name FROM users WHERE id = ?");
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

$stmt = $pdo->prepare("INSERT INTO comments (post_id, user_id, user_name, text, time, created_at) 
                       VALUES (?, ?, ?, ?, 'только что', NOW())");
$stmt->execute([$postId, $userId, $user['name'], $text]);

$commentId = $pdo->lastInsertId();

$stmt = $pdo->prepare("SELECT * FROM comments WHERE id = ?");
$stmt->execute([$commentId]);
$comment = $stmt->fetch(PDO::FETCH_ASSOC);

echo json_encode(['success' => true, 'comment' => $comment]);
?>