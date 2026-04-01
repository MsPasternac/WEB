// search/js/search.js - страница поиска пользователей с киношным режимом

let currentUser = null;
let allUsers = [];
let bgActive = false;
let isSearching = false;
const GIF_URL = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif';

const bgImage = document.getElementById('bgImage');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');

// ===== АНИМАЦИИ =====
function addAnimation(element, animationName, duration = 0.3) {
    if (!element) return;
    element.style.animation = `${animationName} ${duration}s ease`;
    setTimeout(() => {
        if (element) element.style.animation = '';
    }, duration * 1000);
}

function showLoader() {
    const loader = document.getElementById('loader');
    if (loader) {
        loader.style.display = 'flex';
        addAnimation(loader, 'fadeIn', 0.2);
    }
}

function hideLoader() {
    const loader = document.getElementById('loader');
    if (loader) {
        addAnimation(loader, 'fadeOut', 0.2);
        setTimeout(() => {
            if (loader) loader.style.display = 'none';
        }, 200);
    }
}

// ===== ФУНКЦИИ АВАТАРА =====
function setAvatar(container, userData, isMini = false) {
    if (!container) return;
    container.innerHTML = '';
    const firstLetter = (userData.name || 'U')[0].toUpperCase();
    
    if (userData.avatar && userData.avatar !== 'null' && userData.avatar !== '') {
        const img = document.createElement('img');
        img.src = userData.avatar;
        img.style.cssText = 'width:100%;height:100%;object-fit:cover';
        img.onerror = () => {
            container.innerHTML = `<div class="default-avatar">${firstLetter}</div>`;
        };
        img.onload = () => {
            addAnimation(container, 'scaleIn', 0.2);
        };
        container.appendChild(img);
    } else {
        container.innerHTML = `<div class="default-avatar">${firstLetter}</div>`;
        addAnimation(container, 'scaleIn', 0.2);
    }
}

// ===== ПОЛУЧИТЬ ЦВЕТ ПОЛЬЗОВАТЕЛЯ =====
function getUserColor(userId) {
    const savedColor = localStorage.getItem(`borderColor_${userId}`);
    if (savedColor) return savedColor;
    return '#8B0000';
}

// ===== ЗАГРУЗКА ПОЛЬЗОВАТЕЛЯ =====
async function loadCurrentUser() {
    const userId = localStorage.getItem('currentUserId');
    console.log('🔍 Загрузка пользователя с ID:', userId);
    
    if (!userId) {
        console.error('❌ Нет currentUserId в localStorage');
        setTimeout(() => {
            window.location.href = '../../index.html';
        }, 1500);
        return false;
    }
    
    try {
        showLoader();
        const response = await fetch(`/api/users/${userId}`);
        if (!response.ok) throw new Error('Пользователь не найден');
        currentUser = await response.json();
        
        console.log('✅ Пользователь загружен:', currentUser.name);
        
        // Сохраняем в глобальную область
        window.currentUser = currentUser;
        
        // Обновляем интерфейс
        const sidebarName = document.getElementById('sidebar-name');
        if (sidebarName) {
            sidebarName.textContent = currentUser.name;
            addAnimation(sidebarName, 'fadeIn', 0.3);
        }
        
        setAvatar(document.getElementById('profile-mini-avatar'), currentUser, true);
        
        // Применяем цвет обводки
        applyBorderColor();
        
        // Применяем фон пользователя (киношный режим)
        applyUserBackground(currentUser);
        
        hideLoader();
        return true;
    } catch (error) {
        console.error('❌ Ошибка загрузки пользователя:', error);
        hideLoader();
        return false;
    }
}

