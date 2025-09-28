// En la función actualizarCarrito(), agrega esto al final:
actualizarCarrito() 
    // ... código existente ...
    
    // Actualizar variables globales para la calculadora
    subtotalGlobal = total;
    calcularTotal();
    
    // Actualizar header del carrito
    document.getElementById('carritoContador').textContent = 
        `${totalItems} producto${totalItems !== 1 ? 's' : ''}`;
    document.getElementById('carritoTotal').textContent = 
        `Total: $${total.toLocaleString()}`;
