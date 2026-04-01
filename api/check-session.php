<?php
require_once 'config.php';

if (!isset($_SESSION['user_id'])) {
    echo json_encode(['authenticated' => false]);
    exit;
}

$stmt = $pdo->prepare("SELECT id, name, email, bio, avatar, posts, followers, following, reg_date FROM users WHERE id = ?");
$stmt->execute([$_SESSION['user_id']]);
$user = $stmt->fetch(PDO::FETCH_ASSOC);

if ($user) {
    echo json_encode([
        'authenticated' => true,
        'user' => $user
    ]);
} else {
    session_destroy();
    echo json_encode(['authenticated' => false]);
}
?>