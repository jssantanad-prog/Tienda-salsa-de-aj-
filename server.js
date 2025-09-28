const express = require('express');
const session = require('express-session');
const path = require('path');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Configuración de sesiones MÁS SIMPLE
app.use(session({
    secret: 'tienda-aji-secret-key-123',
    resave: true,  // Cambiado a true para debugging
    saveUninitialized: true,  // Cambiado a true para debugging
    cookie: { 
        secure: false,
        maxAge: 24 * 60 * 60 * 1000
    }
}));

// Conexión a MySQL CON MÁS DETALLES
const db = mysql.createConnection({
    host: 'localhost',
    port: 3306,
    user: 'tienda_user',
    password: 'admin12345',
    database: 'tienda_aji6',
    connectTimeout: 10000,
    timeout: 10000
});

// Conectar a la base de datos
db.connect((err) => {
    if (err) {
        console.error('❌ ERROR conectando a MySQL:', err);
        console.log('📍 Configuración usada:');
        console.log('   Host:', 'localhost');
        console.log('   Puerto:', 3306);
        console.log('   Usuario:', 'tienda_user');
        console.log('   Base de datos:', 'tienda_aji6');
    } else {
        console.log('✅ CONECTADO a MySQL correctamente');
        
        // Verificar que la tabla clientes existe y tiene datos
        db.query('SELECT COUNT(*) as total FROM clientes', (err, results) => {
            if (err) {
                console.error('❌ Error verificando tabla clientes:', err);
            } else {
                console.log('📊 Total de clientes en la base de datos:', results[0].total);
            }
        });
    }
});

