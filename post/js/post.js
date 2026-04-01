// post/js/post.js - полная версия с поддержкой комментариев и цветных аватаров

let currentUser = null;
let currentPost = null;
let comments = [];
let bgActive = false;
const GIF_URL = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif';

const bgImage = document.getElementById('bgImage');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const versionBtn = document.getElementById('versionBtn');

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
function getPostId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

function formatDate(dateStr) {
    return dateStr ? new Date(dateStr).toLocaleString() : 'только что';
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

function showNotification(message, isError = false) {
    const notif = document.createElement('div');
    notif.className = isError ? 'error-message' : 'success-message';
    notif.textContent = message;
    notif.style.position = 'fixed';
    notif.style.top = '80px';
    notif.style.right = '20px';
    notif.style.zIndex = '2000';
    notif.style.padding = '12px 20px';
    notif.style.borderRadius = '12px';
    notif.style.animation = 'slideInRight 0.3s ease';
    document.body.appendChild(notif);
    setTimeout(() => {
        notif.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notif.remove(), 300);
    }, 3000);
}

// ===== ФУНКЦИИ АВАТАРА =====
function setAvatar(container, userData, size = '50px') {
    if (!container) return;
    container.innerHTML = '';
    const firstLetter = (userData.name || 'U')[0].toUpperCase();
    
    if (userData.avatar) {
        const img = document.createElement('img');
        img.src = userData.avatar;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.onerror = () => {
            container.innerHTML = `<div class="default-avatar" style="font-size:${size === '50px' ? '20px' : '16px'};">${firstLetter}</div>`;
        };
        container.appendChild(img);
    } else {
        container.innerHTML = `<div class="default-avatar" style="font-size:${size === '50px' ? '20px' : '16px'};">${firstLetter}</div>`;
    }
}

function setCommentAvatar(container, userData, isReply = false) {
    if (!container) return;
    container.innerHTML = '';
    const firstLetter = (userData.name || 'U')[0].toUpperCase();
    const fontSize = isReply ? '12px' : '14px';
    
    if (userData.avatar) {
        const img = document.createElement('img');
        img.src = userData.avatar;
        img.style.width = '100%';
        img.style.height = '100%';
        img.style.objectFit = 'cover';
        img.onerror = () => {
            container.innerHTML = `<div class="default-avatar" style="font-size:${fontSize};">${firstLetter}</div>`;
        };
        container.appendChild(img);
    } else {
        container.innerHTML = `<div class="default-avatar" style="font-size:${fontSize};">${firstLetter}</div>`;
    }
}

// ===== ЗАГРУЗКА ПОЛЬЗОВАТЕЛЯ =====
async function loadCurrentUser() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        window.location.href = '/index.html';
        return false;
    }
    try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) throw new Error('Пользователь не найден');
        currentUser = await res.json();
        
        // Обновляем аватар в форме комментария
        const commentAvatar = document.getElementById('comment-avatar');
        if (commentAvatar) {
            setAvatar(commentAvatar, currentUser, '40px');
        }
        return true;
    } catch (error) {
        console.error('Ошибка:', error);
        return false;
    }
}

// ===== ЗАГРУЗКА ПОСТА =====
async function loadPost() {
    const postId = getPostId();
    if (!postId) {
        window.location.href = '/feed.html';
        return;
    }
    try {
        const res = await fetch(`/api/posts/${postId}`);
        if (!res.ok) throw new Error('Пост не найден');
        currentPost = await res.json();
        
        const userRes = await fetch(`/api/users/${currentPost.user_id}`);
        const author = await userRes.json();
        
        renderPost(author);
    } catch (error) {
        console.error(error);
        document.getElementById('post-container').innerHTML = '<div class="empty-state">❌ Пост не найден</div>';
    }
}

