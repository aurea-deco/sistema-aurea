const urlAppsScript = "https://script.google.com/macros/s/AKfycbxC4Q2rPVwBMbdBdEhQVCIjPm_YxPucKJ6eS0fcKL1we734KNuCusPWzWnydWcyyP4Nyw/exec"; 
let pedidosHistorial = []; // Memoria global para que no se rompan los textos

function cargarArchivo() {
    fetch(`${urlAppsScript}?hoja=Historico`)
        .then(res => res.json())
        .then(data => {
            pedidosHistorial = data.reverse(); // Guardamos todo acá
            const tbody = document.getElementById("cuerpo-archivo");
            tbody.innerHTML = "";
            
            pedidosHistorial.forEach(p => { 
                tbody.innerHTML += `
                    <tr>
                        <td><b>${p.id}</b></td>
                        <td>${new Date(p.fecha).toLocaleDateString()}</td>
                        <td>${p.nombre}<br><small>${p.celular}</small></td>
                        <td>
                            ${p.medida} - ${p.textos} <br><br>
                            <button onclick="imprimirFicha('${p.id}')" class="btn-ficha">🖨️ Imprimir Ficha</button>
                        </td>
                        <td>
                            ${p.linkPdf ? `<a href="${p.linkPdf}" target="_blank">PDF</a>` : ''}
                            ${p.linkRotulo ? `<a href="${p.linkRotulo}" target="_blank">Rótulo</a>` : ''}
                        </td>
                    </tr>
                `;
            });
        });
}

function filtrarArchivo() {
    let input = document.getElementById("buscador").value.toLowerCase();
    let filas = document.getElementById("cuerpo-archivo").getElementsByTagName("tr");
    for (let fila of filas) {
        fila.style.display = fila.innerText.toLowerCase().includes(input) ? "" : "none";
    }
}

// NUEVA FUNCIÓN: Inyecta la ficha con diseño completo y llama a la impresora
function imprimirFicha(idPedido) {
    let p = pedidosHistorial.find(pedido => pedido.id === idPedido);
    
    if(p) {
        document.getElementById('zona-impresion').innerHTML = `
            <div class="ficha-papel">
                <div class="ficha-header">
                    <h2>ÁUREA DECO</h2>
                    <span>Ficha de Pedido Detallada</span>
                </div>
                <div class="ficha-body">
                    <p><strong>ID de Pedido:</strong> <b>${p.id}</b></p>
                    <p><strong>Fecha:</strong> ${new Date(p.fecha).toLocaleDateString()}</p>
                    <p><strong>Cliente:</strong> ${p.nombre}</p>
                    <p><strong>Celular:</strong> ${p.celular}</p>
                    
                    <div class="separador"></div>
                    
                    <p><strong>Medidas:</strong> ${p.medida}</p>
                    <p><strong>Textos/Detalle:</strong> ${p.textos}</p>
                </div>
            </div>
        `;
        window.print();
    }
}

cargarArchivo();