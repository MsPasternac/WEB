<?php
require_once 'config.php';

$stmt = $pdo->query("SELECT p.*, u.name as author_name, u.avatar as author_avatar 
                     FROM posts p 
                     JOIN users u ON p.user_id = u.id 
                     ORDER BY p.created_at DESC LIMIT 20");
$posts = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Получаем комментарии для каждого поста
foreach ($posts as &$post) {
    $stmt = $pdo->prepare("SELECT c.*, u.name as user_name, u.avatar as user_avatar 
                           FROM comments c 
                           JOIN users u ON c.user_id = u.id 
                           WHERE c.post_id = ? 
                           ORDER BY c.created_at ASC");
    $stmt->execute([$post['id']]);
    $post['comments'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
}

echo json_encode($posts);
?>