// ===== ПРИМЕНЕНИЕ ФОНА ПОЛЬЗОВАТЕЛЯ (КИНОШНЫЙ РЕЖИМ) =====
function applyUserBackground(user) {
    if (!user) return;
    
    const img = document.getElementById('bgImage');
    const overlayEl = document.getElementById('overlay');
    
    console.log('🎨 Применяем фон для пользователя:', user.name);
    console.log('📦 Данные фона из БД:', user.background);
    console.log('📦 Тип фона:', user.background_type);
    
    // Проверяем фон из данных пользователя
    if (user.background && user.background !== 'null' && user.background !== '') {
        // Определяем тип
        let bgType = user.background_type;
        if (!bgType || bgType === 'image') {
            // Определяем по расширению
            if (user.background.match(/\.(mp4|webm|ogg|gif)$/i)) {
                bgType = user.background.match(/\.(mp4|webm|ogg)$/i) ? 'video' : 'gif';
            }
        }
        
        const isVideo = bgType === 'video' || bgType === 'gif';
        
        if (isVideo && img) {
            img.src = user.background;
            img.style.display = 'block';
            img.classList.add('active');
            console.log('🎬 GIF/Видео фон применен');
        } else if (img) {
            img.src = user.background;
            img.style.display = 'block';
            img.classList.add('active');
            console.log('🖼️ Изображение фона применено');
        }
        if (overlayEl) overlayEl.style.background = 'rgba(0, 0, 0, 0.5)';
        bgActive = true;
        document.body.classList.add('bg-active');
        localStorage.setItem('bgActive', 'true');
    } else {
        console.log('❌ Нет фона у пользователя');
        if (overlayEl) overlayEl.style.background = 'rgba(0, 0, 0, 0)';
        bgActive = false;
        document.body.classList.remove('bg-active');
        localStorage.setItem('bgActive', 'false');
    }
    updateStyles();
}

// ===== ПРИМЕНЕНИЕ ЦВЕТА ОБВОДКИ =====
function applyBorderColor() {
    if (!currentUser) return;
    const savedColor = localStorage.getItem(`borderColor_${currentUser.id}`);
    if (savedColor) {
        const miniAvatar = document.querySelector('.profile-mini-avatar');
        if (miniAvatar) {
            miniAvatar.style.borderColor = savedColor;
            addAnimation(miniAvatar, 'pulse', 0.3);
        }
        const miniCard = document.querySelector('.profile-mini-card');
        if (miniCard) {
            miniCard.style.borderColor = savedColor;
        }
        const sidebarName = document.getElementById('sidebar-name');
        if (sidebarName) {
            sidebarName.style.color = savedColor;
        }
    }
}

// ===== ЗАГРУЗКА ВСЕХ ПОЛЬЗОВАТЕЛЕЙ =====
async function loadUsers() {
    try {
        const response = await fetch('/api/users');
        if (!response.ok) throw new Error('Ошибка загрузки');
        allUsers = await response.json();
        console.log(`✅ Загружено ${allUsers.length} пользователей`);
        return allUsers;
    } catch (error) {
        console.error('❌ Ошибка загрузки пользователей:', error);
        return [];
    }
}

// ===== ПОИСК ПОЛЬЗОВАТЕЛЕЙ С ПОХОЖИМ ИМЕНЕМ =====
function searchSimilarNames(searchTerm) {
    if (!searchTerm.trim()) return [];
    
    const searchLower = searchTerm.toLowerCase();
    
    // Функция для вычисления схожести строк (Levenshtein distance)
    function getSimilarity(str1, str2) {
        const longer = str1.length > str2.length ? str1 : str2;
        const shorter = str1.length > str2.length ? str2 : str1;
        if (longer.length === 0) return 1.0;
        
        const costs = [];
        for (let i = 0; i <= shorter.length; i++) {
            let lastValue = i;
            for (let j = 0; j <= longer.length; j++) {
                if (i === 0) costs[j] = j;
                else {
                    if (j > 0) {
                        let newValue = costs[j - 1];
                        if (shorter.charAt(i - 1) !== longer.charAt(j - 1))
                            newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                        costs[j - 1] = lastValue;
                        lastValue = newValue;
                    }
                }
            }
            if (i > 0) costs[longer.length] = lastValue;
        }
        const distance = costs[longer.length];
        return 1 - (distance / longer.length);
    }
    
    return allUsers
        .filter(user => {
            if (!user.name) return false;
            const userNameLower = user.name.toLowerCase();
            // Точное совпадение
            if (userNameLower === searchLower) return true;
            // Начинается с поискового запроса
            if (userNameLower.startsWith(searchLower)) return true;
            // Содержит поисковый запрос
            if (userNameLower.includes(searchLower)) return true;
            // Проверяем тег
            if (user.tag && user.tag.toLowerCase().includes(searchLower)) return true;
            // Проверяем схожесть имен
            const similarity = getSimilarity(userNameLower, searchLower);
            if (similarity > 0.6) return true;
            return false;
        })
        .sort((a, b) => {
            // Сортировка по релевантности
            const aName = a.name.toLowerCase();
            const bName = b.name.toLowerCase();
            const searchLower = searchTerm.toLowerCase();
            
            // Точное совпадение в начале
            if (aName === searchLower && bName !== searchLower) return -1;
            if (bName === searchLower && aName !== searchLower) return 1;
            
            // Начинается с поиска
            if (aName.startsWith(searchLower) && !bName.startsWith(searchLower)) return -1;
            if (bName.startsWith(searchLower) && !aName.startsWith(searchLower)) return 1;
            
            // По длине имени
            return aName.length - bName.length;
        });
}

