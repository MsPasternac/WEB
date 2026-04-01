// profile/js/profile.js - полная версия с поддержкой чужих профилей

console.log('🔵 profile.js загружен');

let profileCurrentUser = null;
let profileViewUser = null; // Пользователь, чей профиль сейчас открыт

const bgImage = document.getElementById('bgImage');
const bgVideo = document.getElementById('bgVideo');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const versionBtn = document.getElementById('versionBtn');

// ===== ПОЛУЧИТЬ ЦВЕТ ПОЛЬЗОВАТЕЛЯ =====
function getUserColor(userId) {
    const savedColor = localStorage.getItem(`borderColor_${userId}`);
    if (savedColor) return savedColor;
    return '#8B0000';
}

// ===== ФУНКЦИЯ АВАТАРА =====
function setAvatar(container, user) {
    if (!container) return;
    container.innerHTML = '';
    const letter = (user.name || 'U')[0].toUpperCase();
    
    console.log('🎨 Устанавливаем аватар для:', user.name, 'avatar:', user.avatar);
    
    if (user.avatar && user.avatar !== 'null' && user.avatar !== '') {
        const img = document.createElement('img');
        img.src = user.avatar;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover';
        img.onerror = () => {
            console.error('❌ Ошибка загрузки аватара:', user.avatar);
            container.innerHTML = `<div class="default-avatar">${letter}</div>`;
        };
        img.onload = () => console.log('✅ Аватар загружен');
        container.appendChild(img);
    } else {
        console.log('📝 Нет аватара, показываем букву');
        container.innerHTML = `<div class="default-avatar">${letter}</div>`;
    }
}

// ===== ПРИМЕНЕНИЕ ЦВЕТА ОБВОДКИ =====
function applyBorderColor() {
    if (!profileViewUser) return;
    const color = getUserColor(profileViewUser.id);
    
    const profileAvatar = document.querySelector('.profile-avatar');
    if (profileAvatar) profileAvatar.style.border = `3px solid ${color}`;
    
    const miniAvatar = document.querySelector('.profile-mini-avatar');
    if (miniAvatar) miniAvatar.style.borderColor = color;
    
    const profileName = document.getElementById('profile-name');
    if (profileName) profileName.style.color = color;
}

// ===== ПРИМЕНЕНИЕ ФОНА =====
function applyUserBackground(user) {
    if (!user) return;
    
    const img = document.getElementById('bgImage');
    const vid = document.getElementById('bgVideo');
    const ov = document.getElementById('overlay');
    
    console.log('🎨 Применяем фон для:', user.name);
    console.log('📦 Данные фона:', user.background);
    console.log('📦 Тип фона:', user.background_type);
    
    if (img) img.style.display = 'none';
    if (vid) vid.style.display = 'none';
    
    // Проверяем фон из данных пользователя
    if (user.background && user.background !== 'null' && user.background !== '') {
        const isVideo = user.background_type === 'video' || 
                        user.background_type === 'gif' || 
                        /\.(mp4|webm|ogg|gif)$/i.test(user.background);
        
        if (isVideo && vid) {
            vid.src = user.background;
            vid.style.display = 'block';
            vid.play().catch(e => console.log('Автовоспроизведение заблокировано:', e));
            console.log('🎬 Видео фон применен');
        } else if (img) {
            img.src = user.background;
            img.style.display = 'block';
            img.classList.add('active');
            console.log('🖼️ Изображение фона применено');
        }
        if (ov) ov.style.background = 'rgba(0, 0, 0, 0.5)';
    } else {
        console.log('❌ Нет фона у пользователя');
        if (ov) ov.style.background = 'rgba(0, 0, 0, 0)';
    }
}

// ===== ЗАГРУЗКА ТЕКУЩЕГО ПОЛЬЗОВАТЕЛЯ =====
async function loadCurrentUser() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        window.location.href = '/index.html';
        return false;
    }
    
    try {
        const res = await fetch(`/api/users/${userId}`);
        const user = await res.json();
        profileCurrentUser = user;
        
        // Обновляем боковую панель (свой профиль)
        const miniAvatar = document.getElementById('profile-mini-avatar');
        if (miniAvatar) setAvatar(miniAvatar, user);
        
        const sidebarName = document.getElementById('sidebar-name');
        if (sidebarName) sidebarName.textContent = user.name;
        
        return true;
    } catch (error) {
        console.error('Ошибка загрузки текущего пользователя:', error);
        return false;
    }
}

