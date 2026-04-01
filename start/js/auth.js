// start/js/auth.js - логика страницы входа

let loginType = 'email';
let bgActive = false;
const GIF_URL = 'https://i.pinimg.com/originals/58/f0/33/58f033852717142f03f4155b3d04d4bd.gif';

const bgImage = document.getElementById('bgImage');
const overlay = document.getElementById('overlay');
const bgToggleBtn = document.getElementById('bgToggleBtn');
const loginBtn = document.getElementById('loginBtn');
const versionBtn = document.getElementById('versionBtn');

// ===== CHANGELOG ФУНКЦИИ =====

async function loadChangelog() {
    try {
        const response = await fetch('/changelog.json');
        if (!response.ok) throw new Error('Не удалось загрузить changelog');
        const data = await response.json();
        return data;
    } catch (error) {
        console.error('Ошибка загрузки changelog:', error);
        return null;
    }
}

function showMessage(message, isError = false) {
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

function showChangelogModal(changelog) {
    if (!changelog) {
        showMessage('❌ Не удалось загрузить список изменений', true);
        return;
    }
    
    const overlayModal = document.createElement('div');
    overlayModal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.7);
        backdrop-filter: blur(5px);
        z-index: 9999;
        animation: fadeIn 0.3s ease;
    `;
    
    const modal = document.createElement('div');
    modal.className = 'changelog-modal';
    modal.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        width: 90%;
        max-width: 500px;
        max-height: 80vh;
        background: rgba(20, 20, 30, 0.95);
        backdrop-filter: blur(20px);
        border: 1px solid rgba(139, 0, 0, 0.3);
        border-radius: 20px;
        padding: 20px;
        z-index: 10000;
        overflow-y: auto;
        animation: modalSlideIn 0.3s ease;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
    `;
    
    overlayModal.onclick = () => {
        document.body.removeChild(overlayModal);
        document.body.removeChild(modal);
    };
    
    let updatesHtml = '';
    if (changelog.updates && changelog.updates.length > 0) {
        changelog.updates.forEach(update => {
            updatesHtml += `
                <div style="margin-bottom: 25px; border-left: 3px solid #8B0000; padding-left: 15px;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                        <span style="font-size: 18px; font-weight: bold; color: #8B0000;">v${update.version}</span>
                        <span style="font-size: 12px; color: rgba(255,255,255,0.5);">${update.date}</span>
                    </div>
                    <ul style="list-style: none; padding-left: 0;">
                        ${update.changes.map(change => `
                            <li style="margin-bottom: 8px; font-size: 14px; display: flex; align-items: start; gap: 8px;">
                                <span style="color: #8B0000;">•</span>
                                <span>${change}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>
            `;
        });
    } else {
        updatesHtml = '<div style="text-align: center; padding: 40px; color: rgba(255,255,255,0.5);">Нет данных об изменениях</div>';
    }
    
    modal.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
            <h3 style="font-size: 24px; background: linear-gradient(135deg, #fff, #aaccff); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">📋 История изменений</h3>
            <button id="closeChangelogBtn" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0 10px; transition: all 0.2s;">&times;</button>
        </div>
        <div style="max-height: 60vh; overflow-y: auto; padding-right: 5px;">
            ${updatesHtml}
        </div>
        <div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.1); text-align: center; font-size: 12px; color: rgba(255,255,255,0.4);">
            Текущая версия: v${changelog.version || '1.0.1'}
        </div>
    `;
    
    document.body.appendChild(overlayModal);
    document.body.appendChild(modal);
    
    const closeBtn = document.getElementById('closeChangelogBtn');
    if (closeBtn) {
        closeBtn.onclick = () => {
            document.body.removeChild(overlayModal);
            document.body.removeChild(modal);
        };
    }
    
    const escapeHandler = (e) => {
        if (e.key === 'Escape') {
            if (document.body.contains(modal)) {
                document.body.removeChild(overlayModal);
                document.body.removeChild(modal);
                document.removeEventListener('keydown', escapeHandler);
            }
        }
    };
    document.addEventListener('keydown', escapeHandler);
}

function initVersionButton() {
    if (versionBtn) {
        versionBtn.addEventListener('click', async () => {
            versionBtn.style.transform = 'scale(0.95)';
            setTimeout(() => {
                versionBtn.style.transform = '';
            }, 150);
            
            const changelog = await loadChangelog();
            showChangelogModal(changelog);
        });
    }
}

initVersionButton();

// ===== ОСНОВНАЯ ЛОГИКА =====

function updateStyles() {
    if (bgActive) {
        loginBtn.className = 'login-btn glass';
        bgToggleBtn.className = 'bg-toggle-btn glass';
        if (versionBtn) {
            versionBtn.style.background = 'rgba(255, 255, 255, 0.1)';
            versionBtn.style.backdropFilter = 'blur(10px)';
            versionBtn.style.border = '1px solid rgba(255, 255, 255, 0.2)';
        }
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.style.color = 'rgba(255, 255, 255, 0.6)';
        });
        if (document.querySelector('.toggle-btn.active')) {
            document.querySelector('.toggle-btn.active').style.color = 'white';
            document.querySelector('.toggle-btn.active').style.borderBottomColor = 'rgba(255, 255, 255, 0.5)';
        }
    } else {
        loginBtn.className = 'login-btn normal';
        bgToggleBtn.className = 'bg-toggle-btn normal';
        if (versionBtn) {
            versionBtn.style.background = 'rgba(0, 0, 0, 0.5)';
            versionBtn.style.backdropFilter = 'blur(5px)';
            versionBtn.style.border = '1px solid rgba(255, 255, 255, 0.2)';
        }
        document.querySelectorAll('.toggle-btn').forEach(btn => {
            btn.style.color = 'rgba(255, 255, 255, 0.5)';
        });
        if (document.querySelector('.toggle-btn.active')) {
            document.querySelector('.toggle-btn.active').style.color = '#8B0000';
            document.querySelector('.toggle-btn.active').style.borderBottomColor = '#8B0000';
        }
    }
}

function detectLoginType(value) {
    if (!value) return 'email';
    if (value.includes('@') && value.includes('.') && value.indexOf('@') > 0 && value.indexOf('.') > value.indexOf('@')) return 'email';
    if (value.startsWith('@')) return 'tag';
    if (/^[a-zA-Z0-9_]+$/.test(value)) return 'tag';
    return 'email';
}

function updateUIType(type) {
    loginType = type;
    const toggleEmail = document.getElementById('toggleEmail');
    const toggleTag = document.getElementById('toggleTag');
    const loginInput = document.getElementById('loginInput');
    const inputTypeBadge = document.getElementById('inputTypeBadge');
    
    if (type === 'email') {
        toggleEmail.classList.add('active');
        toggleTag.classList.remove('active');
        inputTypeBadge.innerHTML = '📧 будет отправлен на email';
        loginInput.placeholder = 'your@email.com';
    } else {
        toggleEmail.classList.remove('active');
        toggleTag.classList.add('active');
        inputTypeBadge.innerHTML = '@ будет использован как никнейм';
        loginInput.placeholder = 'username';
    }
}

const savedBgState = localStorage.getItem('bgActive');
if (savedBgState === 'true') {
    bgActive = true;
    bgImage.src = GIF_URL;
    bgImage.classList.add('active');
    overlay.style.background = 'rgba(0, 0, 0, 0.5)';
}
updateStyles();

bgToggleBtn.addEventListener('click', () => {
    bgActive = !bgActive;
    localStorage.setItem('bgActive', bgActive);
    if (bgActive) {
        bgImage.src = GIF_URL;
        bgImage.classList.add('active');
        overlay.style.background = 'rgba(0, 0, 0, 0.5)';
    } else {
        bgImage.classList.remove('active');
        overlay.style.background = 'rgba(0, 0, 0, 0)';
        setTimeout(() => { if (!bgActive) bgImage.src = ''; }, 500);
    }
    updateStyles();
});

document.getElementById('toggleEmail').addEventListener('click', () => updateUIType('email'));
document.getElementById('toggleTag').addEventListener('click', () => updateUIType('tag'));

const loginInput = document.getElementById('loginInput');
if (loginInput) {
    loginInput.addEventListener('input', function(e) {
        const value = this.value.trim();
        const detectedType = detectLoginType(value);
        if (detectedType !== loginType) updateUIType(detectedType);
    });
}

const registerLink = document.getElementById('registerLink');
if (registerLink) {
    registerLink.addEventListener('click', function(e) {
        e.preventDefault();
        document.body.classList.add('fade-out');
        setTimeout(() => { window.location.href = 'register.html'; }, 200);
    });
}

const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        let login = document.getElementById('loginInput').value.trim();
        const password = document.getElementById('passwordInput').value;
        
        if (!login || !password) {
            showMessage('❌ Заполните все поля', true);
            return;
        }
        
        if (loginType === 'tag') {
            login = login.replace('@', '');
            if (!/^[a-zA-Z0-9_]{3,20}$/.test(login)) {
                showMessage('❌ Неверный формат никнейма\nТолько латиница, цифры, _ (3-20 символов)', true);
                return;
            }
            login = '@' + login;
        }
        
        const loader = document.getElementById('loader');
        if (loader) loader.style.display = 'flex';
        
        try {
            const res = await fetch('/api/login', { 
                method: 'POST', 
                headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify({ login, password }) 
            });
            const data = await res.json();
            if (loader) loader.style.display = 'none';
            
            if (data.success) {
                localStorage.setItem('currentUser', JSON.stringify(data.user));
                localStorage.setItem('currentUserId', data.user.id);
                document.body.classList.add('fade-out');
                setTimeout(() => { window.location.href = 'feed.html'; }, 200);
            } else {
                showMessage(data.error || '❌ Ошибка входа', true);
            }
        } catch (err) {
            if (loader) loader.style.display = 'none';
            const users = JSON.parse(localStorage.getItem('users')) || [];
            const user = users.find(u => (u.login === login || u.email === login) && u.password === password);
            
            if (user) {
                const { password: _, ...safe } = user;
                localStorage.setItem('currentUser', JSON.stringify(safe));
                localStorage.setItem('currentUserId', user.id);
                document.body.classList.add('fade-out');
                setTimeout(() => { window.location.href = 'feed.html'; }, 200);
            } else {
                showMessage('❌ Ошибка подключения к серверу', true);
            }
        }
    });
}

updateUIType('email');