function renderPost(author) {
    const container = document.getElementById('post-container');
    const authorColor = localStorage.getItem(`borderColor_${currentPost.user_id}`) || '#8B0000';
    
    let actionButtons = '';
    if (currentPost.user_id === currentUser?.id) {
        actionButtons = `
            <button class="post-action-btn" onclick="editPost()">✏️</button>
            <button class="post-action-btn delete" onclick="deletePost()">🗑️</button>
        `;
    }
    
    const imageHtml = currentPost.image ? 
        `<img src="${currentPost.image}" class="post-image" onclick="enlargeImage('${currentPost.image}')">` : '';
    
    container.innerHTML = `
        <div class="post-card">
            <div class="post-header">
                <div class="post-avatar" style="border: 2px solid ${authorColor};">
                    <div class="avatar-placeholder"></div>
                </div>
                <div class="post-info">
                    <div>
                        <span class="post-author">${escapeHtml(author.name)}</span>
                        <span class="post-tag">@${escapeHtml(author.tag || 'user')}</span>
                    </div>
                    <div class="post-date">${formatDate(currentPost.time || currentPost.created_at)}</div>
                </div>
                <div class="post-actions-header">${actionButtons}</div>
            </div>
            <div class="post-content">${escapeHtml(currentPost.caption || '')}</div>
            ${imageHtml}
        </div>
    `;
    
    // Вставляем аватар
    const avatarPlaceholder = container.querySelector('.avatar-placeholder');
    if (avatarPlaceholder) {
        const avatarDiv = document.createElement('div');
        avatarDiv.style.width = '100%';
        avatarDiv.style.height = '100%';
        setAvatar(avatarDiv, author, '50px');
        avatarPlaceholder.parentNode.replaceChild(avatarDiv, avatarPlaceholder);
    }
}

