<?php
require_once 'config.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    // Получение всех постов
    $stmt = $pdo->query("SELECT p.*, u.name as author_name FROM posts p 
                         JOIN users u ON p.user_id = u.id 
                         ORDER BY p.created_at DESC");
    $posts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Получаем комментарии для каждого поста
    foreach ($posts as &$post) {
        $stmt = $pdo->prepare("SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC");
        $stmt->execute([$post['id']]);
        $post['comments'] = $stmt->fetchAll(PDO::FETCH_ASSOC);
    }
    
    echo json_encode($posts);
    
} elseif ($method === 'POST') {
    // Создание нового поста
    $data = json_decode(file_get_contents('php://input'), true);
    
    $stmt = $pdo->prepare("INSERT INTO posts (user_id, user_name, image, caption, poll, poll_votes, voted_users, time, created_at) 
                           VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())");
    
    $poll = isset($data['poll']) ? json_encode($data['poll']) : null;
    $pollVotes = isset($data['pollVotes']) ? json_encode($data['pollVotes']) : null;
    $votedUsers = isset($data['votedUsers']) ? json_encode($data['votedUsers']) : null;
    
    $stmt->execute([
        $data['userId'],
        $data['userName'],
        $data['image'],
        $data['caption'],
        $poll,
        $pollVotes,
        $votedUsers,
        $data['time'] ?? 'только что'
    ]);
    
    $postId = $pdo->lastInsertId();
    
    // Обновляем счетчик постов пользователя
    $pdo->prepare("UPDATE users SET posts = posts + 1 WHERE id = ?")->execute([$data['userId']]);
    
    echo json_encode(['success' => true, 'id' => $postId]);
}
?>