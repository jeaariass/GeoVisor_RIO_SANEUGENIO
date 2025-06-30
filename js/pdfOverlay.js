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

// 1) Dile a PDF.js dónde está el worker
const basePath = import.meta.env.BASE_URL || '/';

//const workerPath = basePath.endsWith('/') ? basePath + 'pdf.worker.min.mjs' : basePath + '/pdf.worker.min.mjs';
//const workerPath = basePath.endsWith('/') ? basePath + 'pdf.worker.min.js' : basePath + '/pdf.worker.min.js';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;
//pdfjsLib.GlobalWorkerOptions.workerSrc = 'public/pdf.worker.min.js';
//pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;


// 2) Extents georreferenciados de cada PDF
const pdfExtents = {
  "ALTURA DE LA LÁMINA DE AGUA.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ALTURA DE LA LÁMINA DE FLUJO.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "AMENAZA POR AVENIDAS TORRENCIALES.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "AMENAZA POR INUNDACIÓN.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "AMENAZA POR MOVIMIENTOS EN MASA.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "BARRIOS.pdf": [
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "BATIMETRÍA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "CARTOGRAFÍA BASE.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "COBERTURAS DE LA TIERRA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "COMPONENTES ANTRÓPICOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "COMPONENTES NATURALES.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "CONECTIVIDAD ECOLÓGICA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "DETONANTE SISMO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "DIRECCIÓN DE FLUJO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "DISEÑO PRELIMINAR DE OBRAS.pdf":[
  
],
  "DISTANCIA A VÍAS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "DISTANCIA DE VIVIENDAS A BOSQUES.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "DIVISIÓN PREDIAL.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ELEMENTOS EXPUESTOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ELEMENTOS GEOMORFOLÓGICOS.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ELEMENTOS Y RASGOS GEOMORFOLÓGICOS.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "EXPOSICIÓN DE ALUMBRADO PÚBLICO A AVENIDAS TORRENCIALES.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "EXPOSICIÓN DE ALUMBRADO PÚBLICO ANTE MOVIMIENTOS EN MASA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "EXPOSICIÓN DE RED ELÉCTRICA A AVENIDAS TORRENCIALES.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "EXPOSICIÓN DE RED ELÉCTRICA A MOVIMIENTOS EN MASA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "GEOLOGÍA LOCAL.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "INFRAESTRUCTURA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
"INUNDACIÓN ESCENARIO 100 AÑOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
"INUNDACIÓN ESCENARIO 2 AÑOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
"INVENTARIO URBANO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "LOCALIZACIÓN DE RED ELÉCTRICA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "LOCALIZACIÓN POSTES DE ALUMBRADO PÚBLICO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "LOCALIZACIÓN PUNTOS DE MUESTREO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "LOCALIZACIÓN SEVS.pdf":[
   
],
  "MODELO DE ELEVACIÓN DIGITAL DEL TERRENO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "NÚMERO DE FROUDE - AVT.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "NÚMERO DE FROUDE.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "OBRAS HIDRÁULICAS.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ORDENAMIENTO PAISAJÍSTICO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PAISAJE.pdf":[
  
],
  "PENDIENTES DEL TERRENO - GRADOS.pdf":[
    -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PENDIENTES DEL TERRENO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PRESIÓN ANTRÓPICA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PROCESOS MORFODINÁMICOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PROXIMIDAD AL RÍO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PUNTOS DE CONTROL.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "PUNTOS PANORÁMICOS ÁREA DE BOSQUE.pdf":[
 
],
  "PUNTOS PANORÁMICOS ÁREA DE PROCESO MORFODINÁMICO.pdf":[
 
],
  "RASGOS MORFODINÁMICOS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "RELIEVE RELATIVO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "RETIRO AMBIENTAL.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "RIESGO POR AVENIDAS TORRENCIALES.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "RIESGO POR INUNDACIÓN.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "RIESGO POR MOVIMIENTOS EN MASA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "SECCIONES TRANSVERSALES DE ANÁLISIS DE ESTABILIDAD.pdf":[
  
],
  "SECCIONES TRANSVERSALES DEL RÍO SAN EUGENIO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "SUSCEPTIBILIDAD POR MOVIMIENTOS EN MASA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "TIPOS DE CONSTRUCCIONES.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "TIPOS DE ESPACIO PÚBLICO.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "TIPOS DE PAISAJE.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "TOPOGRAFÍA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "UNIDAD DE CONSTRUCCIÓN.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "UNIDAD HIDROGEOLÓGICA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "UNIDADES GEOLÓGICAS INGENIERÍA.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "UNIDADES GEOLÓGICAS SUPERFICIALES.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "USO ACTUAL DEL SUELO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VALOR VISUAL.pdf":[
   -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VELOCIDAD DE AGUA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VELOCIDAD DE FLUJO.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VULNERABILIDAD POR AVENIDAS TORRENCIALES.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VULNERABILIDAD POR INUNDACIÓN.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VULNERABILIDAD POR MOVIMIENTOS EN MASA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "VULNERABILIDAD.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ZONAS DE RECARGA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ZONIFICACIÓN DE OPORTUNIDADES DE INTERVENCIÓN.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
  "ÁREA DE AFECTACIÓN.pdf":[
  
],
  "ÁREA DE CONFLICTO.pdf":[

],
 "ÁREA DE OBRAS PROYECTADAS.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "ÁREAS CON CONDICION DE RIESGO POR AVENIDAS TORRENCIALES.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "ÁREAS CON CONDICION DE RIESGO POR INUNDACIÓN.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "ÁREAS CON CONDICIÓN DE RIESGO POR MOVIMIENTOS EN MASA.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "ÁREAS DE RECUPERACIÓN Y RESTAURACIÓN.pdf":[
  -8419246,  //X arriba izquierda
  543090, // Y abajo derecha
  -8418130, //X abajo derecha
  543930  // Y arriba izquierda
],
 "ÁREAS VERDES.pdf":[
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
/*
export async function addPdfOverlay(map, pdfName) {
  const extent = pdfExtents[pdfName];
  if (!extent) {
    return alert(`No hay extent definido para: ${pdfName}`);
  }
  const basePath = import.meta.env.BASE_URL || '/';
  const pdfBaseUrl = basePath.endsWith('/') ? basePath + 'pdf/' : basePath + '/pdf/';
  const url = pdfBaseUrl + encodeURIComponent(pdfName);

  // Cargar documento y página 1
  const loadingTask = pdfjsLib.getDocument(url);
  const pdfDoc      = await loadingTask.promise;
  const page        = await pdfDoc.getPage(1);
  const viewport    = page.getViewport({ scale: 1 });
  const canvas      = document.createElement('canvas');
  canvas.width      = viewport.width;
  canvas.height     = viewport.height;
  const ctx         = canvas.getContext('2d');
  await page.render({ canvasContext: ctx, viewport }).promise;

  // Crear capa y añadirla
  const layer = new ImageLayer({
    source: new ImageStatic({
      url:          canvas.toDataURL('image/png'),
      imageExtent:  extent,
      projection:   map.getView().getProjection()
    }),
    opacity: 0.8,
    title:   pdfName,
    zIndex:  500
  });
  map.addLayer(layer);

  // Agrega esta línea para avisar al UI que se agregó una capa nueva
  document.dispatchEvent(new CustomEvent('layer-added', { detail: layer }));

  // Luego ajusta la vista
  map.getView().fit(extent, { duration: 600, padding: [20,20,20,20] });
  
}*/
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

  return layer;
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
      uploadedPdfLayers.push(layer);

      // Disparar evento para añadir a la UI de capas y refrescar controles
      document.dispatchEvent(new CustomEvent('layer-added', { detail: layer }));
    });

    container.appendChild(a);
  });
}