// ===== ЗАГРУЗКА ПРОФИЛЯ (своего или чужого) =====
async function loadProfileUser() {
    const urlParams = new URLSearchParams(window.location.search);
    const userId = urlParams.get('id');
    
    let targetUserId = userId;
    let isOwnProfile = false;
    
    if (!targetUserId) {
        // Свой профиль
        targetUserId = localStorage.getItem('currentUserId');
        isOwnProfile = true;
    } else {
        // Чужой профиль
        isOwnProfile = targetUserId == localStorage.getItem('currentUserId');
    }
    
    if (!targetUserId) {
        window.location.href = '/index.html';
        return false;
    }
    
    try {
        const res = await fetch(`/api/users/${targetUserId}`);
        const user = await res.json();
        profileViewUser = user;
        
        console.log(`📱 Загружен ${isOwnProfile ? 'свой' : 'чужой'} профиль:`, user.name);
        
        // Заполняем данные
        document.getElementById('profile-name').textContent = user.name;
        document.getElementById('profile-tag').textContent = `@${user.tag || user.name.toLowerCase()}`;
        document.getElementById('profile-bio').textContent = user.bio || 'Нет описания';
        document.getElementById('profile-posts').textContent = user.posts || 0;
        document.getElementById('profile-followers').textContent = user.followers || 0;
        document.getElementById('profile-following').textContent = user.following || 0;
        
        // Аватар
        const avatarDiv = document.getElementById('profile-avatar');
        setAvatar(avatarDiv, user);
        
        // Применяем цвет обводки
        applyBorderColor();
        
        // Применяем фон (только для своего профиля, у чужих не применяем)
        if (isOwnProfile) {
            applyUserBackground(user);
        } else {
            // Для чужого профиля используем стандартный фон
            const img = document.getElementById('bgImage');
            const ov = document.getElementById('overlay');
            if (img) img.style.display = 'none';
            if (ov) ov.style.background = 'rgba(0, 0, 0, 0)';
        }
        
        // Загружаем посты
        await loadPosts(user.id, getUserColor(user.id));
        
        // Скрываем/показываем кнопку редактирования
        const editBtn = document.querySelector('a[href="/edit-profile.html"]');
        if (editBtn) {
            editBtn.style.display = isOwnProfile ? 'flex' : 'none';
        }
        
        return true;
    } catch (error) {
        console.error('Ошибка загрузки профиля:', error);
        alert('Ошибка загрузки профиля');
        return false;
    }
}

// ===== ЗАГРУЗКА ПОСТОВ =====
async function loadPosts(userId, userColor) {
    const container = document.getElementById('posts-grid');
    if (!container) return;
    
    container.innerHTML = '<div class="empty-state">Загрузка...</div>';
    
    try {
        const res = await fetch('/api/posts');
        const posts = await res.json();
        const userPosts = posts.filter(p => p.user_id == userId);
        
        if (userPosts.length === 0) {
            container.innerHTML = '<div class="empty-state">📭 Нет постов</div>';
            return;
        }
        
        userPosts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
        container.innerHTML = '';
        
        userPosts.forEach((post, index) => {
            const card = document.createElement('div');
            card.className = 'post-card';
            card.style.setProperty('--post-color', userColor);
            card.style.animationDelay = `${index * 0.05}s`;
            card.onclick = () => window.location.href = `/post.html?id=${post.id}`;
            
            if (post.image) {
                card.innerHTML = `
                    <div class="post-card-header">
                        <div class="post-card-avatar" onclick="event.stopPropagation(); showMiniProfile(${post.user_id})">
                            <div class="default-avatar">${(post.user_name || 'U')[0].toUpperCase()}</div>
                        </div>
                        <div class="post-card-info">
                            <div class="post-card-author">${escapeHtml(post.user_name)}</div>
                            <div class="post-card-date">${formatDate(post.created_at)}</div>
                        </div>
                    </div>
                    <img src="${post.image}" class="post-image" onclick="event.stopPropagation(); enlargeImage('${post.image}')">
                    <div class="post-card-content">${escapeHtml(post.caption || '')}</div>
                    <div class="post-card-footer">
                    </div>
                `;
            } else {
                const text = (post.caption || 'Пост без текста').substring(0, 120);
                card.innerHTML = `
                    <div class="post-card-header">
                        <div class="post-card-avatar" onclick="event.stopPropagation(); showMiniProfile(${post.user_id})">
                            <div class="default-avatar">${(post.user_name || 'U')[0].toUpperCase()}</div>
                        </div>
                        <div class="post-card-info">
                            <div class="post-card-author">${escapeHtml(post.user_name)}</div>
                            <div class="post-card-date">${formatDate(post.created_at)}</div>
                        </div>
                    </div>
                    <div class="post-content">${escapeHtml(text)}</div>
                `;
            }
            
            container.appendChild(card);
        });
        
        // Загружаем аватары авторов постов
        const avatarDivs = document.querySelectorAll('.post-card-avatar');
        avatarDivs.forEach((div, idx) => {
            const post = userPosts[idx];
            if (post && post.user_avatar && post.user_avatar !== 'null' && post.user_avatar !== '') {
                const img = document.createElement('img');
                img.src = post.user_avatar;
                img.style.cssText = 'width:100%;height:100%;object-fit:cover';
                img.onload = () => {
                    div.innerHTML = '';
                    div.appendChild(img);
                };
            }
        });
        
    } catch (error) {
        console.error(error);
        container.innerHTML = '<div class="empty-state">❌ Ошибка загрузки</div>';
    }
}

