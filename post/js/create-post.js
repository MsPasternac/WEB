// post/js/create-post.js - создание поста с опросом и фото

console.log('📝 create-post.js загружен');

let currentUser = null;
let pollActive = false;
let pollOptions = [];
let imageData = null;
let bgActive = false;
const GIF_URL = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif';

const bgImage = document.getElementById('bgImage');
const bgVideo = document.getElementById('bgVideo');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const versionBtn = document.getElementById('versionBtn');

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
        return true;
    } catch (error) {
        console.error('Ошибка:', error);
        return false;
    }
}

// ===== ПЕРЕКЛЮЧЕНИЕ ВКЛАДОК ЗАГРУЗКИ ИЗОБРАЖЕНИЯ =====
function switchImageTab(tab) {
    const tabFile = document.getElementById('tab-file');
    const tabUrl = document.getElementById('tab-url');
    const filePanel = document.getElementById('file-panel');
    const urlPanel = document.getElementById('url-panel');
    
    if (tab === 'file') {
        tabFile.classList.add('active');
        tabUrl.classList.remove('active');
        filePanel.classList.add('active');
        urlPanel.classList.remove('active');
    } else {
        tabFile.classList.remove('active');
        tabUrl.classList.add('active');
        filePanel.classList.remove('active');
        urlPanel.classList.add('active');
    }
}

// ===== ЗАГРУЗКА ИЗОБРАЖЕНИЯ ИЗ ФАЙЛА =====
document.getElementById('image-file').addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        imageData = e.target.result;
        const preview = document.getElementById('image-preview');
        const previewImg = document.getElementById('preview-img');
        previewImg.src = imageData;
        preview.style.display = 'block';
        document.getElementById('post-image').value = imageData;
    };
    reader.readAsDataURL(file);
});

// ===== ЗАГРУЗКА ИЗОБРАЖЕНИЯ ПО ССЫЛКЕ =====
window.loadImageFromUrl = function() {
    const url = document.getElementById('image-url').value.trim();
    if (!url) {
        alert('Введите ссылку');
        return;
    }
    
    imageData = url;
    const preview = document.getElementById('image-preview');
    const previewImg = document.getElementById('preview-img');
    previewImg.src = url;
    preview.style.display = 'block';
    document.getElementById('post-image').value = url;
};

// ===== ОЧИСТИТЬ ИЗОБРАЖЕНИЕ =====
window.clearImage = function() {
    imageData = null;
    document.getElementById('image-preview').style.display = 'none';
    document.getElementById('post-image').value = '';
    document.getElementById('image-file').value = '';
    document.getElementById('image-url').value = '';
};

// ===== УПРАВЛЕНИЕ ОПРОСОМ =====
function updatePollUI() {
    const pollOptionsContainer = document.getElementById('poll-options');
    const addOptionBtn = document.getElementById('add-option-btn');
    const removePollBtn = document.getElementById('remove-poll-btn');
    const pollNote = document.getElementById('poll-note');
    
    if (pollActive && pollOptions.length > 0) {
        pollOptionsContainer.style.display = 'flex';
        addOptionBtn.style.display = 'block';
        removePollBtn.style.display = 'block';
        pollNote.style.display = 'none';
        
        pollOptionsContainer.innerHTML = '';
        pollOptions.forEach((option, index) => {
            const optionDiv = document.createElement('div');
            optionDiv.className = 'poll-option';
            optionDiv.innerHTML = `
                <input type="text" value="${escapeHtml(option.text)}" placeholder="Вариант ${index + 1}" onchange="updatePollOption(${index}, this.value)">
                <button type="button" onclick="removePollOption(${index})">✕</button>
            `;
            pollOptionsContainer.appendChild(optionDiv);
        });
    } else if (pollActive) {
        pollOptionsContainer.style.display = 'flex';
        addOptionBtn.style.display = 'block';
        removePollBtn.style.display = 'block';
        pollNote.style.display = 'none';
        pollOptionsContainer.innerHTML = '';
        addDefaultPollOption();
    } else {
        pollOptionsContainer.style.display = 'none';
        addOptionBtn.style.display = 'none';
        removePollBtn.style.display = 'none';
        pollNote.style.display = 'block';
        pollOptions = [];
    }
}

function addDefaultPollOption() {
    if (pollOptions.length === 0) {
        pollOptions.push({ text: '' });
        pollOptions.push({ text: '' });
        updatePollUI();
    }
}

function updatePollOption(index, value) {
    if (pollOptions[index]) {
        pollOptions[index].text = value;
    }
}

function removePollOption(index) {
    pollOptions.splice(index, 1);
    if (pollOptions.length === 0) {
        pollActive = false;
    }
    updatePollUI();
}

function addPollOption() {
    pollOptions.push({ text: '' });
    updatePollUI();
}

function addPoll() {
    if (pollActive) return;
    pollActive = true;
    pollOptions = [];
    addDefaultPollOption();
    updatePollUI();
}

function removePoll() {
    pollActive = false;
    pollOptions = [];
    updatePollUI();
}

// ===== СОЗДАНИЕ ПОСТА =====
async function createPost() {
    const caption = document.getElementById('post-caption').value.trim();
    const image = document.getElementById('post-image').value.trim();
    
    if (!caption && !image && (!pollActive || pollOptions.length === 0)) {
        alert('Напишите текст, добавьте изображение или создайте опрос');
        return;
    }
    
    // Подготовка данных опроса
    let pollData = null;
    if (pollActive && pollOptions.length >= 2) {
        const validOptions = pollOptions.filter(opt => opt.text.trim());
        if (validOptions.length >= 2) {
            pollData = validOptions.map(opt => ({ text: opt.text.trim(), votes: 0 }));
        }
    }
    
    const postData = {
        userId: currentUser.id,
        userName: currentUser.name,
        caption: caption,
        image: image || null,
        poll: pollData,
        time: new Date().toISOString()
    };
    
    console.log('📤 Отправка поста:', postData);
    
    try {
        const res = await fetch('/api/posts', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(postData)
        });
        
        if (res.ok) {
            alert('✅ Пост опубликован!');
            window.location.href = '/feed.html';
        } else {
            const error = await res.json();
            alert(`❌ Ошибка: ${error.error || 'Не удалось создать пост'}`);
        }
    } catch (error) {
        console.error('Ошибка:', error);
        alert('❌ Ошибка подключения к серверу');
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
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
        bgImage.src = GIF_URL; 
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
                bgImage.src = GIF_URL; 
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
    const loaded = await loadCurrentUser();
    if (!loaded) return;
    
    // Обработчики вкладок
    document.getElementById('tab-file').onclick = () => switchImageTab('file');
    document.getElementById('tab-url').onclick = () => switchImageTab('url');
    
    // Обработчики опроса
    document.getElementById('add-poll-btn').onclick = () => addPoll();
    document.getElementById('remove-poll-btn').onclick = () => removePoll();
    document.getElementById('add-option-btn').onclick = () => addPollOption();
    
    // Обработчик формы
    document.getElementById('create-post-form').addEventListener('submit', (e) => {
        e.preventDefault();
        createPost();
    });
});

// Глобальные функции
window.loadImageFromUrl = loadImageFromUrl;
window.clearImage = clearImage;
window.updatePollOption = updatePollOption;
window.removePollOption = removePollOption;