// ===== ОТОБРАЖЕНИЕ РЕЗУЛЬТАТОВ С АНИМАЦИЕЙ =====
async function renderResults(searchTerm) {
    if (isSearching) return;
    isSearching = true;
    
    const resultsDiv = document.getElementById('results');
    
    if (!searchTerm.trim()) {
        resultsDiv.innerHTML = `
            <div class="empty-state glass-card">
                <div class="empty-state-icon">🔍</div>
                <div>Введите имя или тег для поиска</div>
                <div style="font-size: 12px; margin-top: 10px; opacity: 0.7;">Например: Анна, @john, Мария</div>
            </div>
        `;
        addAnimation(resultsDiv, 'fadeIn', 0.3);
        isSearching = false;
        return;
    }
    
    // Показываем загрузку
    resultsDiv.innerHTML = `
        <div class="loading-results">
            <div class="spinner-small"></div>
            <div>Поиск пользователей...</div>
        </div>
    `;
    
    // Имитация задержки для анимации
    await new Promise(resolve => setTimeout(resolve, 300));
    
    const filteredUsers = searchSimilarNames(searchTerm);
    
    if (filteredUsers.length === 0) {
        resultsDiv.innerHTML = `
            <div class="empty-state glass-card">
                <div class="empty-state-icon">😔</div>
                <div>Пользователи не найдены</div>
                <div style="font-size: 12px; margin-top: 10px;">Попробуйте другое имя или тег</div>
                <div style="font-size: 12px; margin-top: 5px;">Похожие имена: ${findSimilarNames(searchTerm).join(', ') || 'нет'}</div>
            </div>
        `;
        addAnimation(resultsDiv, 'fadeIn', 0.3);
        isSearching = false;
        return;
    }
    
    // Функция для поиска похожих имен в базе
    function findSimilarNames(term) {
        const termLower = term.toLowerCase();
        const similar = allUsers
            .filter(u => u.name && u.name.toLowerCase().includes(termLower))
            .slice(0, 3)
            .map(u => u.name);
        return [...new Set(similar)];
    }
    
    resultsDiv.innerHTML = `
        <div class="results-stats">
            Найдено пользователей: ${filteredUsers.length}
            ${filteredUsers.length === 1 ? '👤' : '👥'}
        </div>
        <div class="results-list" id="results-list">
            ${filteredUsers.map((user, index) => `
                <div class="result-item" data-user-id="${user.id}" style="animation-delay: ${index * 0.05}s">
                    <div class="result-avatar" id="avatar-${user.id}">
                        ${(user.name || 'U')[0].toUpperCase()}
                    </div>
                    <div class="result-info">
                        <div class="result-name">${escapeHtml(user.name)}</div>
                        <div class="result-tag">@${escapeHtml(user.tag || user.name.toLowerCase())}</div>
                        ${user.bio ? `<div class="result-bio">${escapeHtml(user.bio.substring(0, 100))}${user.bio.length > 100 ? '...' : ''}</div>` : ''}
                    </div>
                    <div class="result-followers">
                        ${user.followers || 0} подписчиков
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    // Добавляем анимацию для каждого элемента
    const items = document.querySelectorAll('.result-item');
    items.forEach((item, index) => {
        item.style.opacity = '0';
        item.style.transform = 'translateY(20px)';
        setTimeout(() => {
            item.style.transition = 'all 0.3s ease';
            item.style.opacity = '1';
            item.style.transform = 'translateY(0)';
        }, index * 50);
    });
    
    // Загружаем аватары
    filteredUsers.forEach(user => {
        if (user.avatar && user.avatar !== 'null' && user.avatar !== '') {
            const avatarDiv = document.getElementById(`avatar-${user.id}`);
            if (avatarDiv) {
                const img = document.createElement('img');
                img.src = user.avatar;
                img.style.cssText = 'width:100%;height:100%;object-fit:cover';
                img.onload = () => {
                    avatarDiv.innerHTML = '';
                    avatarDiv.appendChild(img);
                    addAnimation(avatarDiv, 'scaleIn', 0.2);
                };
                img.onerror = () => {
                    avatarDiv.innerHTML = (user.name || 'U')[0].toUpperCase();
                };
            }
        }
    });
    
    // Добавляем обработчики кликов
    document.querySelectorAll('.result-item').forEach(item => {
        item.addEventListener('click', () => {
            const userId = item.dataset.userId;
            showUserProfile(userId);
        });
    });
    
    addAnimation(resultsDiv, 'fadeIn', 0.3);
    isSearching = false;
}

