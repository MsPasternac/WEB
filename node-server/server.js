const express = require('express');
const cors = require('cors');
const path = require('path');
const mysql = require('mysql2');

const app = express();
const PORT = 3001;

console.log('🟡 Запуск сервера PhotoFeed...');

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true }));

// ===== ПОДКЛЮЧЕНИЕ К БАЗЕ ДАННЫХ =====
let db;
let isConnecting = false;

function handleDisconnect() {
    if (isConnecting) return;
    isConnecting = true;
    
    console.log('🔄 Подключение к базе данных...');
    
    db = mysql.createConnection({
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'photofeed_db',
        port: 3306,
        connectTimeout: 10000
    });

    db.connect(function(err) {
        isConnecting = false;
        if (err) {
            console.error('❌ Ошибка подключения к БД:', err.message);
            console.log('🔄 Повторная попытка через 3 секунды...');
            setTimeout(handleDisconnect, 3000);
        } else {
            console.log('✅ База данных MySQL подключена');
        }
    });

    db.on('error', function(err) {
        console.error('❌ Ошибка MySQL:', err.code);
        if (err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ECONNRESET' || err.code === 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR') {
            console.log('🔄 Соединение потеряно, переподключение...');
            handleDisconnect();
        } else {
            console.error('❌ Неизвестная ошибка MySQL:', err);
        }
    });
}

handleDisconnect();

// ===== ФУНКЦИЯ ДЛЯ ВЫПОЛНЕНИЯ ЗАПРОСОВ =====
function query(sql, params, retries = 3) {
    return new Promise((resolve, reject) => {
        const execute = (attempt) => {
            if (!db || db._closing || db._fatalError) {
                console.log('⚠️ Соединение не активно, переподключаемся...');
                handleDisconnect();
                if (attempt < retries) {
                    setTimeout(() => execute(attempt + 1), 2000);
                } else {
                    reject(new Error('Нет активного соединения с БД'));
                }
                return;
            }
            
            db.query(sql, params, (err, results) => {
                if (err) {
                    console.error(`❌ Ошибка запроса (попытка ${attempt + 1}/${retries}):`, err.code);
                    if ((err.code === 'PROTOCOL_CONNECTION_LOST' || err.code === 'ECONNRESET' || err.code === 'PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR') && attempt < retries) {
                        console.log(`🔄 Повтор запроса через 1 секунду...`);
                        handleDisconnect();
                        setTimeout(() => execute(attempt + 1), 1000);
                    } else {
                        reject(err);
                    }
                } else {
                    resolve(results);
                }
            });
        };
        execute(0);
    });
}

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
function getDeclension(count) {
    if (count % 10 === 1 && count % 100 !== 11) return 'тезка';
    if ([2,3,4].includes(count % 10) && ![12,13,14].includes(count % 100)) return 'тезки';
    return 'тезок';
}

// ==================== API МАРШРУТЫ ====================

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString(), database: db ? 'connected' : 'disconnected' });
});

app.get('/api/test', (req, res) => {
    res.json({ ok: true, message: 'API работает', time: new Date().toISOString() });
});

