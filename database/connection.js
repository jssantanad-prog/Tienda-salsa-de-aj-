const mysql = require('mysql2/promise');

const dbConfig = {
    host: 'localhost',
    port: 3306,
    user: 'tienda_user',
    password: 'admin12345',
    database: 'tienda_aji6',
    connectTimeout: 10000,
    acquireTimeout: 10000,
    timeout: 10000
};

async function getConnection() {
    try {
        console.log('🔌 Intentando conectar a la base de datos...');
        
        const connection = await mysql.createConnection(dbConfig);
        
        // Verificar conexión
        const [rows] = await connection.execute('SELECT NOW() as hora_servidor');
        console.log('✅ Conexión a MySQL establecida correctamente');
        console.log('   ⏰ Hora del servidor:', rows[0].hora_servidor);
        
        return connection;
    } catch (error) {
        console.error('❌ ERROR de conexión a MySQL:');
        console.error('   💥 Código:', error.code);
        console.error('   💬 Mensaje:', error.message);
        console.error('   📍 Host:', dbConfig.host);
        console.error('   🚪 Puerto:', dbConfig.port);
        console.error('   👤 Usuario:', dbConfig.user);
        console.error('   🗄️  Base de datos:', dbConfig.database);
        
        throw error;
    }
}

module.exports = { getConnection };