// ===== НАЙТИ ПОХОЖИЕ ИМЕНА =====
function findSimilarNames(term) {
    const termLower = term.toLowerCase();
    const similar = allUsers
        .filter(u => u.name && u.name.toLowerCase().includes(termLower))
        .slice(0, 5)
        .map(u => u.name);
    return [...new Set(similar)];
}

// ===== ОТКРЫТИЕ ПРОФИЛЯ =====
function showUserProfile(userId) {
    if (typeof window.showMiniProfile === 'function') {
        addAnimation(document.querySelector('.profile-mini-card'), 'pulse', 0.3);
        window.showMiniProfile(userId);
    } else {
        console.log('showMiniProfile не загружена, открываем страницу профиля');
        window.location.href = `../profile.html?user=${userId}`;
    }
}

// ===== ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ =====
function escapeHtml(str) {
    if (!str) return '';
    return String(str).replace(/[&<>]/g, m => ({'&':'&amp;','<':'&lt;','>':'&gt;'})[m]);
}

// ===== DEBOUNCE ДЛЯ ПОИСКА =====
function debounce(func, delay) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, delay);
    };
}

// ===== КИНОШНЫЙ РЕЖИМ (ФОН) =====
function updateStyles() {
    if (bgActive) {
        bgToggleBtn.className = 'bg-toggle-btn glass';
    } else {
        bgToggleBtn.className = 'bg-toggle-btn normal';
    }
}

// Загрузка сохраненного состояния фона (если нет пользовательского)
const savedBgState = localStorage.getItem('bgActive');
if (savedBgState === 'true' && !currentUser?.background) {
    bgActive = true;
    document.body.classList.add('bg-active');
    bgImage.src = GIF_URL;
    bgImage.classList.add('active');
    overlay.style.background = 'rgba(0, 0, 0, 0.5)';
}
updateStyles();

if (bgToggleBtn) {
    bgToggleBtn.addEventListener('click', () => {
        // Если у пользователя есть свой фон, не переключаем на GIF
        if (currentUser && currentUser.background && currentUser.background !== 'null' && currentUser.background !== '') {
            // Включаем/выключаем пользовательский фон
            if (bgActive) {
                // Выключаем фон
                bgActive = false;
                document.body.classList.remove('bg-active');
                bgImage.classList.remove('active');
                overlay.style.background = 'rgba(0, 0, 0, 0)';
                localStorage.setItem('bgActive', 'false');
            } else {
                // Включаем пользовательский фон
                bgActive = true;
                document.body.classList.add('bg-active');
                bgImage.src = currentUser.background;
                bgImage.classList.add('active');
                overlay.style.background = 'rgba(0, 0, 0, 0.5)';
                localStorage.setItem('bgActive', 'true');
            }
        } else {
            // Нет пользовательского фона, используем GIF
            bgActive = !bgActive;
            localStorage.setItem('bgActive', bgActive);
            if (bgActive) {
                document.body.classList.add('bg-active');
                bgImage.src = GIF_URL;
                bgImage.classList.add('active');
                overlay.style.background = 'rgba(0, 0, 0, 0.5)';
                addAnimation(bgToggleBtn, 'scaleIn', 0.3);
            } else {
                document.body.classList.remove('bg-active');
                bgImage.classList.remove('active');
                overlay.style.background = 'rgba(0, 0, 0, 0)';
                setTimeout(() => { if (!bgActive) bgImage.src = ''; }, 500);
            }
        }
        updateStyles();
    });
}