app.get('/api/check-name-smart/:name', async (req, res) => {
    const inputName = req.params.name.trim();
    console.log('🔍 Поиск для имени:', inputName);
    
    const nameAliases = {
        'евгений': ['женя', 'евген'],
        'евген': ['женя', 'евгений'],
        'женя': ['евгений', 'евген'],
        'александр': ['саша', 'саня', 'шура'],
        'саша': ['александр', 'саня', 'шура'],
        'саня': ['александр', 'саша', 'шура'],
        'алексей': ['лёша', 'алёша', 'лекса'],
        'лёша': ['алексей', 'алёша', 'лекса'],
        'алёша': ['алексей', 'лёша', 'лекса'],
        'дмитрий': ['дима', 'митя'],
        'дима': ['дмитрий', 'митя'],
        'митя': ['дмитрий', 'дима'],
        'владимир': ['вова', 'володя'],
        'вова': ['владимир', 'володя'],
        'володя': ['владимир', 'вова'],
        'елена': ['лена', 'ленуся'],
        'лена': ['елена', 'ленуся'],
        'елен': ['лена', 'ленуся'],
        'анастасия': ['настя', 'настюша'],
        'настя': ['анастасия', 'настюша'],
        'настюша': ['анастасия', 'настя'],
        'мария': ['маша', 'маруся'],
        'маша': ['мария', 'маруся'],
        'маруся': ['мария', 'маша'],
        'наталья': ['наташа', 'ната'],
        'наташа': ['наталья', 'ната'],
        'ната': ['наталья', 'наташа'],
        'екатерина': ['катя', 'катюша'],
        'катя': ['екатерина', 'катюша'],
        'катюша': ['екатерина', 'катя'],
        'ольга': ['оля', 'олька'],
        'оля': ['ольга', 'олька'],
        'татьяна': ['таня', 'танечка'],
        'таня': ['татьяна', 'танечка'],
        'сергей': ['сережа', 'серега'],
        'сережа': ['сергей', 'серега'],
        'серега': ['сергей', 'сережа']
    };
    
    const normalizedInput = inputName.toLowerCase();
    let searchNames = [normalizedInput];
    
    if (nameAliases[normalizedInput]) {
        searchNames = searchNames.concat(nameAliases[normalizedInput]);
    }
    
    for (const [fullName, aliases] of Object.entries(nameAliases)) {
        if (aliases.includes(normalizedInput) && !searchNames.includes(fullName)) {
            searchNames.push(fullName);
        }
    }
    
    searchNames = [...new Set(searchNames)];
    console.log('🔎 Ищем варианты:', searchNames);
    
    const placeholders = searchNames.map(() => '?').join(',');
    const querySql = `SELECT COUNT(*) as count FROM users WHERE LOWER(name) IN (${placeholders})`;
    
    try {
        const results = await query(querySql, searchNames);
        const count = results[0].count;
        console.log(`📊 Найдено тезок: ${count}`);
        
        let message = '';
        if (count === 0) {
            message = `✨ Вы первый с именем "${inputName}"!`;
        } else {
            const variants = searchNames.map(n => {
                if (n === normalizedInput) return inputName;
                return n.charAt(0).toUpperCase() + n.slice(1);
            });
            const uniqueVariants = [...new Set(variants)];
            if (uniqueVariants.length === 1) {
                message = `👥 Еще ${count} ${getDeclension(count)} с именем "${inputName}"`;
            } else {
                message = `👥 Найдено ${count} ${getDeclension(count)}: ` + uniqueVariants.join(', ');
            }
        }
        res.json({ count: count, message: message });
    } catch (err) {
        console.error('❌ Ошибка SQL:', err);
        res.status(500).json({ error: 'Ошибка БД: ' + err.message });
    }
});

