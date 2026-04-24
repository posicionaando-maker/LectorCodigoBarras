// ========== GESTIÓN DEL ARCHIVO JSON SIMULADO ==========
// En una PWA real, usarías IndexedDB, pero simulamos con localStorage

let productos = [];

// Cargar productos guardados al iniciar
function cargarProductos() {
    const guardados = localStorage.getItem('productos_escaneados');
    if (guardados) {
        productos = JSON.parse(guardados);
        actualizarLista();
    }
}

// Guardar productos en localStorage (simula archivo json)
function guardarProductos() {
    localStorage.setItem('productos_escaneados', JSON.stringify(productos));
    
    // Simular "exportar a archivo JSON" real
    const dataStr = JSON.stringify(productos, null, 2);
    console.log("💾 Datos guardados en localStorage:", dataStr);
}

// Añadir nuevo producto escaneado
function añadirProducto(codigo) {
    const nuevoProducto = {
        id: Date.now(),
        codigo: codigo,
        fecha: new Date().toLocaleString(),
        timestamp: Date.now()
    };
    
    productos.unshift(nuevoProducto); // Añadir al principio
    guardarProductos();
    actualizarLista();
    
    // Mostrar el último escaneo
    document.getElementById('lastScan').innerHTML = `
        <strong>${codigo}</strong><br>
        <small>${new Date().toLocaleTimeString()}</small>
    `;
}

// Actualizar la lista en el HTML
function actualizarLista() {
    const lista = document.getElementById('productList');
    if (productos.length === 0) {
        lista.innerHTML = '<li style="color:#999;">No hay productos escaneados aún</li>';
        return;
    }
    
    lista.innerHTML = productos.map(p => `
        <li>
            📦 <strong>Código:</strong> ${p.codigo}<br>
            🕒 <strong>Fecha:</strong> ${p.fecha}
        </li>
    `).join('');
}

// Exportar JSON como archivo descargable
function exportarJSON() {
    const dataStr = JSON.stringify(productos, null, 2);
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productos_${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    alert(`✅ Exportados ${productos.length} productos a JSON`);
}

// Limpiar todos los productos
function limpiarTodo() {
    if (confirm('¿Eliminar todos los productos escaneados?')) {
        productos = [];
        guardarProductos();
        actualizarLista();
        document.getElementById('lastScan').innerHTML = '-';
    }
}

// ========== LECTOR DE CÓDIGOS DE BARRAS ==========
let scannerActive = false;
let stream = null;
const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');

// Detectar si el navegador soporta BarcodeDetector
const soportaBarcode = 'BarcodeDetector' in window;

async function iniciarEscaneo() {
    if (scannerActive) {
        detenerEscaneo();
        return;
    }
    
    try {
        // Solicitar acceso a la cámara trasera
        stream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { exact: "environment" } }
        });
        
        video.srcObject = stream;
        await video.play();
        
        scannerActive = true;
        document.getElementById('btnScan').textContent = '⏹️ Detener Escaneo';
        
        if (soportaBarcode) {
            escanearConAPI();
        } else {
            alert("⚠️ Tu navegador no soporta escaneo nativo. Usando método alternativo...");
            escanearAlternativo();
        }
        
    } catch (error) {
        console.error("Error al acceder a la cámara:", error);
        alert("No se pudo acceder a la cámara. Verifica los permisos.");
        detenerEscaneo();
    }
}

// Método 1: Usar API nativa BarcodeDetector (Chrome Android)
async function escanearConAPI() {
    const detector = new BarcodeDetector({ 
        formats: ["ean_13", "ean_8", "upc_a", "upc_e", "qr_code", "code_39", "code_128"] 
    });
    
    const scanInterval = setInterval(async () => {
        if (!scannerActive) {
            clearInterval(scanInterval);
            return;
        }
        
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
            // Configurar canvas con el tamaño del video
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            
            try {
                const barcodes = await detector.detect(canvas);
                if (barcodes.length > 0) {
                    const codigo = barcodes[0].rawValue;
                    console.log("✅ Código detectado:", codigo);
                    añadirProducto(codigo);
                    detenerEscaneo();
                    clearInterval(scanInterval);
                }
            } catch (err) {
                // Error silencioso, continúa escaneando
            }
        }
    }, 300);
}

// Método 2: Método alternativo (simula escaneo manual)
function escanearAlternativo() {
    // Simula escaneo pidiendo entrada manual
    const codigo = prompt("Escanea manualmente o escribe el código de barras:");
    if (codigo && codigo.trim()) {
        añadirProducto(codigo.trim());
        detenerEscaneo();
    } else {
        detenerEscaneo();
    }
}

function detenerEscaneo() {
    scannerActive = false;
    if (stream) {
        stream.getTracks().forEach(track => track.stop());
        stream = null;
    }
    video.srcObject = null;
    document.getElementById('btnScan').textContent = '🔍 Escanear Producto';
}

// ========== MANIFEST y SERVICE WORKER (PWA) ==========
function registrarServiceWorker() {
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('/sw.js')
            .then(reg => console.log('✅ Service Worker registrado:', reg))
            .catch(err => console.log('❌ Error SW:', err));
    }
}

// ========== INICIALIZAR APP ==========
document.getElementById('btnScan').addEventListener('click', iniciarEscaneo);
document.getElementById('btnExport').addEventListener('click', exportarJSON);
document.getElementById('btnClear').addEventListener('click', limpiarTodo);

// Cargar datos guardados
cargarProductos();

// Registrar Service Worker para funcionalidad PWA
registrarServiceWorker();

// Mensaje de bienvenida
console.log("🚀 PWA Lector de Códigos iniciada");
if (!soportaBarcode) {
    console.warn("Usando método alternativo de escaneo");
}