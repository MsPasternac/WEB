// start/js/animations.js - анимации для всех страниц

// Плавный переход между страницами
function initPageTransition() {
    document.querySelectorAll('a').forEach(link => {
        // Пропускаем ссылки с якорями и внешние ссылки
        if (link.href && !link.href.includes('#') && !link.href.startsWith('http')) {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                document.body.classList.add('fade-out');
                setTimeout(() => {
                    window.location.href = this.href;
                }, 200);
            });
        }
    });
}

// Анимация появления элементов при скролле
function initScrollAnimations() {
    const elements = document.querySelectorAll('.form-group, .login-toggle, .footer, .login-link');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'fadeIn 0.5s ease forwards';
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    
    elements.forEach(el => observer.observe(el));
}

// Анимация при фокусе на поле ввода
function initInputAnimations() {
    const inputs = document.querySelectorAll('input, textarea');
    
    inputs.forEach(input => {
        input.addEventListener('focus', function() {
            this.parentElement.classList.add('focused');
            this.style.transform = 'scale(1.01)';
        });
        
        input.addEventListener('blur', function() {
            this.parentElement.classList.remove('focused');
            this.style.transform = 'scale(1)';
        });
    });
}

// Анимация ошибки для поля
function animateFieldError(field) {
    field.classList.add('input-error');
    field.style.borderColor = '#ff6b6b';
    setTimeout(() => {
        field.classList.remove('input-error');
    }, 300);
}

// Анимация успешной валидации
function animateFieldSuccess(field) {
    field.style.borderColor = '#4ecdc4';
    setTimeout(() => {
        field.style.borderColor = '';
    }, 1000);
}

// Эффект пульсации для кнопки
function addRippleEffect(button) {
    button.addEventListener('click', function(e) {
        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = e.clientX - rect.left - size / 2;
        const y = e.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = `${size}px`;
        ripple.style.left = `${x}px`;
        ripple.style.top = `${y}px`;
        ripple.style.position = 'absolute';
        ripple.style.borderRadius = '50%';
        ripple.style.background = 'rgba(255, 255, 255, 0.3)';
        ripple.style.transform = 'scale(0)';
        ripple.style.transition = 'transform 0.5s, opacity 0.5s';
        ripple.style.pointerEvents = 'none';
        
        this.style.position = 'relative';
        this.style.overflow = 'hidden';
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.style.transform = 'scale(2)';
            ripple.style.opacity = '0';
        }, 10);
        
        setTimeout(() => {
            ripple.remove();
        }, 500);
    });
}

// Анимация появления уведомления
function showAnimatedNotification(message, isError = false) {
    const notification = document.createElement('div');
    notification.className = isError ? 'error-message' : 'success-message';
    notification.textContent = message;
    notification.style.position = 'fixed';
    notification.style.top = '20px';
    notification.style.right = '20px';
    notification.style.zIndex = '2000';
    notification.style.maxWidth = '300px';
    notification.style.animation = 'slideInRight 0.3s ease';
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Добавляем стили для анимаций
function addAnimationStyles() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInRight {
            from {
                transform: translateX(100%);
                opacity: 0;
            }
            to {
                transform: translateX(0);
                opacity: 1;
            }
        }
        
        @keyframes slideOutRight {
            from {
                transform: translateX(0);
                opacity: 1;
            }
            to {
                transform: translateX(100%);
                opacity: 0;
            }
        }
        
        .input-error {
            animation: shake 0.3s ease;
        }
        
        .ripple {
            position: absolute;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.3);
            transform: scale(0);
            pointer-events: none;
        }
        
        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateX(-10px);
            }
            to {
                opacity: 1;
                transform: translateX(0);
            }
        }
        
        @keyframes shake {
            0%, 100% { transform: translateX(0); }
            25% { transform: translateX(-5px); }
            75% { transform: translateX(5px); }
        }
    `;
    document.head.appendChild(style);
}

// Инициализация всех анимаций
function initAnimations() {
    addAnimationStyles();
    initPageTransition();
    initScrollAnimations();
    initInputAnimations();
    
    const buttons = document.querySelectorAll('.login-btn, .register-btn, .bg-toggle-btn');
    buttons.forEach(btn => addRippleEffect(btn));
}

// Функция показа уведомления о тезках
function showNamesakeNotification(count, names) {
    if (count === 0) return;
    
    const notification = document.createElement('div');
    notification.className = 'namesake-notification';
    notification.style.cssText = `
        position: fixed;
        bottom: 80px;
        right: 20px;
        background: rgba(0, 0, 0, 0.8);
        backdrop-filter: blur(10px);
        border: 1px solid #ffd93d;
        border-radius: 16px;
        padding: 12px 20px;
        max-width: 300px;
        z-index: 1000;
        animation: slideInRight 0.3s ease;
        cursor: pointer;
    `;
    
    notification.innerHTML = `
        <div style="display: flex; align-items: center; gap: 10px;">
            <span style="font-size: 24px;">👥</span>
            <div>
                <div style="font-weight: 600; color: #ffd93d;">Найдено ${count} тезок!</div>
                <div style="font-size: 12px; color: rgba(255,255,255,0.7);">
                    ${names.slice(0, 3).map(n => `@${n}`).join(', ')}
                    ${count > 3 ? ` и еще ${count - 3}` : ''}
                </div>
            </div>
        </div>
    `;
    
    notification.onclick = () => {
        const namesakeList = document.getElementById('namesake-list');
        if (namesakeList) {
            namesakeList.classList.toggle('show');
        }
        notification.remove();
    };
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        if (notification.parentNode) {
            notification.style.animation = 'slideOutRight 0.3s ease';
            setTimeout(() => notification.remove(), 300);
        }
    }, 5000);
}

// Функция обновления класса bg-active на body (для динамических стилей)
function updateBodyClass(bgActive) {
    if (bgActive) {
        document.body.classList.add('bg-active');
    } else {
        document.body.classList.remove('bg-active');
    }
}

// Экспортируем функции в глобальную область
window.initAnimations = initAnimations;
window.animateFieldError = animateFieldError;
window.animateFieldSuccess = animateFieldSuccess;
window.showAnimatedNotification = showAnimatedNotification;
window.showNamesakeNotification = showNamesakeNotification;
window.updateBodyClass = updateBodyClass;

// Запускаем анимации при загрузке DOM
document.addEventListener('DOMContentLoaded', () => {
    initAnimations();
    
    // Проверяем сохраненное состояние фона и применяем класс
    const savedBgState = localStorage.getItem('bgActive');
    if (savedBgState === 'true') {
        document.body.classList.add('bg-active');
    } else {
        document.body.classList.remove('bg-active');
    }
});