app.get('/api/check-tag/:tag', async (req, res) => {
    const tag = req.params.tag.toLowerCase();
    try {
        const results = await query('SELECT id FROM users WHERE tag = ?', [tag]);
        res.json({ available: results.length === 0 });
    } catch (err) {
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.post('/api/register', async (req, res) => {
    const { name, tag, email, password, bio } = req.body;
    if (!name || !tag || !email || !password) {
        return res.status(400).json({ success: false, error: 'Заполните все поля' });
    }
    try {
        const tagCheck = await query('SELECT id FROM users WHERE tag = ?', [tag.toLowerCase()]);
        if (tagCheck.length > 0) return res.status(400).json({ success: false, error: 'Тег уже занят' });
        const emailCheck = await query('SELECT id FROM users WHERE email = ?', [email]);
        if (emailCheck.length > 0) return res.status(400).json({ success: false, error: 'Email уже используется' });
        const result = await query(
            'INSERT INTO users (name, tag, email, password, bio, reg_date) VALUES (?, ?, ?, ?, ?, NOW())',
            [name, tag.toLowerCase(), email, password, bio || 'Новый пользователь']
        );
        const users = await query(
            'SELECT id, name, tag, email, bio, avatar, background, background_type, posts, followers, following, reg_date FROM users WHERE id = ?',
            [result.insertId]
        );
        res.json({ success: true, user: users[0] });
    } catch (err) {
        console.error('Ошибка регистрации:', err);
        res.status(500).json({ success: false, error: 'Ошибка сервера' });
    }
});

app.post('/api/login', async (req, res) => {
    const { login, password } = req.body;
    if (!login || !password) {
        return res.status(400).json({ success: false, error: 'Введите логин и пароль' });
    }
    const searchLogin = login.replace('@', '');
    try {
        const results = await query(
            'SELECT id, name, tag, email, bio, avatar, background, background_type, posts, followers, following, reg_date, password FROM users WHERE email = ? OR tag = ?',
            [searchLogin, searchLogin]
        );
        if (results.length === 0) {
            return res.status(401).json({ success: false, error: 'Неверный логин или пароль' });
        }
        const user = results[0];
        if (user.password !== password) {
            return res.status(401).json({ success: false, error: 'Неверный логин или пароль' });
        }
        const { password: _, ...userWithoutPassword } = user;
        res.json({ success: true, user: userWithoutPassword });
    } catch (err) {
        console.error('❌ Ошибка БД:', err);
        res.status(500).json({ success: false, error: 'Ошибка сервера' });
    }
});

// ===== МАРШРУТЫ ДЛЯ ПОЛЬЗОВАТЕЛЕЙ =====
app.get('/api/users', async (req, res) => {
    try {
        const results = await query('SELECT id, name, tag, email, bio, avatar, background, background_type, posts, followers, following, reg_date FROM users', []);
        res.json(results);
    } catch (err) {
        console.error('❌ Ошибка получения пользователей:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.get('/api/users/:id', async (req, res) => {
    const userId = req.params.id;
    try {
        const results = await query('SELECT id, name, tag, email, bio, avatar, background, background_type, posts, followers, following, reg_date FROM users WHERE id = ?', [userId]);
        if (results.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
        res.json(results[0]);
    } catch (err) {
        console.error('❌ Ошибка получения пользователя:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.put('/api/users/:id', async (req, res) => {
    const userId = parseInt(req.params.id);
    const { name, bio, avatar, background, background_type } = req.body;
    if (!name) return res.status(400).json({ error: 'Имя обязательно' });
    try {
        const result = await query(
            'UPDATE users SET name = ?, bio = ?, avatar = ?, background = ?, background_type = ? WHERE id = ?',
            [name, bio || '', avatar || null, background || null, background_type || 'image', userId]
        );
        if (result.affectedRows === 0) return res.status(404).json({ error: 'Пользователь не найден' });
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка обновления пользователя:', err);
        res.status(500).json({ error: err.message });
    }
});

// ===== МАРШРУТЫ ДЛЯ ПОСТОВ =====
app.get('/api/posts', async (req, res) => {
    try {
        const results = await query(`SELECT p.*, u.name as user_name FROM posts p LEFT JOIN users u ON p.user_id = u.id ORDER BY p.created_at DESC`, []);
        res.json(results);
    } catch (err) {
        console.error('❌ Ошибка получения постов:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.get('/api/posts/:id', async (req, res) => {
    const postId = parseInt(req.params.id);
    try {
        const results = await query(`SELECT p.*, u.name as user_name FROM posts p LEFT JOIN users u ON p.user_id = u.id WHERE p.id = ?`, [postId]);
        if (results.length === 0) return res.status(404).json({ error: 'Пост не найден' });
        res.json(results[0]);
    } catch (err) {
        console.error('❌ Ошибка получения поста:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.post('/api/posts', async (req, res) => {
    const { userId, userName, caption, time, image, poll } = req.body;
    if (!userId || !userName) return res.status(400).json({ success: false, error: 'Не хватает данных' });
    let pollJson = poll && Array.isArray(poll) && poll.length > 0 ? JSON.stringify(poll) : null;
    try {
        const result = await query(
            'INSERT INTO posts (user_id, user_name, caption, image, poll, time, created_at) VALUES (?, ?, ?, ?, ?, ?, NOW())',
            [userId, userName, caption || '', image || null, pollJson, time || 'только что']
        );
        await query('UPDATE users SET posts = posts + 1 WHERE id = ?', [userId]);
        res.json({ success: true, id: result.insertId });
    } catch (err) {
        console.error('❌ Ошибка создания поста:', err);
        res.status(500).json({ success: false, error: err.message });
    }
});

app.put('/api/posts/:id', async (req, res) => {
    const postId = parseInt(req.params.id);
    const { caption, image } = req.body;
    const userId = req.body.userId;
    if (!userId) return res.status(401).json({ error: 'Не авторизован' });
    try {
        const post = await query('SELECT user_id FROM posts WHERE id = ?', [postId]);
        if (post.length === 0) return res.status(404).json({ error: 'Пост не найден' });
        if (post[0].user_id !== userId) return res.status(403).json({ error: 'Нет прав' });
        await query('UPDATE posts SET caption = ?, image = ? WHERE id = ?', [caption || '', image || null, postId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка обновления поста:', err);
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/posts/:id', async (req, res) => {
    const postId = parseInt(req.params.id);
    const { userId } = req.body;
    try {
        const post = await query('SELECT user_id FROM posts WHERE id = ?', [postId]);
        if (post.length === 0) return res.status(404).json({ error: 'Пост не найден' });
        if (post[0].user_id !== userId) return res.status(403).json({ error: 'Нет прав' });
        await query('DELETE FROM posts WHERE id = ?', [postId]);
        await query('UPDATE users SET posts = posts - 1 WHERE id = ?', [userId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка удаления поста:', err);
        res.status(500).json({ error: err.message });
    }
});

// ===== МАРШРУТЫ ДЛЯ КОММЕНТАРИЕВ =====
app.get('/api/posts/:postId/comments', async (req, res) => {
    const postId = parseInt(req.params.postId);
    try {
        const results = await query('SELECT * FROM comments WHERE post_id = ? ORDER BY created_at ASC', [postId]);
        res.json(results);
    } catch (err) {
        console.error('❌ Ошибка получения комментариев:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.post('/api/posts/:postId/comments', async (req, res) => {
    const postId = parseInt(req.params.postId);
    const { userId, text, parentId } = req.body;
    if (!userId || !text) return res.status(400).json({ error: 'Не хватает данных' });
    try {
        const user = await query('SELECT name FROM users WHERE id = ?', [userId]);
        if (user.length === 0) return res.status(404).json({ error: 'Пользователь не найден' });
        const result = await query(
            'INSERT INTO comments (post_id, user_id, user_name, text, parent_id, created_at) VALUES (?, ?, ?, ?, ?, NOW())',
            [postId, userId, user[0].name, text, parentId || null]
        );
        const comment = await query('SELECT * FROM comments WHERE id = ?', [result.insertId]);
        res.json(comment[0]);
    } catch (err) {
        console.error('❌ Ошибка добавления комментария:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.delete('/api/comments/:id', async (req, res) => {
    const commentId = parseInt(req.params.id);
    const { userId } = req.body;
    try {
        const comment = await query('SELECT user_id FROM comments WHERE id = ?', [commentId]);
        if (comment.length === 0) return res.status(404).json({ error: 'Комментарий не найден' });
        if (comment[0].user_id !== userId) return res.status(403).json({ error: 'Нет прав' });
        await query('DELETE FROM comments WHERE id = ?', [commentId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка удаления комментария:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

// ===== МАРШРУТЫ ДЛЯ УВЕДОМЛЕНИЙ =====
app.get('/api/notifications/:userId', async (req, res) => {
    const userId = parseInt(req.params.userId);
    try {
        const results = await query('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50', [userId]);
        res.json(results);
    } catch (err) {
        console.error('❌ Ошибка получения уведомлений:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.put('/api/notifications/:id/read', async (req, res) => {
    const notificationId = parseInt(req.params.id);
    try {
        await query('UPDATE notifications SET read = true WHERE id = ?', [notificationId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка обновления уведомления:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

// ===== МАРШРУТЫ ДЛЯ ПОДПИСОК =====
app.get('/api/friends/:userId', async (req, res) => {
    const userId = parseInt(req.params.userId);
    try {
        const tableCheck = await query("SHOW TABLES LIKE 'friends'");
        if (tableCheck.length === 0) {
            return res.json([]);
        }
        const results = await query('SELECT friend_id FROM friends WHERE user_id = ?', [userId]);
        res.json(results);
    } catch (err) {
        console.error('❌ Ошибка получения подписок:', err);
        res.json([]);
    }
});

app.post('/api/friends/add', async (req, res) => {
    const { userId, friendId } = req.body;
    try {
        await query('INSERT INTO friends (user_id, friend_id, created_at) VALUES (?, ?, NOW())', [userId, friendId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка добавления подписки:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

app.post('/api/friends/remove', async (req, res) => {
    const { userId, friendId } = req.body;
    try {
        await query('DELETE FROM friends WHERE user_id = ? AND friend_id = ?', [userId, friendId]);
        res.json({ success: true });
    } catch (err) {
        console.error('❌ Ошибка удаления подписки:', err);
        res.status(500).json({ error: 'Ошибка БД' });
    }
});

// ===== СОЗДАНИЕ ТАБЛИЦЫ FRIENDS ЕСЛИ ЕЁ НЕТ =====
async function ensureTablesExist() {
    try {
        const tableCheck = await query("SHOW TABLES LIKE 'friends'");
        if (tableCheck.length === 0) {
            console.log('📦 Создаю таблицу friends...');
            await query(`
                CREATE TABLE IF NOT EXISTS friends (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    user_id INT NOT NULL,
                    friend_id INT NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
                    FOREIGN KEY (friend_id) REFERENCES users(id) ON DELETE CASCADE,
                    UNIQUE KEY unique_friendship (user_id, friend_id)
                )
            `);
            console.log('✅ Таблица friends создана');
        }
    } catch (err) {
        console.error('❌ Ошибка создания таблицы friends:', err);
    }
}

setTimeout(() => {
    ensureTablesExist();
}, 2000);

// ===== СТАТИЧЕСКИЕ ФАЙЛЫ =====
const startPath = path.join(__dirname, '..', 'start');
const feedPath = path.join(__dirname, '..', 'feed');
const postPath = path.join(__dirname, '..', 'post');
const profilePath = path.join(__dirname, '..', 'profile');
const miniProfilePath = path.join(__dirname, '..', 'mini-profile');
const notificationsPath = path.join(__dirname, '..', 'notifications');

console.log('📁 Пути к статике:');
console.log('   start:', startPath);
console.log('   feed:', feedPath);
console.log('   post:', postPath);
console.log('   profile:', profilePath);
console.log('   mini-profile:', miniProfilePath);
console.log('   notifications:', notificationsPath);

// ===== МАРШРУТЫ ДЛЯ HTML СТРАНИЦ =====
app.get('/', (req, res) => {
    res.sendFile(path.join(startPath, 'index.html'));
});

app.get('/index.html', (req, res) => {
    res.sendFile(path.join(startPath, 'index.html'));
});

app.get('/register.html', (req, res) => {
    res.sendFile(path.join(startPath, 'register.html'));
});

app.get('/feed.html', (req, res) => {
    res.sendFile(path.join(feedPath, 'feed.html'));
});

app.get('/post.html', (req, res) => {
    res.sendFile(path.join(postPath, 'post.html'));
});

app.get('/create-post.html', (req, res) => {
    res.sendFile(path.join(postPath, 'create-post.html'));
});

app.get('/edit-post.html', (req, res) => {
    res.sendFile(path.join(postPath, 'edit-post.html'));
});

app.get('/profile.html', (req, res) => {
    res.sendFile(path.join(profilePath, 'profile.html'));
});

app.get('/edit-profile.html', (req, res) => {
    res.sendFile(path.join(profilePath, 'edit-profile.html'));
});

app.get('/notifications.html', (req, res) => {
    res.sendFile(path.join(notificationsPath, 'notifications.html'));
});

app.get('/namesakes.html', (req, res) => {
    res.sendFile(path.join(notificationsPath, 'namesakes.html'));
});
app.get('/feed/subscriptions.html', (req, res) => {
    res.sendFile(path.join(feedPath, 'subscriptions.html'));
});

// Раздаем статические папки
app.use(express.static(startPath));
app.use(express.static(feedPath));
app.use(express.static(postPath));
app.use(express.static(profilePath));
app.use(express.static(miniProfilePath));
app.use(express.static(notificationsPath));

// ===== ЗАПУСК =====
app.listen(PORT, () => {
    console.log('\n' + '='.repeat(60));
    console.log('🚀 СЕРВЕР PHOTOFeed УСПЕШНО ЗАПУЩЕН!');
    console.log('='.repeat(60));
    console.log(`📡 Порт: ${PORT}`);
    console.log(`📡 Регистрация: http://localhost:${PORT}/register.html`);
    console.log(`📡 Вход: http://localhost:${PORT}/`);
    console.log(`📡 Лента: http://localhost:${PORT}/feed.html`);
    console.log(`📡 Тёзки: http://localhost:${PORT}/namesakes.html`);
    console.log('='.repeat(60) + '\n');
});