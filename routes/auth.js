const express = require('express');
const bcrypt = require('bcryptjs');
const { getConnection } = require('../database/connection');

const router = express.Router();

// Registro de usuario - VERSIÓN SIMPLIFICADA Y ROBUSTA
router.post('/register', async (req, res) => {
    let connection;
    try {
        console.log('\n📝 SOLICITUD DE REGISTRO RECIBIDA');
        console.log('   Datos:', JSON.stringify(req.body, null, 2));

        const { nombres, correo, password } = req.body;

        // Validaciones básicas
        if (!nombres || !correo || !password) {
            return res.status(400).json({ 
                success: false, 
                error: 'Todos los campos son obligatorios' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                success: false, 
                error: 'La contraseña debe tener al menos 6 caracteres' 
            });
        }

        connection = await getConnection();

        // Verificar si el usuario ya existe
        const [existingUsers] = await connection.execute(
            'SELECT id FROM clientes WHERE correo = ?',
            [correo.trim().toLowerCase()]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'El correo electrónico ya está registrado' 
            });
        }

        // Hash de la contraseña
        const saltRounds = 10;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // Insertar nuevo usuario
        const [result] = await connection.execute(
            `INSERT INTO clientes (nombre, correo, password, direccion, telefono) 
             VALUES (?, ?, ?, 'Dirección por definir', '000-0000')`,
            [nombres.trim(), correo.trim().toLowerCase(), hashedPassword]
        );

        // Crear sesión
        req.session.user = {
            id: result.insertId,
            nombre: nombres.trim(),
            correo: correo.trim().toLowerCase()
        };

        console.log('✅ USUARIO REGISTRADO EXITOSAMENTE');
        console.log('   ID:', result.insertId);
        console.log('   Nombre:', nombres);
        console.log('   Correo:', correo);

        res.json({ 
            success: true, 
            message: 'Usuario registrado exitosamente',
            user: {
                id: result.insertId,
                nombre: nombres.trim(),
                correo: correo.trim().toLowerCase()
            }
        });

    } catch (error) {
        console.error('❌ ERROR EN REGISTRO:', error);
        
        let errorMessage = 'Error interno del servidor';
        
        if (error.code === 'ER_DUP_ENTRY') {
            errorMessage = 'El correo electrónico ya está registrado';
        } else if (error.code === 'ER_NO_SUCH_TABLE') {
            errorMessage = 'Error de configuración de la base de datos';
        } else if (error.code === 'ECONNREFUSED') {
            errorMessage = 'No se puede conectar a la base de datos';
        }
        
        res.status(500).json({ 
            success: false,
            error: errorMessage 
        });
    } finally {
        if (connection) {
            await connection.release();
        }
    }
});

// Login de usuario
router.post('/login', async (req, res) => {
    let connection;
    try {
        console.log('\n🔐 SOLICITUD DE LOGIN RECIBIDA');
        console.log('   Datos:', { correo: req.body.correo });

        const { correo, password } = req.body;

        if (!correo || !password) {
            return res.status(400).json({ 
                success: false, 
                error: 'Correo y contraseña son obligatorios' 
            });
        }

        connection = await getConnection();

        const [users] = await connection.execute(
            'SELECT id, nombre, correo, password FROM clientes WHERE correo = ?',
            [correo.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(400).json({ 
                success: false, 
                error: 'Usuario no encontrado' 
            });
        }

        const user = users[0];

        // Verificar contraseña
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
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

        console.log('✅ LOGIN EXITOSO');
        console.log('   Usuario:', user.nombre);

        res.json({ 
            success: true, 
            message: 'Inicio de sesión exitoso',
            user: req.session.user
        });

    } catch (error) {
        console.error('❌ ERROR EN LOGIN:', error);
        res.status(500).json({ 
            success: false,
            error: 'Error interno del servidor' 
        });
    } finally {
        if (connection) {
            await connection.release();
        }
    }
});

// Logout
router.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ 
                success: false,
                error: 'Error al cerrar sesión' 
            });
        }
        res.json({ 
            success: true, 
            message: 'Sesión cerrada exitosamente' 
        });
    });
});

// Verificar sesión
router.get('/check', (req, res) => {
    if (req.session.user) {
        res.json({ 
            loggedIn: true, 
            user: req.session.user 
        });
    } else {
        res.json({ 
            loggedIn: false 
        });
    }
});

module.exports = router;