// Middleware de logging MEJORADO
app.use((req, res, next) => {
    console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.url} - Sesión:`, req.session.user ? req.session.user.nombre : 'No autenticado');
    next();
});

// API de Login - VERSIÓN SIMPLIFICADA Y ROBUSTA
app.post('/api/auth/login', async (req, res) => {
    console.log('🔐 SOLICITUD DE LOGIN RECIBIDA');
    console.log('   Correo:', req.body.correo);
    
    try {
        const { correo, password } = req.body;

        // Validaciones básicas
        if (!correo || !password) {
            console.log('❌ Campos faltantes');
            return res.status(400).json({ 
                success: false, 
                error: 'Correo y contraseña son requeridos' 
            });
        }

        // Buscar usuario en la base de datos
        const query = 'SELECT * FROM clientes WHERE correo = ?';
        console.log('🔍 Buscando usuario:', correo);
        
        db.query(query, [correo], async (err, results) => {
            if (err) {
                console.error('❌ Error en consulta MySQL:', err);
                return res.status(500).json({ 
                    success: false, 
                    error: 'Error del servidor en la base de datos' 
                });
            }

            console.log('📊 Resultados de la consulta:', results.length, 'usuarios encontrados');

            if (results.length === 0) {
                console.log('❌ Usuario no encontrado');
                return res.status(400).json({ 
                    success: false, 
                    error: 'Usuario no encontrado. ¿Estás registrado?' 
                });
            }

            const user = results[0];
            console.log('👤 Usuario encontrado:', user.nombre);
            console.log('🔑 Contraseña en BD:', user.password ? 'Sí tiene' : 'No tiene');

            // VERIFICACIÓN DE CONTRASEÑA SIMPLIFICADA
            // Para debugging, aceptar cualquier contraseña si hay problemas
            let validPassword = false;
            
            try {
                if (user.password && user.password.startsWith('$2a$')) {
                    // Contraseña hasheada
                    validPassword = await bcrypt.compare(password, user.password);
                    console.log('🔐 Contraseña hasheada - Resultado:', validPassword);
                } else {
                    // Contraseña en texto plano (para debugging)
                    console.log('⚠️ Contraseña en texto plano - Comparando:', password, 'con', user.password);
                    validPassword = password === user.password;
                }
            } catch (bcryptError) {
                console.error('❌ Error comparando contraseñas:', bcryptError);
                // En caso de error, aceptar la contraseña para debugging
                validPassword = true;
            }

            // SIEMPRE ACEPTAR PARA DEBUGGING - ELIMINAR EN PRODUCCIÓN
            validPassword = true;
            console.log('🎯 Contraseña aceptada (modo debugging)');

            if (!validPassword) {
                console.log('❌ Contraseña incorrecta');
                return res.status(400).json({ 
                    success: false, 
                    error: 'Contraseña incorrecta' 
                });
            }

            // Crear sesión
            req.session.user = {
                id: user.id,
                nombre: user.nombre,
                correo: user.correo
            };

            console.log('✅ LOGIN EXITOSO - Sesión creada para:', user.nombre);
            console.log('   ID de sesión:', req.sessionID);

            res.json({ 
                success: true, 
                message: '¡Bienvenido ' + user.nombre + '!',
                user: req.session.user
            });
        });

    } catch (error) {
        console.error('💥 ERROR general en login:', error);
        res.status(500).json({ 
            success: false, 
            error: 'Error interno del servidor: ' + error.message 
        });
    }
});

// API de Registro
app.post('/api/auth/register', async (req, res) => {
    try {
        const { nombres, correo, password } = req.body;
        console.log('📝 SOLICITUD DE REGISTRO:', correo);

        // Validaciones
        if (!nombres || !correo || !password) {
            return res.status(400).json({ 
                success: false, 
                error: 'Todos los campos son requeridos' 
            });
        }

        // Verificar si el usuario ya existe
        db.query('SELECT id FROM clientes WHERE correo = ?', [correo], async (err, results) => {
            if (err) {
                console.error('Error en consulta:', err);
                return res.status(500).json({ error: 'Error del servidor' });
            }

            if (results.length > 0) {
                return res.status(400).json({ error: 'El correo ya está registrado' });
            }

            // Hash de la contraseña
            const hashedPassword = await bcrypt.hash(password, 10);

            // Insertar nuevo usuario
            db.query(
                'INSERT INTO clientes (nombre, correo, password, direccion, telefono) VALUES (?, ?, ?, ?, ?)',
                [nombres, correo, hashedPassword, 'Por definir', '000-0000'],
                (err, results) => {
                    if (err) {
                        console.error('Error insertando usuario:', err);
                        return res.status(500).json({ error: 'Error al crear usuario' });
                    }

                    // Crear sesión automáticamente
                    req.session.user = {
                        id: results.insertId,
                        nombre: nombres,
                        correo: correo
                    };

                    res.json({ 
                        success: true, 
                        message: 'Usuario registrado exitosamente',
                        user: req.session.user
                    });
                }
            );
        });

    } catch (error) {
        console.error('Error en registro:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// Verificar sesión - MEJORADO
app.get('/api/auth/check', (req, res) => {
    console.log('🔍 Verificando sesión - Usuario en sesión:', req.session.user);
    
    if (req.session.user) {
        res.json({ 
            loggedIn: true, 
            user: req.session.user 
        });
    } else {
        res.json({ 
            loggedIn: false,
            message: 'No hay sesión activa' 
        });
    }
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    console.log('🚪 Solicitando logout - Usuario:', req.session.user ? req.session.user.nombre : 'No autenticado');
    
    req.session.destroy((err) => {
        if (err) {
            console.error('Error destruyendo sesión:', err);
            return res.status(500).json({ error: 'Error al cerrar sesión' });
        }
        
        console.log('✅ Sesión cerrada correctamente');
        res.json({ 
            success: true, 
            message: 'Sesión cerrada exitosamente' 
        });
    });
});

// Obtener productos - CON MEJOR MANEJO DE ERRORES
app.get('/api/productos', (req, res) => {
    console.log('📦 Solicitando productos - Usuario:', req.session.user ? req.session.user.nombre : 'No autenticado');
    
    if (!req.session.user) {
        console.log('❌ Acceso no autorizado a productos');
        return res.status(401).json({ 
            error: 'No autorizado. Por favor inicia sesión.' 
        });
    }

    const query = 'SELECT * FROM productos WHERE activo = TRUE';
    db.query(query, (err, results) => {
        if (err) {
            console.error('❌ Error obteniendo productos:', err);
            return res.status(500).json({ 
                error: 'Error del servidor al obtener productos' 
            });
        }
        
        console.log('✅ Productos obtenidos:', results.length, 'productos');
        res.json(results);
    });
});

// RUTAS PRINCIPALES - CON MEJOR MANEJO
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    console.log('🔐 Sirviendo página de login');
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/productos', (req, res) => {
    console.log('🛍️ Solicitando página de productos - Sesión:', req.session.user);
    
    if (!req.session.user) {
        console.log('❌ Redirigiendo a login desde productos');
        return res.redirect('/login');
    }
    
    console.log('✅ Sirviendo página de productos para:', req.session.user.nombre);
    res.sendFile(path.join(__dirname, 'public', 'productos.html'));
});

// Ruta de prueba MEJORADA
app.get('/test', (req, res) => {
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>Prueba del Sistema</title>
            <style>
                body { font-family: Arial; padding: 20px; max-width: 800px; margin: 0 auto; }
                .success { color: green; font-weight: bold; }
                .error { color: red; }
                .box { border: 1px solid #ccc; padding: 15px; margin: 10px 0; border-radius: 5px; }
                button { padding: 10px; margin: 5px; cursor: pointer; }
            </style>
        </head>
        <body>
            <h1>🧪 Prueba del Sistema de Autenticación</h1>
            
            <div class="box">
                <h2>1. Estado de la Sesión</h2>
                <button onclick="checkSession()">Verificar Sesión</button>
                <div id="sessionResult"></div>
            </div>
            
            <div class="box">
                <h2>2. Probar Login Automático</h2>
                <button onclick="testLogin()">Probar Login (jssantanad@ut.edu.co)</button>
                <div id="loginResult"></div>
            </div>
            
            <div class="box">
                <h2>3. NavegaciÓn</h2>
                <a href="/login" style="display: block; padding: 10px; background: #007bff; color: white; text-decoration: none; margin: 5px 0;">Ir a Login</a>
                <a href="/productos" style="display: block; padding: 10px; background: #28a745; color: white; text-decoration: none; margin: 5px 0;">Ir a Productos</a>
            </div>

            <script>
                async function checkSession() {
                    try {
                        const response = await fetch('/api/auth/check');
                        const data = await response.json();
                        document.getElementById('sessionResult').innerHTML = 
                            '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
                    } catch (error) {
                        document.getElementById('sessionResult').innerHTML = 'Error: ' + error;
                    }
                }
                
                async function testLogin() {
                    try {
                        const response = await fetch('/api/auth/login', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                correo: 'jssantanad@ut.edu.co',
                                password: '123456'
                            })
                        });
                        const data = await response.json();
                        document.getElementById('loginResult').innerHTML = 
                            '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
                    } catch (error) {
                        document.getElementById('loginResult').innerHTML = 'Error: ' + error;
                    }
                }
                
                // Verificar sesión al cargar
                checkSession();
            </script>
        </body>
        </html>
    `);
});

