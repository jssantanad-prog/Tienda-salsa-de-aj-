// Funciones de autenticación - MEJORADO

document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');

    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    if (registerForm) {
        registerForm.addEventListener('submit', handleRegister);
    }
});

async function handleLogin(e) {
    e.preventDefault();
    
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    
    try {
        submitButton.textContent = 'Iniciando sesión...';
        submitButton.disabled = true;

        const formData = new FormData(e.target);
        const data = {
            correo: formData.get('correo').trim(),
            password: formData.get('password')
        };

        // Validación cliente
        if (!data.correo || !data.password) {
            throw new Error('Todos los campos son obligatorios');
        }

        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Error en el servidor');
        }

        if (result.success) {
            showNotification('Inicio de sesión exitoso', 'success');
            setTimeout(() => {
                window.location.href = '/productos';
            }, 1000);
        } else {
            throw new Error(result.error || 'Error en el inicio de sesión');
        }

    } catch (error) {
        console.error('Error:', error);
        showNotification(error.message, 'error');
    } finally {
        submitButton.textContent = originalText;
        submitButton.disabled = false;
    }
}

async function handleRegister(e) {
    e.preventDefault();
    
    const submitButton = e.target.querySelector('button[type="submit"]');
    const originalText = submitButton.textContent;
    
    try {
        submitButton.textContent = 'Registrando...';
        submitButton.disabled = true;

        const formData = new FormData(e.target);
        const password = formData.get('password');
        const confirmPassword = formData.get('confirmPassword');

        // Validaciones cliente
        if (password !== confirmPassword) {
            throw new Error('Las contraseñas no coinciden');
        }

        if (password.length < 6) {
            throw new Error('La contraseña debe tener al menos 6 caracteres');
        }

        const data = {
            nombres: formData.get('nombres').trim(),
            correo: formData.get('correo').trim(),
            password: password
        };

        // Validar campos vacíos
        if (!data.nombres || !data.correo || !data.password) {
            throw new Error('Todos los campos son obligatorios');
        }

        // Validar formato email básico
        if (!isValidEmail(data.correo)) {
            throw new Error('Formato de correo electrónico inválido');
        }

        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || 'Error en el servidor');
        }

        if (result.success) {
            showNotification('Registro exitoso. Redirigiendo...', 'success');
            setTimeout(() => {
                window.location.href = '/productos';
            }, 1500);
        } else {
            throw new Error(result.error || 'Error en el registro');
        }

    } catch (error) {
        console.error('Error:', error);
        showNotification(error.message, 'error');
    } finally {
        submitButton.textContent = originalText;
        submitButton.disabled = false;
    }
}

// Función para validar email
function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

// Función para mostrar notificaciones
function showNotification(message, type = 'info') {
    // Remover notificación anterior si existe
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }

    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 5px;
        color: white;
        font-weight: bold;
        z-index: 1000;
        animation: slideIn 0.3s ease;
        ${type === 'error' ? 'background: #f44336;' : ''}
        ${type === 'success' ? 'background: #4CAF50;' : ''}
        ${type === 'info' ? 'background: #2196F3;' : ''}
    `;

    document.body.appendChild(notification);

    // Auto-remover después de 5 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

async function logout() {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Sesión cerrada exitosamente', 'success');
            setTimeout(() => {
                window.location.href = '/';
            }, 1000);
        } else {
            throw new Error('Error al cerrar sesión');
        }
    } catch (error) {
        console.error('Error al cerrar sesión:', error);
        showNotification('Error al cerrar sesión', 'error');
    }
}
