// js/upload.js

import shp from 'shpjs';                          // para .zip de shapefiles
import GeoJSON from 'ol/format/GeoJSON';          // para GeoJSON
import KML from 'ol/format/KML';                  // para KML/KMZ
import JSZip from 'jszip';                        // para desempaquetar KMZ
import { Vector as VectorLayer } from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import Style from 'ol/style/Style';
import Fill from 'ol/style/Fill';
import Stroke from 'ol/style/Stroke';
import CircleStyle from 'ol/style/Circle';
import { fromLonLat } from 'ol/proj';

/**
 * Inicializa el módulo de carga de archivos en el sidebar.
 * @param {ol.Map} map – tu instancia del mapa
 */
export function initUploadModule(map) {
  const typeSelect  = document.getElementById('uploadType');
  const fileInput   = document.getElementById('fileInput');
  const uploadBtn   = document.getElementById('uploadButton');
  const dropArea    = document.getElementById('dropArea');

  // Previene comportamiento por defecto y gestiona drag’n’drop
  ['dragenter','dragover','dragleave','drop'].forEach(evt =>
    dropArea.addEventListener(evt, e => e.preventDefault())
  );
  dropArea.addEventListener('drop', e => {
    fileInput.files = e.dataTransfer.files;
    uploadBtn.disabled = fileInput.files.length === 0;
  });

  uploadBtn.addEventListener('click', async () => {
    if (!fileInput.files.length) return;

    // Deshabilita el botón y muestra estado
    uploadBtn.disabled    = true;
    uploadBtn.textContent = 'Cargando…';

    try {
      const file = fileInput.files[0];
      const ext  = file.name.split('.').pop().toLowerCase();
      let features = [];

      // GeoJSON
      if (typeSelect.value === 'geojson' && (ext === 'geojson' || ext === 'json')) {
        const text = await file.text();
        features = new GeoJSON().readFeatures(text, {
          featureProjection: map.getView().getProjection()
        });

      // KML o KMZ
      } else if (typeSelect.value === 'kml' && (ext === 'kml' || ext === 'kmz')) {
        let kmlText;
        if (ext === 'kmz') {
          // desempaquetar el .kmz y buscar el .kml dentro
          const arrayBuffer = await file.arrayBuffer();
          const zip = await JSZip.loadAsync(arrayBuffer);
          const kmlName = Object.keys(zip.files)
            .find(name => name.toLowerCase().endsWith('.kml'));
          if (!kmlName) throw new Error('El KMZ no contiene ningún KML');
          kmlText = await zip.files[kmlName].async('text');
        } else {
          kmlText = await file.text();
        }
        features = new KML().readFeatures(kmlText, {
          featureProjection: map.getView().getProjection()
        });

      // Shapefile .zip
      } else if (typeSelect.value === 'shapefile' && ext === 'zip') {
        const arrayBuffer = await file.arrayBuffer();
        const geojson     = await shp(arrayBuffer);
        features = new GeoJSON().readFeatures(geojson, {
          featureProjection: map.getView().getProjection()
        });

      } else {
        throw new Error('Formato o tipo de carga no soportado.');
      }

      // Crear capa vectorial y añadirla al mapa
      const vectorSource = new VectorSource({ features });
      const vectorLayer  = new VectorLayer({
        source: vectorSource,
        style: feature => new Style({
          image: new CircleStyle({
            radius: 6,
            fill:   new Fill({ color: 'rgba(255,0,0,0.6)' }),
            stroke: new Stroke({ color: '#ff0000', width: 1 })
          }),
          stroke: new Stroke({ color: 'rgba(255,0,0,0.8)', width: 2 }),
          fill:   new Fill({ color: 'rgba(255,0,0,0.2)' })
        }),
        zIndex: 100  // asegúrate que quede encima
      });
      map.addLayer(vectorLayer);

    // 1) Ponemos un título (el nombre del archivo)
    vectorLayer.set('title', file.name);

    // 2) Informamos al sistema de que hay una nueva capa
    document.dispatchEvent(
    new CustomEvent('layer-added', { detail: vectorLayer })
    );

    // Centrar en la extensión de la nueva capa
    const extent = vectorSource.getExtent();
    if (extent) {
    map.getView().fit(extent, {
        duration: 600,
        padding:  [20,20,20,20]
    });
    }

    } catch (err) {
      console.error('Error cargando archivo:', err);
      alert('No se pudo cargar el archivo: ' + err.message);

    } finally {
      // Re-habilita el botón y restaura el texto
      uploadBtn.disabled    = false;
      uploadBtn.textContent = 'Subir Archivos';
    }
  });
}
