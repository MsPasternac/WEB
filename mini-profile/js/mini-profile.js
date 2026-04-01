// mini-profile/js/mini-profile.js

console.log('🚀 mini-profile.js загружен');

let currentUser = null;

// Загрузка текущего пользователя
async function loadCurrentUser() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) return null;
    
    try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) throw new Error();
        currentUser = await res.json();
        console.log('✅ Текущий пользователь:', currentUser.name);
        return currentUser;
    } catch (e) {
        console.error('Ошибка:', e);
        return null;
    }
}

// Показать мини-профиль
window.showMiniProfile = async function(userId) {
    console.log('🔍 showMiniProfile вызван, userId:', userId);
    
    if (!userId) {
        console.error('❌ userId не передан');
        return;
    }
    
    try {
        // Загружаем данные пользователя
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) throw new Error('Пользователь не найден');
        const user = await res.json();
        console.log('✅ Данные пользователя:', user);
        
        // Получаем цвет пользователя
        const userColor = localStorage.getItem(`borderColor_${userId}`) || '#8B0000';
        
        // Загружаем посты
        const postsRes = await fetch('/api/posts');
        const posts = await postsRes.json();
        const userPosts = posts.filter(p => p.user_id == userId);
        
        // Проверяем подписку
        let isFollowing = false;
        if (currentUser && currentUser.id !== userId) {
            const friends = JSON.parse(localStorage.getItem('friends')) || [];
            isFollowing = friends.some(f => f.user_id === currentUser.id && f.friend_id === userId);
        }
        
        // Удаляем старые окна
        const oldOverlay = document.querySelector('.mini-profile-overlay');
        const oldProfile = document.querySelector('.mini-profile');
        if (oldOverlay) oldOverlay.remove();
        if (oldProfile) oldProfile.remove();
        
        // Создаем overlay
        const overlay = document.createElement('div');
        overlay.className = 'mini-profile-overlay';
        overlay.onclick = () => hideMiniProfile();
        document.body.appendChild(overlay);
        
        // Создаем профиль
        const profile = document.createElement('div');
        profile.className = 'mini-profile';
        
        // Аватар
        const firstLetter = (user.name || 'U')[0].toUpperCase();
        const avatarHtml = user.avatar 
            ? `<img src="${user.avatar}" alt="avatar">` 
            : `<div class="default-avatar">${firstLetter}</div>`;
        
        // Кнопка подписки
        let followBtnHtml = '';
        if (currentUser && currentUser.id !== userId) {
            if (isFollowing) {
                followBtnHtml = `<button class="mini-profile-btn unfollow" onclick="unfollowUser(${userId})">✓ Подписан</button>`;
            } else {
                followBtnHtml = `<button class="mini-profile-btn follow" onclick="followUser(${userId})">+ Подписаться</button>`;
            }
        }
        
        // Дата регистрации
        const regDate = user.reg_date ? new Date(user.reg_date).toLocaleDateString() : 'недавно';
        
        profile.innerHTML = `
            <div class="mini-profile-close" onclick="hideMiniProfile()">✕</div>
            <div class="mini-profile-avatar" style="border-color: ${userColor};">${avatarHtml}</div>
            <div class="mini-profile-name">${escapeHtml(user.name)}</div>
            <div class="mini-profile-tag">@${escapeHtml(user.tag || 'user')}</div>
            <div class="mini-profile-bio">${escapeHtml(user.bio || 'Нет описания')}</div>
            <div class="mini-profile-reg-date">📅 Зарегистрирован: ${regDate}</div>
            <div class="mini-profile-stats">
                <div class="mini-stat"><span class="mini-stat-value">${userPosts.length}</span><span class="mini-stat-label">постов</span></div>
                <div class="mini-stat"><span class="mini-stat-value">${user.followers || 0}</span><span class="mini-stat-label">подписчиков</span></div>
                <div class="mini-stat"><span class="mini-stat-value">${user.following || 0}</span><span class="mini-stat-label">подписок</span></div>
            </div>
            <div class="mini-profile-actions">
                ${followBtnHtml}
                <button class="mini-profile-btn profile" onclick="viewFullProfile(${userId})">👤 Перейти в профиль</button>
            </div>
        `;
        
        document.body.appendChild(profile);
        
        // Показываем с анимацией
        setTimeout(() => {
            overlay.classList.add('show');
            profile.classList.add('show');
        }, 10);
        
    } catch (error) {
        console.error('❌ Ошибка:', error);
        alert('Ошибка: ' + error.message);
    }
};

// Скрыть мини-профиль
window.hideMiniProfile = function() {
    const overlay = document.querySelector('.mini-profile-overlay');
    const profile = document.querySelector('.mini-profile');
    
    if (overlay) overlay.classList.remove('show');
    if (profile) profile.classList.remove('show');
    
    setTimeout(() => {
        if (overlay) overlay.remove();
        if (profile) profile.remove();
    }, 300);
};

// Перейти в профиль
window.viewFullProfile = function(userId) {
    hideMiniProfile();
    if (userId === currentUser?.id) {
        window.location.href = '/profile.html';
    } else {
        window.location.href = `/profile.html?id=${userId}`;
    }
};

// Подписаться
window.followUser = function(userId) {
    if (!currentUser) return;
    const friends = JSON.parse(localStorage.getItem('friends')) || [];
    if (!friends.some(f => f.user_id === currentUser.id && f.friend_id === userId)) {
        friends.push({ user_id: currentUser.id, friend_id: userId, time: new Date().toISOString() });
        localStorage.setItem('friends', JSON.stringify(friends));
    }
    hideMiniProfile();
    setTimeout(() => showMiniProfile(userId), 300);
    alert('✅ Вы подписались');
};

// Отписаться
window.unfollowUser = function(userId) {
    if (!currentUser) return;
    let friends = JSON.parse(localStorage.getItem('friends')) || [];
    friends = friends.filter(f => !(f.user_id === currentUser.id && f.friend_id === userId));
    localStorage.setItem('friends', JSON.stringify(friends));
    hideMiniProfile();
    setTimeout(() => showMiniProfile(userId), 300);
    alert('❌ Вы отписались');
};

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

// Запуск
document.addEventListener('DOMContentLoaded', async () => {
    await loadCurrentUser();
    console.log('✅ Мини-профиль инициализирован');
});