// feed/js/tabs.js - логика вкладок

let currentTab = 'all';
let allPosts = [];
let allUsers = [];
let subscriptions = [];

// Загрузка подписок
async function loadSubscriptions() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) return [];
    try {
        const res = await fetch(`/api/friends/${userId}`);
        if (!res.ok) return [];
        const data = await res.json();
        if (!Array.isArray(data)) return [];
        subscriptions = data.map(f => f.friend_id || f.following_id).filter(id => id);
        updateSubscriptionsBadge();
        return subscriptions;
    } catch (error) {
        console.error('Ошибка загрузки подписок:', error);
        return [];
    }
}

function updateSubscriptionsBadge() {
    const badge = document.getElementById('subscriptionsTabBadge');
    if (badge) {
        if (subscriptions.length > 0) {
            badge.textContent = subscriptions.length;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    }
}

async function updateNamesakesBadge() {
    const userId = window.currentUser?.id;
    const currentUserName = window.currentUser?.name;
    
    if (!userId || !currentUserName || !allUsers.length) return;
    
    const namesakesCount = allUsers.filter(u => 
        u.id != userId && u.name && 
        u.name.toLowerCase() === currentUserName.toLowerCase()
    ).length;
    
    const badge = document.getElementById('namesakesTabBadge');
    if (badge) {
        if (namesakesCount > 0) {
            badge.textContent = namesakesCount;
            badge.style.display = 'inline-block';
        } else {
            badge.style.display = 'none';
        }
    }
}

function filterPostsByTab() {
    if (!allPosts.length) return [];

    const userId = window.currentUser?.id;
    const currentUserName = window.currentUser?.name;

    switch(currentTab) {
        case 'namesakes':
            if (!userId || !currentUserName) return [];
            const namesakesIds = allUsers
                .filter(u => u.id != userId && u.name && 
                       u.name.toLowerCase() === currentUserName.toLowerCase())
                .map(u => u.id);
            return allPosts.filter(post => namesakesIds.includes(post.user_id));
        case 'subscriptions':
            if (!subscriptions.length) return [];
            return allPosts.filter(post => subscriptions.includes(post.user_id));
        default:
            return allPosts;
    }
}

async function switchTab(tab) {
    if (currentTab === tab) return;
    
    currentTab = tab;
    
    document.getElementById('tabAll').classList.remove('active');
    document.getElementById('TabNamesakes').classList.remove('active');
    document.getElementById('TabSubscriptions').classList.remove('active');
    
    if (tab === 'all') {
        document.getElementById('tabAll').classList.add('active');
    } else if (tab === 'namesakes') {
        document.getElementById('TabNamesakes').classList.add('active');
        await updateNamesakesBadge();
    } else if (tab === 'subscriptions') {
        document.getElementById('TabSubscriptions').classList.add('active');
    }
    
    await updateFeedByTab();
}

async function updateFeedByTab() {
    const container = document.getElementById('posts-container');
    if (!container) return;
    
    const filteredPosts = filterPostsByTab();
    
    if (!filteredPosts.length) {
        let emptyIcon = '📭';
        let emptyMessage = '';
        if (currentTab === 'namesakes') {
            emptyIcon = '👥';
            emptyMessage = 'Нет постов от ваших тёзок';
        } else if (currentTab === 'subscriptions') {
            emptyIcon = '⭐';
            emptyMessage = 'Нет постов от подписок';
        } else {
            emptyIcon = '📸';
            emptyMessage = 'Нет постов';
        }
        container.innerHTML = `<div class="empty-state">
            <div class="empty-state-icon">${emptyIcon}</div>
            <div>${emptyMessage}</div>
        </div>`;
        return;
    }
    
    filteredPosts.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    container.innerHTML = '';
    
    for (let i = 0; i < filteredPosts.length; i++) {
        const post = filteredPosts[i];
        const author = allUsers.find(u => u.id === post.user_id) || { name: 'Пользователь', tag: 'user', avatar: null };
        
        const postDiv = document.createElement('div');
        postDiv.className = 'post';
        
        const avatarContainer = document.createElement('div');
        avatarContainer.className = 'post-avatar';
        avatarContainer.onclick = () => showMiniProfile(post.user_id);
        if (typeof window.setAvatar === 'function') {
            window.setAvatar(avatarContainer, author);
        }
        
        let actionBtns = '';
        if (post.user_id === window.currentUser?.id) {
            actionBtns = `
                <button class="post-action-btn" onclick="window.editPost(${post.id})">✏️</button>
                <button class="post-action-btn delete" onclick="window.deletePost(${post.id})">🗑️</button>
            `;
        }
        
        const imageHtml = post.image ? `<img src="${post.image}" class="post-image" onclick="window.enlargeImage('${post.image}')">` : '';
        
        postDiv.innerHTML = `
            <div class="post-header">
                <div class="post-avatar-placeholder"></div>
                <div class="post-info">
                    <div>
                        <span class="post-author" onclick="showMiniProfile(${post.user_id})">${escapeHtml(author.name)}</span>
                        <span class="post-tag">@${escapeHtml(author.tag || 'user')}</span>
                    </div>
                    <div class="post-date">${formatDate(post.created_at)}</div>
                </div>
                <div class="post-actions-header">${actionBtns}</div>
            </div>
            <div class="post-content">${escapeHtml(post.caption || '')}</div>
            ${imageHtml}
            <div class="post-footer">
                <button class="comment-btn" onclick="window.openPostWithComments(${post.id})">💬 Комментарии</button>
            </div>
        `;
        
        const placeholder = postDiv.querySelector('.post-avatar-placeholder');
        if (placeholder) placeholder.parentNode.replaceChild(avatarContainer, placeholder);
        container.appendChild(postDiv);
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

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

function initTabs() {
    document.getElementById('tabAll').addEventListener('click', () => switchTab('all'));
    document.getElementById('TabNamesakes').addEventListener('click', () => switchTab('namesakes'));
    document.getElementById('TabSubscriptions').addEventListener('click', () => switchTab('subscriptions'));
}

async function loadTabsData() {
    try {
        const postsRes = await fetch('/api/posts');
        allPosts = await postsRes.json();
        
        const usersRes = await fetch('/api/users');
        allUsers = await usersRes.json();
        
        await loadSubscriptions();
        await updateNamesakesBadge();
        
        return true;
    } catch (error) {
        console.error('Ошибка загрузки данных:', error);
        return false;
    }
}

window.tabsAPI = {
    currentTab,
    allPosts,
    allUsers,
    subscriptions,
    filterPostsByTab,
    switchTab,
    updateFeedByTab,
    initTabs,
    loadTabsData,
    updateNamesakesBadge
};