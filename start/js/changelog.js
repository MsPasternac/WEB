// start/js/changelog.js - функционал для отображения истории изменений

// Функция загрузки changelog из файла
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

// Функция отображения модального окна с изменениями
function showChangelogModal(changelog) {
    if (!changelog) {
        showNotification('❌ Не удалось загрузить список изменений', true);
        return;
    }
    
    // Создаем модальное окно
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
    
    // Создаем затемнение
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
    overlayModal.onclick = () => {
        document.body.removeChild(overlayModal);
        document.body.removeChild(modal);
    };
    
    // Формируем HTML модального окна
    let updatesHtml = '';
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
    
    modal.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; padding-bottom: 10px; border-bottom: 1px solid rgba(255,255,255,0.1);">
            <h3 style="font-size: 24px; background: linear-gradient(135deg, #fff, #aaccff); -webkit-background-clip: text; -webkit-text-fill-color: transparent;">📋 История изменений</h3>
            <button id="closeChangelogBtn" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer; padding: 0 10px; transition: all 0.2s;">&times;</button>
        </div>
        <div style="max-height: 60vh; overflow-y: auto; padding-right: 5px;">
            ${updatesHtml}
        </div>
        <div style="margin-top: 20px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.1); text-align: center; font-size: 12px; color: rgba(255,255,255,0.4);">
            Текущая версия: v${changelog.version}
        </div>
    `;
    
    document.body.appendChild(overlayModal);
    document.body.appendChild(modal);
    
    // Закрытие по кнопке
    document.getElementById('closeChangelogBtn').onclick = () => {
        document.body.removeChild(overlayModal);
        document.body.removeChild(modal);
    };
    
    // Закрытие по Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            if (document.body.contains(modal)) {
                document.body.removeChild(overlayModal);
                document.body.removeChild(modal);
            }
        }
    });
}

// Добавляем стили для анимации модального окна
function addChangelogStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes modalSlideIn {
            from {
                opacity: 0;
                transform: translate(-50%, -50%) scale(0.9);
            }
            to {
                opacity: 1;
                transform: translate(-50%, -50%) scale(1);
            }
        }
        
        .changelog-modal::-webkit-scrollbar {
            width: 6px;
        }
        
        .changelog-modal::-webkit-scrollbar-track {
            background: rgba(255, 255, 255, 0.1);
            border-radius: 3px;
        }
        
        .changelog-modal::-webkit-scrollbar-thumb {
            background: #8B0000;
            border-radius: 3px;
        }
        
        .changelog-modal::-webkit-scrollbar-thumb:hover {
            background: #6a0000;
        }
        
        #closeChangelogBtn:hover {
            color: #8B0000;
            transform: scale(1.1);
        }
    `;
    document.head.appendChild(style);
}

// Инициализация обработчика клика на версию
function initChangelog() {
    addChangelogStyles();
    
    const versionElement = document.getElementById('version');
    if (versionElement) {
        versionElement.style.cursor = 'pointer';
        versionElement.addEventListener('click', async () => {
            const changelog = await loadChangelog();
            showChangelogModal(changelog);
        });
    }
}

// Экспортируем функции
window.initChangelog = initChangelog;
window.showChangelogModal = showChangelogModal;
window.loadChangelog = loadChangelog;

// Запускаем при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
    initChangelog();
});