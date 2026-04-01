// profile/js/edit-profile.js - с поддержкой GIF и видео

console.log('✏️ edit-profile.js загружен');

let currentUser = null;
let newBackground = null;
let newBackgroundType = 'image';
let selectedColor = '#8B0000';
let newAvatar = null;

// ===== ЗАГРУЗКА ПОЛЬЗОВАТЕЛЯ =====
async function loadUser() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) {
        window.location.href = '/index.html';
        return;
    }
    
    try {
        const res = await fetch(`/api/users/${userId}`);
        if (!res.ok) throw new Error('Ошибка загрузки');
        currentUser = await res.json();
        
        console.log('✅ Пользователь загружен:', currentUser.name);
        
        // Заполняем форму
        const nameInput = document.getElementById('user-name');
        const bioInput = document.getElementById('user-bio');
        if (nameInput) nameInput.value = currentUser.name || '';
        if (bioInput) bioInput.value = currentUser.bio || '';
        
        // Загружаем аватар
        if (currentUser.avatar && currentUser.avatar !== 'null') {
            const avatarDiv = document.getElementById('avatarImage');
            if (avatarDiv) {
                avatarDiv.innerHTML = `<img src="${currentUser.avatar}" style="width:100%;height:100%;object-fit:cover;">`;
            }
        }
        
        // Загружаем фон из БД
        if (currentUser.background && currentUser.background !== 'null') {
            newBackground = currentUser.background;
            newBackgroundType = currentUser.background_type || 'image';
            showBackgroundPreview(currentUser.background, newBackgroundType);
        }
        
        // Загружаем цвет
        const savedColor = localStorage.getItem(`borderColor_${currentUser.id}`);
        if (savedColor) {
            selectedColor = savedColor;
            const colorPreview = document.getElementById('color-preview');
            if (colorPreview) colorPreview.style.backgroundColor = savedColor;
            highlightSelectedColor(savedColor);
        } else {
            highlightSelectedColor('#8B0000');
        }
        
    } catch (error) {
        console.error('Ошибка:', error);
        alert('Ошибка загрузки профиля');
    }
}

// ===== ПОДСВЕТКА ВЫБРАННОГО ЦВЕТА =====
function highlightSelectedColor(color) {
    const options = document.querySelectorAll('.color-option');
    for (let opt of options) {
        opt.classList.remove('selected');
        const bgColor = opt.style.background;
        if (opt.classList.contains('custom-color')) {
            if (color === document.getElementById('custom-color')?.value) {
                opt.classList.add('selected');
            }
        } else if (bgColor === color) {
            opt.classList.add('selected');
        }
    }
}

// ===== ОПРЕДЕЛЕНИЕ ТИПА МЕДИА =====
function getMediaType(url) {
    if (!url) return 'image';
    
    // Проверяем расширение
    const ext = url.split('.').pop().toLowerCase();
    if (ext === 'gif') return 'gif';
    if (ext === 'mp4' || ext === 'webm' || ext === 'ogg') return 'video';
    
    // Проверяем по регулярному выражению
    if (/\.(mp4|webm|ogg|gif)$/i.test(url)) {
        if (url.match(/\.(mp4|webm|ogg)$/i)) return 'video';
        if (url.match(/\.gif$/i)) return 'gif';
    }
    
    // Проверяем на data: URL
    if (url.startsWith('data:video/')) return 'video';
    if (url.startsWith('data:image/gif')) return 'gif';
    
    return 'image';
}

// ===== ПОКАЗАТЬ ПРЕДПРОСМОТР ФОНА =====
function showBackgroundPreview(src, type) {
    const preview = document.getElementById('bg-preview');
    const content = preview?.querySelector('.bg-preview-content');
    if (!preview || !content) return;
    
    preview.style.display = 'block';
    content.innerHTML = '';
    
    console.log('🎬 Предпросмотр фона:', src, 'тип:', type);
    
    // Определяем тип автоматически, если не передан
    if (!type || type === 'image') {
        type = getMediaType(src);
    }
    
    if (type === 'video' || type === 'gif') {
        const video = document.createElement('video');
        video.src = src;
        video.autoplay = true;
        video.loop = true;
        video.muted = true;
        video.playsInline = true;
        video.style.cssText = 'width:100%; max-height:150px; object-fit:cover; border-radius:12px;';
        video.onloadeddata = () => console.log('✅ Видео/GIF загружено');
        video.onerror = () => {
            console.error('❌ Ошибка загрузки видео/GIF');
            content.innerHTML = '<div style="padding:20px; text-align:center; color:#ff6b6b;">❌ Ошибка загрузки</div>';
        };
        content.appendChild(video);
    } else {
        const img = document.createElement('img');
        img.src = src;
        img.style.cssText = 'width:100%; max-height:150px; object-fit:cover; border-radius:12px;';
        img.onload = () => console.log('✅ Изображение загружено');
        img.onerror = () => {
            console.error('❌ Ошибка загрузки изображения');
            content.innerHTML = '<div style="padding:20px; text-align:center; color:#ff6b6b;">❌ Ошибка загрузки</div>';
        };
        content.appendChild(img);
    }
}

