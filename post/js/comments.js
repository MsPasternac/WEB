// post/js/comments.js - упрощенная версия

let currentUser = null;

// Загрузка комментариев
async function loadComments(postId) {
    console.log('📡 Загрузка комментариев для поста:', postId);
    const container = document.getElementById('comments-list');
    if (!container) return;
    
    container.innerHTML = '<div class="empty-comments">Загрузка комментариев...</div>';
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`);
        if (!response.ok) throw new Error('Ошибка загрузки');
        const comments = await response.json();
        console.log('✅ Загружено комментариев:', comments.length);
        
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
        
        for (const comment of comments) {
            const author = users.find(u => u.id === comment.user_id) || { name: 'Пользователь', tag: 'user' };
            const authorColor = localStorage.getItem(`borderColor_${comment.user_id}`) || '#8B0000';
            const firstLetter = (author.name || 'U')[0].toUpperCase();
            
            const commentDiv = document.createElement('div');
            commentDiv.className = 'comment-item';
            
            let deleteBtn = '';
            if (comment.user_id === currentUser?.id) {
                deleteBtn = `<button class="comment-delete-btn" onclick="deleteComment(${comment.id})">🗑️ Удалить</button>`;
            }
            
            commentDiv.innerHTML = `
                <div class="comment-header">
                    <div class="comment-avatar-small" style="border: 2px solid ${authorColor};">
                        <div class="default-avatar">${firstLetter}</div>
                    </div>
                    <div>
                        <span class="comment-author">${escapeHtml(author.name)}</span>
                        <span class="comment-tag">@${escapeHtml(author.tag)}</span>
                    </div>
                    <div class="comment-date">${formatDate(comment.created_at)}</div>
                </div>
                <div class="comment-text">${escapeHtml(comment.text)}</div>
                <div class="comment-actions">
                    <button class="comment-reply-btn" onclick="showReplyForm(${comment.id})">💬 Ответить</button>
                    ${deleteBtn}
                </div>
                <div class="reply-form" id="reply-form-${comment.id}" style="display: none;">
                    <input type="text" class="reply-input" id="reply-input-${comment.id}" placeholder="Написать ответ...">
                    <button class="reply-submit" onclick="submitReply(${comment.id})">Отправить</button>
                </div>
                <div class="comment-replies" id="replies-${comment.id}"></div>
            `;
            
            container.appendChild(commentDiv);
        }
    } catch (error) {
        console.error('❌ Ошибка:', error);
        container.innerHTML = '<div class="empty-comments">❌ Ошибка загрузки комментариев</div>';
    }
}

// Добавление комментария
async function addComment(postId) {
    const textarea = document.getElementById('comment-text');
    const text = textarea?.value.trim();
    if (!text) {
        alert('Напишите комментарий');
        return;
    }
    
    console.log('📝 Добавление комментария:', { postId, text });
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, text })
        });
        
        if (response.ok) {
            if (textarea) textarea.value = '';
            await loadComments(postId);
        } else {
            alert('Ошибка при добавлении');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка подключения');
    }
}

// Удаление комментария
async function deleteComment(commentId) {
    if (!confirm('Удалить комментарий?')) return;
    
    try {
        const response = await fetch(`/api/comments/${commentId}`, {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id })
        });
        
        if (response.ok) {
            const postId = getCurrentPostId();
            await loadComments(postId);
        } else {
            alert('Ошибка при удалении');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка подключения');
    }
}

// Показать форму ответа
function showReplyForm(commentId) {
    const form = document.getElementById(`reply-form-${commentId}`);
    if (form) {
        form.style.display = form.style.display === 'none' ? 'flex' : 'none';
        const input = document.getElementById(`reply-input-${commentId}`);
        if (input) input.focus();
    }
}

// Отправить ответ
async function submitReply(parentId) {
    const input = document.getElementById(`reply-input-${parentId}`);
    const text = input?.value.trim();
    if (!text) {
        alert('Напишите ответ');
        return;
    }
    
    const postId = getCurrentPostId();
    
    try {
        const response = await fetch(`/api/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: currentUser.id, text, parentId })
        });
        
        if (response.ok) {
            if (input) input.value = '';
            document.getElementById(`reply-form-${parentId}`).style.display = 'none';
            await loadComments(postId);
        } else {
            alert('Ошибка при добавлении ответа');
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка подключения');
    }
}

// Вспомогательные функции
function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

function formatDate(dateStr) {
    return dateStr ? new Date(dateStr).toLocaleString() : 'только что';
}

function getCurrentPostId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

// Установка текущего пользователя
function setCurrentUser(user) {
    currentUser = user;
    console.log('👤 Пользователь установлен:', user?.name);
}

// Экспорт
window.commentsAPI = {
    loadComments,
    addComment,
    deleteComment,
    showReplyForm,
    submitReply,
    setCurrentUser
};