// ===== ФОРМАТИРОВАНИЕ ДАТЫ =====
function formatDate(dateStr) {
    if (!dateStr) return 'только что';
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now - date;
    if (diff < 60000) return 'только что';
    if (diff < 3600000) return `${Math.floor(diff / 60000)} мин назад`;
    if (diff < 86400000) return `${Math.floor(diff / 3600000)} ч назад`;
    return date.toLocaleDateString();
}

// ===== УВЕДОМЛЕНИЯ =====
async function loadNotifications() {
    if (!profileCurrentUser) return;
    try {
        const response = await fetch(`/api/notifications/${profileCurrentUser.id}`);
        const notifications = await response.json();
        const unreadCount = notifications.filter(n => !n.read).length;
        const badge = document.getElementById('notification-badge');
        if (badge) badge.textContent = unreadCount;
        
        const btn = document.getElementById('notifications-btn');
        if (btn) {
            btn.onclick = () => {
                let message = '🔔 УВЕДОМЛЕНИЯ\n\n';
                if (notifications.length === 0) {
                    message += 'Нет уведомлений';
                } else {
                    notifications.slice(0, 5).forEach(n => {
                        message += `${n.text || 'Новое уведомление'}\n   ${new Date(n.created_at).toLocaleString()}\n`;
                        message += n.read ? '   ✓ Прочитано\n\n' : '   ● Новое\n\n';
                    });
                }
                alert(message);
            };
        }
    } catch (error) {
        console.error('Ошибка загрузки уведомлений:', error);
    }
}

// ===== ТЕЗКИ =====
async function loadNamesakes() {
    if (!profileCurrentUser) return;
    try {
        const response = await fetch('/api/users');
        const users = await response.json();
        const namesakes = users.filter(u => u.name === profileCurrentUser.name && u.id !== profileCurrentUser.id);
        const badge = document.getElementById('namesake-badge');
        if (badge) badge.textContent = namesakes.length;
        
        const btn = document.getElementById('namesake-btn');
        if (btn) {
            btn.onclick = () => {
                if (namesakes.length === 0) {
                    alert('✨ Тезок не найдено');
                } else {
                    const list = namesakes.map(u => `@${u.tag || u.name}`).join('\n');
                    alert(`👥 Найдено тезок: ${namesakes.length}\n\n${list}`);
                }
            };
        }
    } catch (error) {
        console.error('Ошибка поиска тезок:', error);
    }
}