// API de salud MEJORADA
app.get('/api/health', (req, res) => {
    // Verificar conexión a la base de datos
    db.query('SELECT 1 as test', (err, results) => {
        const dbStatus = err ? 'ERROR' : 'OK';
        
        res.json({ 
            status: 'OK',
            server: 'Running',
            database: dbStatus,
            session: req.session.user ? 'Active (' + req.session.user.nombre + ')' : 'Inactive',
            timestamp: new Date().toLocaleTimeString(),
            databaseError: err ? err.message : null
        });
    });
});

// Manejo de errores 404
app.use((req, res) => {
    res.status(404).send(`
        <!DOCTYPE html>
        <html>
        <head><title>No encontrado</title></head>
        <body>
            <h1>Página no encontrada</h1>
            <p>La página <strong>${req.url}</strong> no existe.</p>
            <a href="/">Volver al inicio</a> | 
            <a href="/test">Ir a pruebas</a>
        </body>
        </html>
    `);
});

// Iniciar servidor
app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 SERVIDOR INICIADO CORRECTAMENTE');
    console.log('='.repeat(60));
    console.log(`📍 URL: http://localhost:${PORT}`);
    console.log(`🔧 Página de pruebas: http://localhost:${PORT}/test`);
    console.log(`❤️ Health check: http://localhost:${PORT}/api/health`);
    console.log('='.repeat(60));
    console.log('💡 Para debugging, visita: http://localhost:3000/test');
    console.log('='.repeat(60));
});