// ===== КОММЕНТАРИИ =====
async function loadComments() {
    const postId = getPostId();
    const container = document.getElementById('comments-list');
    if (!container) return;
    
    container.innerHTML = '<div class="empty-comments">Загрузка комментариев...</div>';
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`);
        if (!response.ok) throw new Error('Ошибка загрузки');
        comments = await response.json();
        
        const countSpan = document.getElementById('comments-count');
        if (countSpan) countSpan.textContent = comments.length;
        
        if (comments.length === 0) {
            container.innerHTML = '<div class="empty-comments">💬 Пока нет комментариев. Будьте первым!</div>';
            return;
        }
        
        // Загружаем пользователей
        const usersRes = await fetch('/api/users');
        const users = await usersRes.json();
        
        container.innerHTML = '';
        
        // Группируем комментарии
        const mainComments = comments.filter(c => !c.parent_id);
        const replies = comments.filter(c => c.parent_id);
        
        for (const comment of mainComments) {
            const author = users.find(u => u.id === comment.user_id) || { name: 'Пользователь', tag: 'user', avatar: null };
            const authorColor = localStorage.getItem(`borderColor_${comment.user_id}`) || '#8B0000';
            const commentReplies = replies.filter(r => r.parent_id === comment.id);
            
            const commentDiv = document.createElement('div');
            commentDiv.className = 'comment-item';
            commentDiv.id = `comment-${comment.id}`;
            
            // Аватар автора
            const avatarContainer = document.createElement('div');
            avatarContainer.className = 'comment-avatar-small';
            avatarContainer.style.border = `2px solid ${authorColor}`;
            avatarContainer.onclick = () => showUserProfile(comment.user_id);
            setCommentAvatar(avatarContainer, author, false);
            
            let deleteBtn = '';
            if (comment.user_id === currentUser?.id) {
                deleteBtn = `<button class="comment-delete-btn" onclick="deleteComment(${comment.id})">🗑️ Удалить</button>`;
            }
            
            commentDiv.innerHTML = `
                <div class="comment-header">
                    <div class="comment-avatar-placeholder"></div>
                    <div>
                        <span class="comment-author" onclick="showUserProfile(${comment.user_id})">${escapeHtml(author.name)}</span>
                        <span class="comment-tag">@${escapeHtml(author.tag || 'user')}</span>
                    </div>
                    <div class="comment-date">${formatDate(comment.created_at)}</div>
                </div>
                <div class="comment-text">${escapeHtml(comment.text)}</div>
                <div class="comment-actions">
                    <button class="comment-reply-btn" onclick="showReplyForm(${comment.id})">💬 Ответить</button>
                    ${deleteBtn}
                </div>
                <div class="reply-form" id="reply-form-${comment.id}">
                    <input type="text" class="reply-input" id="reply-input-${comment.id}" placeholder="Написать ответ...">
                    <button class="reply-submit" onclick="submitReply(${comment.id})">Отправить</button>
                </div>
                <div class="comment-replies" id="replies-${comment.id}"></div>
            `;
            
            // Вставляем аватар
            const avatarPlaceholder = commentDiv.querySelector('.comment-avatar-placeholder');
            if (avatarPlaceholder) {
                avatarPlaceholder.parentNode.replaceChild(avatarContainer, avatarPlaceholder);
            }
            
            // Добавляем ответы
            const repliesContainer = commentDiv.querySelector(`#replies-${comment.id}`);
            if (commentReplies.length) {
                for (const reply of commentReplies) {
                    const replyAuthor = users.find(u => u.id === reply.user_id) || { name: 'Пользователь', tag: 'user', avatar: null };
                    const replyColor = localStorage.getItem(`borderColor_${reply.user_id}`) || '#8B0000';
                    
                    const replyDiv = document.createElement('div');
                    replyDiv.className = 'reply-item';
                    
                    const replyAvatar = document.createElement('div');
                    replyAvatar.className = 'comment-avatar-small';
                    replyAvatar.style.width = '28px';
                    replyAvatar.style.height = '28px';
                    replyAvatar.style.border = `2px solid ${replyColor}`;
                    replyAvatar.onclick = () => showUserProfile(reply.user_id);
                    setCommentAvatar(replyAvatar, replyAuthor, true);
                    
                    let replyDeleteBtn = '';
                    if (reply.user_id === currentUser?.id) {
                        replyDeleteBtn = `<button class="comment-delete-btn" onclick="deleteComment(${reply.id})">🗑️</button>`;
                    }
                    
                    replyDiv.innerHTML = `
                        <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 5px;">
                            <div class="reply-avatar-placeholder"></div>
                            <div>
                                <span class="comment-author" style="font-size: 13px;" onclick="showUserProfile(${reply.user_id})">${escapeHtml(replyAuthor.name)}</span>
                                <span class="comment-tag" style="font-size: 10px;">@${escapeHtml(replyAuthor.tag || 'user')}</span>
                            </div>
                            <div class="comment-date" style="font-size: 10px; margin-left: auto;">${formatDate(reply.created_at)}</div>
                            ${replyDeleteBtn}
                        </div>
                        <div class="comment-text" style="font-size: 13px; margin-left: 38px;">${escapeHtml(reply.text)}</div>
                    `;
                    
                    const replyAvatarPlaceholder = replyDiv.querySelector('.reply-avatar-placeholder');
                    if (replyAvatarPlaceholder) {
                        replyAvatarPlaceholder.parentNode.replaceChild(replyAvatar, replyAvatarPlaceholder);
                    }
                    
                    repliesContainer.appendChild(replyDiv);
                }
            }
            
            container.appendChild(commentDiv);
        }
    } catch (error) {
        console.error('❌ Ошибка:', error);
        container.innerHTML = '<div class="empty-comments">❌ Ошибка загрузки комментариев</div>';
    }
}

// ===== ДОБАВЛЕНИЕ КОММЕНТАРИЯ =====
async function addComment() {
    const postId = getPostId();
    const textarea = document.getElementById('comment-text');
    const text = textarea?.value.trim();
    if (!text) {
        showNotification('❌ Напишите комментарий', true);
        return;
    }
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, text })
        });
        
        if (response.ok) {
            if (textarea) textarea.value = '';
            await loadComments();
            showNotification('✅ Комментарий добавлен');
        } else {
            showNotification('❌ Ошибка при добавлении комментария', true);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('❌ Ошибка при добавлении комментария', true);
    }
}

// ===== ОТВЕТЫ =====
function showReplyForm(commentId) {
    const form = document.getElementById(`reply-form-${commentId}`);
    if (form) {
        form.classList.toggle('active');
        const input = document.getElementById(`reply-input-${commentId}`);
        if (input) input.focus();
    }
}