// ===== ФУНКЦИИ ДЛЯ УВЕДОМЛЕНИЙ =====
function openNotifications() {
    window.location.href = '/notifications/notifications.html';
}

async function updateNotificationBadge() {
    const userId = localStorage.getItem('currentUserId');
    if (!userId) return;
    try {
        const response = await fetch(`/api/notifications/${userId}`);
        if (!response.ok) return;
        const notifications = await response.json();
        const unreadCount = notifications.filter(n => !n.read).length;
        const badge = document.getElementById('notification-badge');
        if (badge) {
            badge.textContent = unreadCount;
            if (unreadCount > 0) {
                addAnimation(badge, 'pulse', 0.5);
            }
        }
    } catch (error) {
        console.error('Ошибка:', error);
    }
}

// ===== ЗАПУСК =====
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 Запуск страницы поиска...');
    
    // Добавляем CSS анимации
    const style = document.createElement('style');
    style.textContent = `
        @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
        }
        @keyframes fadeOut {
            from { opacity: 1; }
            to { opacity: 0; }
        }
        @keyframes scaleIn {
            from { transform: scale(0.8); opacity: 0; }
            to { transform: scale(1); opacity: 1; }
        }
        @keyframes slideInUp {
            from { transform: translateY(20px); opacity: 0; }
            to { transform: translateY(0); opacity: 1; }
        }
        @keyframes pulse {
            0% { transform: scale(1); }
            50% { transform: scale(1.05); }
            100% { transform: scale(1); }
        }
        .loading-results {
            text-align: center;
            padding: 40px;
            color: rgba(255,255,255,0.7);
        }
        .spinner-small {
            width: 30px;
            height: 30px;
            border: 2px solid rgba(255,255,255,0.3);
            border-top-color: #8B0000;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 10px;
        }
        .result-item {
            cursor: pointer;
            transition: all 0.3s ease;
        }
        .result-followers {
            font-size: 12px;
            color: rgba(255,255,255,0.5);
            background: rgba(0,0,0,0.3);
            padding: 4px 10px;
            border-radius: 20px;
            white-space: nowrap;
        }
        @keyframes spin {
            to { transform: rotate(360deg); }
        }
    `;
    document.head.appendChild(style);
    
    // Загружаем пользователя
    const loaded = await loadCurrentUser();
    if (loaded) {
        await loadUsers();
    }
    
    // Назначаем обработчики
    const searchInput = document.getElementById('searchInput');
    const searchBtn = document.getElementById('searchBtn');
    const notificationsBtn = document.getElementById('notifications-btn');
    
    const performSearch = () => {
        renderResults(searchInput.value);
    };
    
    if (searchBtn) {
        searchBtn.addEventListener('click', () => {
            addAnimation(searchBtn, 'scaleIn', 0.2);
            performSearch();
        });
    }
    if (searchInput) {
        searchInput.addEventListener('input', debounce(performSearch, 500));
        searchInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') performSearch();
        });
        setTimeout(() => {
            searchInput.focus();
            addAnimation(searchInput, 'fadeIn', 0.3);
        }, 100);
    }
    if (notificationsBtn) {
        notificationsBtn.addEventListener('click', () => {
            addAnimation(notificationsBtn, 'scaleIn', 0.2);
            openNotifications();
        });
    }
    
    // Обновляем бейдж уведомлений
    updateNotificationBadge();
    setInterval(updateNotificationBadge, 30000);
    
    // Применяем цвет для имени пользователя
    if (currentUser) {
        const savedColor = localStorage.getItem(`borderColor_${currentUser.id}`);
        if (savedColor) {
            const sidebarName = document.getElementById('sidebar-name');
            if (sidebarName) sidebarName.style.color = savedColor;
        }
    }
    
    console.log('✅ Страница поиска готова');
    
    // Анимация появления страницы
    addAnimation(document.querySelector('.search-main'), 'fadeIn', 0.5);
});

// Экспорт глобальных функций
window.setAvatar = setAvatar;
window.getUserColor = getUserColor;
window.showUserProfile = showUserProfile;
window.currentUser = currentUser;
window.renderResults = renderResults;