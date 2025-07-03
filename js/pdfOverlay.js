// js/pdfOverlay.js

import * as pdfjsLib from 'pdfjs-dist/build/pdf';
import ImageLayer    from 'ol/layer/Image';
import ImageWMS   from 'ol/source/ImageWMS';
import ImageStatic   from 'ol/source/ImageStatic';
import WMSCapabilities from 'ol/format/WMSCapabilities';
import { fromLonLat } from 'ol/proj';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { GEOSERVER_PATH } from './config.js';

export const uploadedPdfLayers = [];

const basePath = import.meta.env.BASE_URL || '/';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;



// 2) Extents georreferenciados de cada PDF
const pdfExtents = {
  "ALTURA DE LA LÁMINA DE AGUA.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
]
  // …añade aquí todos los que necesites…
};

/**
 * Superpone un PDF georreferenciado (primera página) en el mapa
 * @param {ol.Map} map
 * @param {string} pdfName – clave en pdfExtents
 */



/**
 * Inicializa el visor de presentación de imágenes/PDFs
 * @param {string} jsonUrl - Ruta al archivo JSON de carpetas
 * @param {string} containerId - id del div donde se debe mostrar la lista
 */

export async function initPresentacionImagenes() {
  const cont = document.getElementById('panel-carpetas');
  if (!cont) {
    console.error('No existe el contenedor #panel-carpetas');
    return;
  }
  cont.innerHTML = '';

  let carpetas;
  try {
    const resp = await fetch('./PresentacionImagenes.json');
    carpetas = await resp.json();
    if (!Array.isArray(carpetas)) throw new Error('JSON no es un array');
    // Solo para depuración
    console.log('Contenido JSON:', carpetas);
  } catch (e) {
    cont.innerHTML = '<span style="color:red">Error cargando carpetas</span>';
    console.error('Error cargando carpetas:', e);
    return;
  }

  carpetas.forEach(carpeta => {
    const carpetaDiv = document.createElement('div');
    carpetaDiv.textContent = carpeta.name;
    carpetaDiv.style.cursor = 'pointer';
    carpetaDiv.style.fontWeight = 'bold';
    carpetaDiv.onclick = () => mostrarArchivosCarpeta(carpeta.name, carpeta.files);
    cont.appendChild(carpetaDiv);
  });
}

function mostrarArchivoComo(archivo, nombreCarpeta) {
  const rutaBase = './PresentacionImagenes/' + encodeURIComponent(nombreCarpeta) + '/';
  const url = rutaBase + encodeURIComponent(archivo);

  if (archivo.toLowerCase().endsWith('.pdf')) {
    // PDF centrado
    return `
      <div style="margin-bottom: 1em; text-align: center;">
        <span style="color:#1976d2; font-weight:bold;">📄 ${archivo}</span><br>
        <iframe src="${url}" style="width:90%;height:500px;border:1px solid #ccc;margin:0 auto;display:block;"></iframe>
      </div>
    `;
  } else if (archivo.toLowerCase().match(/\.(jpg|jpeg|png|gif)$/i)) {
    // Imagen centrada
    return `
      <div style="margin-bottom: 1em; text-align: center;">
        <img src="${url}" alt="${archivo}" style="max-width:90%;max-height:400px;display:block;margin:0 auto 8px auto;border:1px solid #ccc;box-shadow:0 2px 10px #0002;"/>
        <br><span style="font-size:14px;color:#333;">${archivo}</span>
      </div>
    `;
  } else {
    return `<a href="${url}" target="_blank">${archivo}</a>`;
  }
}

function mostrarArchivosCarpeta(nombreCarpeta, archivos) {
  const modal = document.getElementById('modal-archivos');
  if (!modal) {
    alert('No existe el div modal-archivos');
    return;
  }
  modal.innerHTML = `
    <div style="margin: 80px auto 0 auto; max-width: 900px; background: #fff; border-radius: 10px; box-shadow:0 8px 24px #0003;">
      <div style="padding:1.2em 2em 1em 2em; display:flex;justify-content:space-between;align-items:center;background:#2d3a4c;color:#fff;border-top-left-radius: 10px;border-top-right-radius: 10px;">
        <h2 style="margin:0;">${nombreCarpeta}</h2>
        <button id="cerrar-modal" style="font-size:2em;padding:0.2em 0.8em;background:none;border:none;color:#fff;cursor:pointer;">✖</button>
      </div>
      <ul style="list-style:none;padding:2em;">
        ${archivos.map(archivo => 
          `<li style="margin-bottom:1em;">
            ${mostrarArchivoComo(archivo, nombreCarpeta)}
          </li>`
        ).join('')}
      </ul>
    </div>
  `;
  modal.style.display = 'block';

  // Botón cerrar
  document.getElementById('cerrar-modal').onclick = () => {
    modal.style.display = 'none';
    modal.innerHTML = '';
  };
}



function cerrarModal() {
  document.getElementById('modal-archivos').style.display = 'none';
}







export async function createPdfOverlay(pdfName, map) {
  const extent = pdfExtents[pdfName];
  if (!extent) {
    alert(`No hay extent definido para: ${pdfName}`);
    return null;
  }
  const basePath = import.meta.env.BASE_URL || '/';
  const pdfBaseUrl = basePath.endsWith('/') ? basePath + 'pdf/' : basePath + '/pdf/';
  const url = pdfBaseUrl + encodeURIComponent(pdfName);
  //const url = `/pdf/${encodeURIComponent(pdfName)}`;

  const loadingTask = pdfjsLib.getDocument(url);
  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(1);
  const viewport = page.getViewport({ scale: 1 });
  const canvas = document.createElement('canvas');
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext('2d');
  await page.render({ canvasContext: ctx, viewport }).promise;

  const layer = new ImageLayer({
    source: new ImageStatic({
      url: canvas.toDataURL('image/png'),
      imageExtent: extent,
      projection: map.getView().getProjection()
    }),
    opacity: 0.8,
    title: pdfName,
    zIndex: 500
  });

  //return layer;
}
/**
 * Inicializa el sidebar de PDFs y engancha los clicks
 * @param {ol.Map} map
 * @param {string[]} pdfList – lista de nombres de archivo
 */
export function initPdfModule(map, pdfList) {
  const container = document.getElementById('view-pdf-geo');
  container.innerHTML = ''; // limpia contenido previo

  pdfList.forEach(name => {
    const a = document.createElement('a');
    a.href = '#';
    a.textContent = name;
    a.className = 'pdf-item';
    a.style.display = 'block';
    a.style.padding = '0.3em 0';
    a.addEventListener('click', async e => {
      e.preventDefault();

      // Evitar cargar varias veces la misma capa
      if (uploadedPdfLayers.some(layer => layer.get('title') === name)) {
        alert('El PDF ya está cargado en el mapa.');
        return;
      }

      // Crear capa pdfOverlay y agregarla al mapa y UI
      const layer = await createPdfOverlay(name, map);
      if (!layer) return;
      map.addLayer(layer);
      //uploadedPdfLayers.push(layer);

      // Disparar evento para añadir a la UI de capas y refrescar controles
      //document.dispatchEvent(new CustomEvent('layer-added', { detail: layer }));
    });

    //container.appendChild(a);
  });
}
