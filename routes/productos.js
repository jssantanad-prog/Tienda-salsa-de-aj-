const express = require('express');
const { getConnection } = require('../database/connection');

const router = express.Router();

// Middleware para verificar autenticación
const requireAuth = (req, res, next) => {
    if (!req.session.user) {
        return res.status(401).json({ error: 'No autorizado' });
    }
    next();
};

// Obtener todos los productos
router.get('/', requireAuth, async (req, res) => {
    let connection;
    try {
        connection = await getConnection();
        const [productos] = await connection.execute(
            'SELECT * FROM productos WHERE activo = TRUE ORDER BY nombre'
        );
        
        res.json(productos);
    } catch (error) {
        console.error('Error obteniendo productos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    } finally {
        if (connection) await connection.release();
    }
});

// Crear un nuevo pedido
router.post('/pedido', requireAuth, async (req, res) => {
    let connection;
    try {
        const { productos } = req.body;
        const userId = req.session.user.id;
        
        if (!productos || !Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({ error: 'No hay productos en el pedido' });
        }

        connection = await getConnection();
        await connection.beginTransaction();

        try {
            // Calcular total
            let total = 0;
            for (const item of productos) {
                const [producto] = await connection.execute(
                    'SELECT precio, stock FROM productos WHERE id = ? AND activo = TRUE',
                    [item.productoId]
                );
                
                if (producto.length === 0) {
                    throw new Error(`Producto no encontrado: ${item.productoId}`);
                }
                
                if (item.cantidad > producto[0].stock) {
                    throw new Error(`Stock insuficiente para el producto: ${item.productoId}`);
                }
                
                total += producto[0].precio * item.cantidad;
            }

            // Crear pedido
            const [pedidoResult] = await connection.execute(
                'INSERT INTO pedidos (idcliente, total) VALUES (?, ?)',
                [userId, total]
            );

            const pedidoId = pedidoResult.insertId;

            // Insertar detalles del pedido y actualizar stock
            for (const item of productos) {
                const [producto] = await connection.execute(
                    'SELECT precio FROM productos WHERE id = ?',
                    [item.productoId]
                );

                await connection.execute(
                    'INSERT INTO detalles_pedido (pedido_id, producto_id, cantidad, precio_unitario) VALUES (?, ?, ?, ?)',
                    [pedidoId, item.productoId, item.cantidad, producto[0].precio]
                );

                // Actualizar stock
                await connection.execute(
                    'UPDATE productos SET stock = stock - ? WHERE id = ?',
                    [item.cantidad, item.productoId]
                );
            }

            await connection.commit();
            
            res.json({ 
                success: true, 
                pedidoId, 
                total,
                message: 'Pedido realizado exitosamente'
            });

        } catch (error) {
            await connection.rollback();
            throw error;
        }

    } catch (error) {
        console.error('Error creando pedido:', error);
        res.status(500).json({ error: error.message });
    } finally {
        if (connection) await connection.release();
    }
});

module.exports = router;