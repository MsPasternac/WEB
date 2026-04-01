<?php
require_once 'config.php';

if (!isset($_SESSION['user_id'])) {
    http_response_code(401);
    echo json_encode(['error' => 'Не авторизован']);
    exit;
}

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['caption'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Текст поста обязателен']);
    exit;
}

$userId = $_SESSION['user_id'];
$caption = trim($data['caption']);
$image = $data['image'] ?? null;

$stmt = $pdo->prepare("SELECT name FROM users WHERE id = ?");
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

$stmt = $pdo->prepare("INSERT INTO posts (user_id, user_name, image, caption, time, created_at) 
                       VALUES (?, ?, ?, ?, 'только что', NOW())");
$stmt->execute([$userId, $user['name'], $image, $caption]);

$postId = $pdo->lastInsertId();

$pdo->prepare("UPDATE users SET posts = posts + 1 WHERE id = ?")->execute([$userId]);

$stmt = $pdo->prepare("SELECT * FROM posts WHERE id = ?");
$stmt->execute([$postId]);
$post = $stmt->fetch(PDO::FETCH_ASSOC);
$post['comments'] = [];

echo json_encode(['success' => true, 'post' => $post]);
?>