async function submitReply(parentId) {
    const input = document.getElementById(`reply-input-${parentId}`);
    const text = input?.value.trim();
    if (!text) {
        showNotification('❌ Напишите ответ', true);
        return;
    }
    
    const postId = getPostId();
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, text, parentId })
        });
        
        if (response.ok) {
            if (input) input.value = '';
            document.getElementById(`reply-form-${parentId}`).classList.remove('active');
            await loadComments();
            showNotification('✅ Ответ добавлен');
        } else {
            showNotification('❌ Ошибка при добавлении ответа', true);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('❌ Ошибка при добавлении ответа', true);
    }
}

async function deleteComment(commentId) {
    if (!confirm('Удалить комментарий?')) return;
    
    try {
        const response = await fetch(`/api/comments/${commentId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id })
        });
        
        if (response.ok) {
            await loadComments();
            showNotification('✅ Комментарий удален');
        } else {
            showNotification('❌ Ошибка при удалении', true);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('❌ Ошибка при удалении', true);
    }
}

// ===== УДАЛЕНИЕ/РЕДАКТИРОВАНИЕ ПОСТА =====
async function deletePost() {
    if (!confirm('Удалить пост?')) return;
    const postId = getPostId();
    try {
        const res = await fetch(`/api/posts/${postId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id })
        });
        if (res.ok) {
            showNotification('✅ Пост удален');
            setTimeout(() => { window.location.href = '/feed.html'; }, 1000);
        } else {
            showNotification('❌ Ошибка удаления', true);
        }
    } catch (error) {
        console.error(error);
        showNotification('❌ Ошибка удаления', true);
    }
}

// Редактирование поста
function editPost() {
    const postId = getPostId();
    if (postId) {
        window.location.href = `/edit-post.html?id=${postId}`;
    } else {
        alert('Ошибка: ID поста не найден');
    }
}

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

function showUserProfile(userId) {
    if (userId === currentUser.id) {
        window.location.href = '/profile.html';
    } else {
        window.location.href = `/profile.html?id=${userId}`;
    }
}

// ===== ФОН =====
function updateStyles() {
    if (bgActive) {
        bgToggleBtn.className = 'bg-toggle-btn glass';
        if (versionBtn) versionBtn.style.background = 'rgba(255,255,255,0.1)';
    } else {
        bgToggleBtn.className = 'bg-toggle-btn normal';
        if (versionBtn) versionBtn.style.background = 'rgba(0,0,0,0.5)';
    }
}

const savedBgState = localStorage.getItem('bgActive');
if (savedBgState === 'true') {
    bgActive = true;
    document.body.classList.add('bg-active');
    bgImage.src = GIF_URL;
    bgImage.classList.add('active');
    overlay.style.background = 'rgba(0, 0, 0, 0.5)';
}
updateStyles();

bgToggleBtn.addEventListener('click', () => {
    bgActive = !bgActive;
    localStorage.setItem('bgActive', bgActive);
    if (bgActive) {
        document.body.classList.add('bg-active');
        bgImage.src = GIF_URL;
        bgImage.classList.add('active');
        overlay.style.background = 'rgba(0, 0, 0, 0.5)';
    } else {
        document.body.classList.remove('bg-active');
        bgImage.classList.remove('active');
        overlay.style.background = 'rgba(0, 0, 0, 0)';
        setTimeout(() => { if (!bgActive) bgImage.src = ''; }, 500);
    }
    updateStyles();
});

// ===== ЗАПУСК =====
document.addEventListener('DOMContentLoaded', async () => {
    const loaded = await loadCurrentUser();
    if (loaded) {
        await loadPost();
        await loadComments();
    }
});

// Глобальные функции
window.deletePost = deletePost;
window.editPost = editPost;
window.enlargeImage = enlargeImage;
window.addComment = addComment;
window.deleteComment = deleteComment;
window.showReplyForm = showReplyForm;
window.submitReply = submitReply;
window.showUserProfile = showUserProfile;