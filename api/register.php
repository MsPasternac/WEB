<?php
require_once 'config.php';

$data = json_decode(file_get_contents('php://input'), true);

if (!isset($data['name']) || !isset($data['email']) || !isset($data['password'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Все поля обязательны']);
    exit;
}

$name = trim($data['name']);
$email = trim($data['email']);
$password = password_hash($data['password'], PASSWORD_DEFAULT);

$stmt = $pdo->prepare("SELECT id FROM users WHERE email = ?");
$stmt->execute([$email]);

if ($stmt->fetch()) {
    http_response_code(400);
    echo json_encode(['error' => 'Email уже используется']);
    exit;
}

$stmt = $pdo->prepare("INSERT INTO users (name, email, password, reg_date) VALUES (?, ?, ?, NOW())");
$stmt->execute([$name, $email, $password]);
$userId = $pdo->lastInsertId();

$stmt = $pdo->prepare("SELECT id, name, email, bio, avatar, posts, followers, following, reg_date FROM users WHERE id = ?");
$stmt->execute([$userId]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

$_SESSION['user_id'] = $userId;

echo json_encode([
    'success' => true,
    'user' => $user
]);
?>