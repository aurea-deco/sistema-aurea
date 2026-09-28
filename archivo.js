const urlAppsScript = "https://script.google.com/macros/s/AKfycbxC4Q2rPVwBMbdBdEhQVCIjPm_YxPucKJ6eS0fcKL1we734KNuCusPWzWnydWcyyP4Nyw/exec"; 

function cargarArchivo() {
    fetch(`${urlAppsScript}?hoja=Historico`)
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById("cuerpo-archivo");
            tbody.innerHTML = "";
            data.reverse().forEach(p => { 
                tbody.innerHTML += `
                    <tr>
                        <td><b>${p.id}</b></td>
                        <td>${new Date(p.fecha).toLocaleDateString()}</td>
                        <td>${p.nombre}<br><small>${p.celular}</small></td>
                        <td>
                            ${p.medida} - ${p.textos} <br><br>
                            <button onclick="imprimirFicha('${p.id}', '${new Date(p.fecha).toLocaleDateString()}', '${p.nombre}', '${p.celular}', '${p.medida}', '${p.textos}')" class="btn-ficha">🖨️ Imprimir Ficha</button>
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

// NUEVA FUNCIÓN: Arma una ficha limpia y la imprime
function imprimirFicha(id, fecha, nombre, celular, medida, textos) {
    // Creamos una ventana nueva temporal para la impresión
    let ventana = window.open('', '_blank', 'width=600,height=400');
    
    // Le inyectamos el HTML de la ficha
    ventana.document.write(`
        <html>
        <head>
            <title>Ficha de Pedido ${id}</title>
            <style>
                body { font-family: 'Arial', sans-serif; padding: 20px; color: #000; }
                .ficha { border: 2px solid #000; padding: 20px; max-width: 400px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 10px; margin-bottom: 20px; }
                .header h2 { margin: 0; }
                .dato { margin-bottom: 10px; font-size: 14px; }
                .label { font-weight: bold; }
            </style>
        </head>
        <body>
            <div class="ficha">
                <div class="header">
                    <h2>ÁUREA DECO</h2>
                    <p>Ficha de Pedido</p>
                </div>
                <div class="dato"><span class="label">ID de Pedido:</span> ${id}</div>
                <div class="dato"><span class="label">Fecha de Archivo:</span> ${fecha}</div>
                <div class="dato"><span class="label">Cliente:</span> ${nombre}</div>
                <div class="dato"><span class="label">Celular:</span> ${celular}</div>
                <hr>
                <div class="dato"><span class="label">Medidas:</span> ${medida}</div>
                <div class="dato"><span class="label">Textos/Detalle:</span> ${textos}</div>
            </div>
            <script>
                // Dispara la impresión automáticamente
                window.onload = function() { window.print(); window.close(); }
            </script>
        </body>
        </html>
    `);
    ventana.document.close();
}

cargarArchivo();