// ===== ЗАГРУЗКА ФОНА ИЗ ФАЙЛА =====
const bgFileInput = document.getElementById('bg-file');
if (bgFileInput) {
    bgFileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        console.log('📁 Выбран файл:', file.name, 'тип:', file.type);
        
        const reader = new FileReader();
        reader.onload = function(e) {
            const result = e.target.result;
            newBackground = result;
            
            // Определяем тип по MIME
            if (file.type.startsWith('video/')) {
                newBackgroundType = 'video';
            } else if (file.type === 'image/gif') {
                newBackgroundType = 'gif';
            } else {
                newBackgroundType = 'image';
            }
            
            showBackgroundPreview(result, newBackgroundType);
            console.log('📁 Файл загружен, тип:', newBackgroundType);
        };
        reader.onerror = function(e) {
            console.error('❌ Ошибка чтения файла');
            alert('Ошибка загрузки файла');
        };
        reader.readAsDataURL(file);
    });
}

// ===== ЗАГРУЗКА ФОНА ПО ССЫЛКЕ =====
window.loadBgFromUrl = function() {
    const urlInput = document.getElementById('bg-url');
    const url = urlInput?.value.trim();
    if (!url) {
        alert('Введите ссылку');
        return;
    }
    
    console.log('🔗 Загрузка по ссылке:', url);
    
    newBackground = url;
    
    // Определяем тип по ссылке
    if (url.match(/\.(mp4|webm|ogg)$/i)) {
        newBackgroundType = 'video';
    } else if (url.match(/\.gif$/i)) {
        newBackgroundType = 'gif';
    } else {
        newBackgroundType = 'image';
    }
    
    showBackgroundPreview(url, newBackgroundType);
    console.log('🔗 Ссылка загружена, тип:', newBackgroundType);
};

// ===== УДАЛИТЬ ФОН =====
window.removeBackground = function() {
    newBackground = null;
    newBackgroundType = 'image';
    const preview = document.getElementById('bg-preview');
    if (preview) {
        preview.style.display = 'none';
        const content = preview.querySelector('.bg-preview-content');
        if (content) content.innerHTML = '';
    }
    console.log('🗑️ Фон удален');
};

// ===== ЗАГРУЗКА АВАТАРА ИЗ ФАЙЛА =====
const avatarFileInput = document.getElementById('avatar-file');
if (avatarFileInput) {
    avatarFileInput.addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = function(e) {
            newAvatar = e.target.result;
            const avatarDiv = document.getElementById('avatarImage');
            if (avatarDiv) {
                avatarDiv.innerHTML = `<img src="${newAvatar}" style="width:100%;height:100%;object-fit:cover;">`;
            }
            console.log('📸 Аватар загружен из файла');
        };
        reader.readAsDataURL(file);
    });
}

// ===== ЗАГРУЗКА АВАТАРА ПО ССЫЛКЕ =====
window.loadAvatarFromUrl = function() {
    const urlInput = document.getElementById('avatar-url');
    const url = urlInput?.value.trim();
    if (!url) {
        alert('Введите ссылку');
        return;
    }
    
    newAvatar = url;
    const avatarDiv = document.getElementById('avatarImage');
    if (avatarDiv) {
        avatarDiv.innerHTML = `<img src="${newAvatar}" style="width:100%;height:100%;object-fit:cover;">`;
    }
    console.log('📸 Аватар загружен по ссылке');
};