// ===== ПОКАЗАТЬ МИНИ-ПРОФИЛЬ =====
async function showMiniProfile(userId) {
    if (!userId) return;
    
    try {
        const response = await fetch(`/api/users/${userId}`);
        const user = await response.json();
        
        const userColor = getUserColor(user.id);
        
        const overlayDiv = document.createElement('div');
        overlayDiv.className = 'mini-profile-overlay';
        
        const modal = document.createElement('div');
        modal.className = 'mini-profile-modal';
        modal.style.setProperty('--modal-color', userColor);
        
        const firstLetter = (user.name || 'U')[0].toUpperCase();
        
        modal.innerHTML = `
            <button class="mini-profile-close">&times;</button>
            <div class="mini-profile-avatar-lg" id="miniProfileAvatar">
                ${user.avatar && user.avatar !== 'null' && user.avatar !== '' ? 
                    `<img src="${user.avatar}" alt="avatar">` : 
                    `<div class="default-avatar">${firstLetter}</div>`}
            </div>
            <div class="mini-profile-name-lg">${escapeHtml(user.name)}</div>
            <div class="mini-profile-tag-lg">@${escapeHtml(user.tag || user.name.toLowerCase())}</div>
            <div class="mini-profile-bio-lg">${escapeHtml(user.bio || 'Нет описания')}</div>
            <div class="mini-profile-stats">
                <div><div class="number">${user.posts || 0}</div><div class="label">постов</div></div>
                <div><div class="number">${user.followers || 0}</div><div class="label">подписчиков</div></div>
                <div><div class="number">${user.following || 0}</div><div class="label">подписок</div></div>
            </div>
            <div class="mini-profile-buttons">
                <button class="mini-profile-btn" onclick="viewProfile(${user.id})">📱 Профиль</button>
                <button class="mini-profile-btn primary" onclick="closeMiniProfile()">✖ Закрыть</button>
            </div>
        `;
        
        overlayDiv.appendChild(modal);
        document.body.appendChild(overlayDiv);
        
        const closeBtn = modal.querySelector('.mini-profile-close');
        closeBtn.onclick = () => closeMiniProfile();
        overlayDiv.onclick = (e) => { if (e.target === overlayDiv) closeMiniProfile(); };
        
        if (user.avatar && user.avatar !== 'null' && user.avatar !== '') {
            const avatarDiv = document.getElementById('miniProfileAvatar');
            if (avatarDiv) {
                const img = document.createElement('img');
                img.src = user.avatar;
                img.onload = () => { avatarDiv.innerHTML = ''; avatarDiv.appendChild(img); };
                img.onerror = () => { avatarDiv.innerHTML = `<div class="default-avatar">${firstLetter}</div>`; };
            }
        }
        
        window.closeMiniProfile = () => { if (document.body.contains(overlayDiv)) document.body.removeChild(overlayDiv); };
        window.viewProfile = (id) => { window.location.href = `/profile.html?id=${id}`; };
    } catch (error) {
        console.error('Ошибка загрузки мини-профиля:', error);
    }
}

function escapeHtml(s) {
    if (!s) return '';
    return String(s).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

// ===== УВЕЛИЧЕНИЕ ИЗОБРАЖЕНИЯ =====
function enlargeImage(src) {
    const modal = document.createElement('div');
    modal.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,0.9);display:flex;align-items:center;justify-content:center;z-index:1000;cursor:pointer';
    const img = document.createElement('img');
    img.src = src;
    img.style.cssText = 'max-width:90%;max-height:90%;border-radius:10px';
    modal.appendChild(img);
    modal.onclick = () => modal.remove();
    document.body.appendChild(modal);
}

// ===== ВЫХОД =====
function logout() {
    if (confirm('Выйти из аккаунта?')) {
        localStorage.removeItem('currentUser');
        localStorage.removeItem('currentUserId');
        window.location.href = '/index.html';
    }
}

// ===== ФОН (кинорежим) =====
function updateStyles() {
    const saved = localStorage.getItem('bgActive') === 'true';
    if (saved) {
        if (bgToggleBtn) bgToggleBtn.className = 'bg-toggle-btn glass';
        if (versionBtn) versionBtn.style.background = 'rgba(255,255,255,0.1)';
    } else {
        if (bgToggleBtn) bgToggleBtn.className = 'bg-toggle-btn normal';
        if (versionBtn) versionBtn.style.background = 'rgba(0,0,0,0.5)';
    }
}

const savedBg = localStorage.getItem('bgActive');
if (savedBg === 'true') {
    document.body.classList.add('bg-active');
    if (bgImage) { 
        bgImage.src = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif'; 
        bgImage.classList.add('active'); 
    }
    if (overlay) overlay.style.background = 'rgba(0,0,0,0.5)';
}
updateStyles();

if (bgToggleBtn) {
    bgToggleBtn.addEventListener('click', () => {
        const newState = localStorage.getItem('bgActive') !== 'true';
        localStorage.setItem('bgActive', newState);
        if (newState) {
            document.body.classList.add('bg-active');
            if (bgImage) { 
                bgImage.src = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif'; 
                bgImage.classList.add('active'); 
            }
            if (overlay) overlay.style.background = 'rgba(0,0,0,0.5)';
        } else {
            document.body.classList.remove('bg-active');
            if (bgImage) bgImage.classList.remove('active');
            if (overlay) overlay.style.background = 'rgba(0,0,0,0)';
        }
        updateStyles();
    });
}

// ===== ЗАПУСК =====
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Загрузка страницы профиля...');
    
    const loaded = await loadCurrentUser();
    if (loaded) {
        await loadProfileUser();
        await loadNotifications();
        await loadNamesakes();
    }
});

// Глобальные функции
window.logout = logout;
window.showMiniProfile = showMiniProfile;
window.enlargeImage = enlargeImage;