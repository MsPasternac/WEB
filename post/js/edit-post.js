// post/js/edit-post.js - редактирование поста

let currentUser = null;
let currentPost = null;
let bgActive = false;
const GIF_URL = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif';

const bgImage = document.getElementById('bgImage');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const versionBtn = document.getElementById('versionBtn');

// Получаем ID поста из URL
function getPostId() {
    const params = new URLSearchParams(window.location.search);
    return params.get('id');
}

// ===== ЗАГРУЗКА ПОЛЬЗОВАТЕЛЯ =====
async function loadCurrentUser() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        window.location.href = '../index.html';
        return false;
    }
    try {
        const response = await fetch(`/api/users/${userId}`);
        if (!response.ok) throw new Error('Пользователь не найден');
        currentUser = await response.json();
        return true;
    } catch (error) {
        console.error('Ошибка загрузки пользователя:', error);
        return false;
    }
}

// ===== ЗАГРУЗКА ПОСТА =====
async function loadPost() {
    const postId = getPostId();
    if (!postId) {
        window.location.href = '../feed/feed.html';
        return;
    }
    
    try {
        const response = await fetch(`/api/posts/${postId}`);
        if (!response.ok) throw new Error('Пост не найден');
        currentPost = await response.json();
        
        // Проверяем, что пользователь является автором
        if (currentPost.user_id !== currentUser.id) {
            showNotification('❌ У вас нет прав на редактирование этого поста', true);
            setTimeout(() => {
                window.location.href = `post.html?id=${postId}`;
            }, 1500);
            return;
        }
        
        // Заполняем форму
        document.getElementById('post-caption').value = currentPost.caption || '';
        
        if (currentPost.image) {
            document.getElementById('image-preview').style.display = 'block';
            document.getElementById('preview-img').src = currentPost.image;
            document.getElementById('post-image').value = currentPost.image;
        }
        
    } catch (error) {
        console.error('Ошибка загрузки поста:', error);
        document.getElementById('post-container').innerHTML = '<div class="empty-state">❌ Пост не найден</div>';
    }
}

// ===== ПРЕДПРОСМОТР ИЗОБРАЖЕНИЯ =====
function previewImage() {
    const fileInput = document.getElementById('image-file');
    const imageUrlInput = document.getElementById('image-url');
    const preview = document.getElementById('image-preview');
    const previewImg = document.getElementById('preview-img');
    const imageUrl = document.getElementById('post-image');
    
    if (fileInput.files && fileInput.files[0]) {
        const reader = new FileReader();
        reader.onload = function(e) {
            previewImg.src = e.target.result;
            preview.style.display = 'block';
            imageUrl.value = e.target.result;
            imageUrlInput.value = '';
        };
        reader.readAsDataURL(fileInput.files[0]);
    }
    else if (imageUrlInput.value.trim()) {
        const url = imageUrlInput.value.trim();
        previewImg.src = url;
        preview.style.display = 'block';
        imageUrl.value = url;
    }
    else {
        preview.style.display = 'none';
        imageUrl.value = '';
    }
}

// ===== ОЧИСТИТЬ ИЗОБРАЖЕНИЕ =====
function clearImage() {
    document.getElementById('image-file').value = '';
    document.getElementById('image-url').value = '';
    document.getElementById('post-image').value = '';
    document.getElementById('image-preview').style.display = 'none';
}

// ===== ОБНОВЛЕНИЕ ПОСТА =====
async function updatePost() {
    const postId = getPostId();
    const caption = document.getElementById('post-caption').value.trim();
    const image = document.getElementById('post-image').value.trim();
    
    if (!caption && !image) {
        showNotification('❌ Напишите текст или добавьте изображение', true);
        return;
    }
    
    const postData = {
        caption: caption,
        image: image || null
    };
    
    showNotification('📤 Сохранение изменений...');
    
    try {
        const response = await fetch(`/api/posts/${postId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData)
        });
        
        if (response.ok) {
            showNotification('✅ Пост обновлен! Перенаправление...');
            setTimeout(() => {
                window.location.href = `post.html?id=${postId}`;
            }, 1500);
        } else {
            const error = await response.json();
            showNotification(`❌ Ошибка: ${error.error || 'Не удалось обновить пост'}`, true);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        showNotification('❌ Ошибка подключения к серверу', true);
    }
}

function showNotification(message, isError = false) {
    const notification = document.createElement('div');
    notification.className = isError ? 'error-message' : 'success-message';
    notification.textContent = message;
    notification.style.position = 'fixed';
    notification.style.top = '80px';
    notification.style.right = '20px';
    notification.style.zIndex = '2000';
    notification.style.maxWidth = '300px';
    notification.style.animation = 'slideInRight 0.3s ease';
    notification.style.padding = '12px 20px';
    notification.style.borderRadius = '12px';
    notification.style.fontSize = '13px';
    document.body.appendChild(notification);
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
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
    if (!loaded) return;
    
    await loadPost();
    
    // Добавляем обработчики
    document.getElementById('image-file').addEventListener('change', previewImage);
    document.getElementById('image-url').addEventListener('input', previewImage);
    document.getElementById('clear-image').addEventListener('click', clearImage);
    document.getElementById('edit-post-form').addEventListener('submit', (e) => {
        e.preventDefault();
        updatePost();
    });
});

// Экспорт функций
window.clearImage = clearImage;
window.previewImage = previewImage;
window.updatePost = updatePost;