// ===== ВЫБОР ЦВЕТА =====
window.selectColor = function(color) {
    console.log('🎨 Выбран цвет:', color);
    selectedColor = color;
    
    const colorPreview = document.getElementById('color-preview');
    if (colorPreview) colorPreview.style.backgroundColor = color;
    
    document.querySelectorAll('.color-option').forEach(opt => opt.classList.remove('selected'));
    
    // Находим и выделяем выбранную опцию
    const options = document.querySelectorAll('.color-option');
    for (let opt of options) {
        const bgColor = opt.style.background;
        if (opt.classList.contains('custom-color')) {
            if (color === document.getElementById('custom-color')?.value) {
                opt.classList.add('selected');
                break;
            }
        } else if (bgColor === color) {
            opt.classList.add('selected');
            break;
        }
    }
};

// ===== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ФОНА =====
window.switchTab = function(tab) {
    document.querySelectorAll('.bg-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.bg-panel').forEach(p => p.classList.remove('active'));
    
    if (tab === 'file') {
        const tabBtn = document.getElementById('bg-tab-file');
        const panel = document.getElementById('bg-file-panel');
        if (tabBtn) tabBtn.classList.add('active');
        if (panel) panel.classList.add('active');
    } else if (tab === 'url') {
        const tabBtn = document.getElementById('bg-tab-url');
        const panel = document.getElementById('bg-url-panel');
        if (tabBtn) tabBtn.classList.add('active');
        if (panel) panel.classList.add('active');
    } else if (tab === 'none') {
        const tabBtn = document.getElementById('bg-tab-none');
        const panel = document.getElementById('bg-none-panel');
        if (tabBtn) tabBtn.classList.add('active');
        if (panel) panel.classList.add('active');
        window.removeBackground();
    }
};

// ===== СОХРАНЕНИЕ ПРОФИЛЯ =====
async function saveProfile() {
    const nameInput = document.getElementById('user-name');
    const bioInput = document.getElementById('user-bio');
    
    const name = nameInput?.value.trim();
    const bio = bioInput?.value.trim();
    
    if (!name) {
        alert('Имя не может быть пустым');
        return;
    }
    
    const avatar = newAvatar !== null ? newAvatar : (currentUser?.avatar || null);
    
    const data = {
        name: name,
        bio: bio,
        avatar: avatar,
        background: newBackground,
        background_type: newBackgroundType
    };
    
    console.log('📤 Сохраняем данные:', data);
    console.log('📸 Аватар:', avatar);
    console.log('🎬 Фон:', newBackground, 'тип:', newBackgroundType);
    
    try {
        const res = await fetch(`/api/users/${currentUser.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        
        if (res.ok) {
            localStorage.setItem(`borderColor_${currentUser.id}`, selectedColor);
            
            const updatedUser = { 
                ...currentUser, 
                name: name,
                bio: bio,
                avatar: avatar,
                background: newBackground,
                background_type: newBackgroundType
            };
            localStorage.setItem('currentUser', JSON.stringify(updatedUser));
            
            alert('✅ Профиль обновлен!');
            window.location.href = '/profile.html';
        } else {
            const error = await res.json();
            console.error('Ошибка сервера:', error);
            alert(`❌ Ошибка: ${error.error || 'Не удалось обновить'}`);
        }
    } catch (error) {
        console.error('Ошибка сохранения:', error);
        alert('❌ Ошибка подключения к серверу');
    }
}

// ===== ЗАПУСК =====
document.addEventListener('DOMContentLoaded', () => {
    console.log('🚀 DOM загружен');
    loadUser();
    
    const form = document.getElementById('edit-profile-form');
    if (form) {
        form.addEventListener('submit', (e) => {
            e.preventDefault();
            saveProfile();
        });
    }
    
    const tabFile = document.getElementById('bg-tab-file');
    const tabUrl = document.getElementById('bg-tab-url');
    const tabNone = document.getElementById('bg-tab-none');
    
    if (tabFile) tabFile.onclick = () => window.switchTab('file');
    if (tabUrl) tabUrl.onclick = () => window.switchTab('url');
    if (tabNone) tabNone.onclick = () => window.switchTab('none');
});

// Глобальные функции
window.saveProfile = saveProfile;
window.selectColor = selectColor;
window.loadBgFromUrl = loadBgFromUrl;
window.removeBackground = removeBackground;
window.loadAvatarFromUrl = loadAvatarFromUrl;
window.switchTab = switchTab;