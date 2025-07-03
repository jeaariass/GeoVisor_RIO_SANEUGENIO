// main.js

import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';

import Map from 'ol/Map';
import View from 'ol/View';

import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';

import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import TileWMS from 'ol/source/TileWMS';
import XYZ from 'ol/source/XYZ';

import Draw from 'ol/interaction/Draw';
import Modify from 'ol/interaction/Modify';
import Snap from 'ol/interaction/Snap';
import Select from 'ol/interaction/Select';

import {click} from 'ol/events/condition';
import { toLonLat, transform, fromLonLat } from 'ol/proj';
import { getLength, getArea } from 'ol/sphere';

import Overlay from 'ol/Overlay';
import { Style, Fill, Stroke, Circle as CircleStyle } from 'ol/style';
import GeoJSON from 'ol/format/GeoJSON';
import { initCoordinatePicker } from './js/coordinatePicker.js';
import { initUploadModule } from './js/upload.js';

import { uploadedPdfLayers , createPdfOverlay, initPdfModule } from './js/pdfOverlay.js';

import pdfList from './public/pdf-list.json'; // o define aquí el array

import { bbox3857, GEOSERVER_PATH , API_BASE } from './js/config.js';


// Importar módulos personalizados
import { createMousePositionControl } from './js/controls.js';
import { createPopup, queryVisibleLayers } from './js/wfsQuery.js';
import { initMeasureTools, measurementOverlays } from './js/interactions.js';
import { initLayerQueryUI } from './js/layerQuery.js';
import { createLayerSwitcher } from './js/controls.js';

// IMPORT CORRECTO de tus capas
import { baseLayer, additionalLayers, additionalLayersCB } from './js/layers.js';
import { ortoLayer, igacOrtoLayer, ortoMM } from './js/layers.js';
import { loadPDFTileLayers } from '/js/layers.js';

import { initPresentacionImagenes } from './js/pdfOverlay.js';


let pdfLayersGroup = []; // ← agrupará las capas PDF cargadas desde GeoServer

// --- SISTEMA DE COORDENADAS -------------------------------------
function setupAdditionalCoordinateSystems() {
  if (!proj4.defs['EPSG:9377']) {
    proj4.defs(
      'EPSG:9377',
      '+proj=tmerc +lat_0=4 +lon_0=-73 +k=0.9992 +x_0=5000000 +y_0=2000000 +ellps=GRS80 +units=m +no_defs'
    );
  }
  register(proj4);
}

function setupCoordinateSystem(map) {
  const coordSelect = document.getElementById('coordSystem');
  const displayEl = document.getElementById('mouseCoordinates');
  let active = 'geographic';

  coordSelect.addEventListener('change', () => {
    active = coordSelect.value;
  });

  map.on('pointermove', evt => {
    if (evt.dragging) return;
    const c = evt.coordinate;
    let text = '';

    switch (active) {
      case 'geographic': {
        const ll = toLonLat(c);
        text = `Lon: ${ll[0].toFixed(5)}, Lat: ${ll[1].toFixed(5)}`;
        break;
      }
      case 'planar': {
        text = `X: ${Math.round(c[0])}, Y: ${Math.round(c[1])}`;
        break;
      }
      case 'geodesic': {
        try {
          const g = transform(c, 'EPSG:3857', 'EPSG:9377');
          text = `E: ${Math.round(g[0])}, N: ${Math.round(g[1])}`;
        } catch {
          text = 'Sistema no disponible';
        }
        break;
      }
    }

    displayEl.textContent = text;
  });

  map.on('click', evt => {
    const c = evt.coordinate;
    const ll = toLonLat(c);
    console.log('Geográficas (EPSG:4326):', `Lon: ${ll[0].toFixed(5)}, Lat: ${ll[1].toFixed(5)}`);
    console.log('Planas (EPSG:3857):', `X: ${Math.round(c[0])}, Y: ${Math.round(c[1])}`);
    try {
      const g = transform(c, 'EPSG:3857', 'EPSG:9377');
      console.log('Geodésicas (EPSG:9377):', `E: ${Math.round(g[0])}, N: ${Math.round(g[1])}`);
    } catch {
      console.warn('Geodésico no disponible');
    }
  });
}
// ---------------------------------------------------------------

document.addEventListener('DOMContentLoaded', () => {
  // —————— Indicador de carga ——————
  const loading = document.getElementById('loadingIndicator');
  loading.classList.add('active');

  try {
    // —————— Inicialización del mapa y controles ——————
    setupAdditionalCoordinateSystems();
    const map = initMap();
    initPdfModule(map, pdfList.pdfs);
    // función que devuelve los grupos de capas incluyendo las cargadas

    

  loadPDFTileLayers().then(layers => {
  pdfLayersGroup = layers;
  layers.forEach(layer => {
    map.addLayer(layer);
    document.dispatchEvent(new CustomEvent('layer-added', { detail: layer }));
  });
  refreshUI();

  // Centra la vista al primer PDF si existe
  /*
  if (pdfLayersGroup.length) {
    const firstLayer = pdfLayersGroup[0];
    const extent = firstLayer.getExtent?.();
    if (extent) {
      map.getView().fit(extent, { duration: 600, padding: [40, 40, 40, 40] });
    }
  }*/
});

  function getLayerGroups() {
    const grupos = [
      { title: 'OrtoFotos',        layers: [ ortoLayer, igacOrtoLayer, ...ortoMM ] },
      { title: 'Tematico',         layers: additionalLayers },
      { title: 'Cartografía Base', layers: additionalLayersCB },
      { title: 'PDF',              layers: pdfLayersGroup },
      { title: 'Cargadas',         layers: uploadedLayers.filter(l => !(l.get && l.get('isPdf'))) }
    ];
    // DEBUG: Verifica los títulos en consola
    //console.log('Grupo PDF:', grupos[3].layers.map(l => l.get && l.get('title')));
    //console.log('Grupo Cargadas:', grupos[4].layers.map(l => l.get && l.get('title')));
    return grupos;
  }
  function initLayersUI(map) {
   // 1) obtenemos el contenedor real del DOM
  const layersContainer = document.getElementById('layersContainer');

  // 2) capturamos el estado previo (expandido/colapsado) de cada grupo
  const expandedState = {};
  layersContainer
    .querySelectorAll('.layer-group-header')
    .forEach(header => {
      const title = header.querySelector('span').textContent.trim();
      expandedState[title] = header
        .querySelector('i')
        .classList.contains('fa-chevron-down');
    });

  // 3) vaciamos el contenedor
  layersContainer.innerHTML = '';

  // 4) extraemos tus grupos
  const layerGroups = getLayerGroups();
    
  
  // 5) Iteramos sobre cada grupo y lo pintamos
  getLayerGroups().forEach(group => {
    // 3.1) Cabecera
    const header = document.createElement('div');
    header.className = 'layer-group-header';
    header.innerHTML = `
      <span>${group.title}</span>
      <i class="fas fa-chevron-${expandedState[group.title] ? 'down' : 'right'}"></i>
    `;
    layersContainer.appendChild(header);

    // 3.2) Contenedor de la lista
    const list = document.createElement('div');
    list.className = 'layer-group-list';
    list.style.display = expandedState[group.title] ? 'block' : 'none';
    layersContainer.appendChild(list);

    // 3.3) Cada capa dentro del grupo
    group.layers.forEach(layer => {
      const item = document.createElement('div');
      item.className = 'layer-item';
      if (layer.getVisible()) item.classList.add('active');

      const pct = Math.round(layer.getOpacity() * 100);
      item.innerHTML = `
        <div class="layer-name">${layer.get('title')}</div>
        <div class="layer-controls">
          <div class="layer-opacity-container">
            <input type="range" min="0" max="1" step="0.01"
                  value="${layer.getOpacity()}"
                  class="layer-opacity-slider"
                  title="Opacidad: ${pct}%"/>
            <span class="layer-opacity-value">${pct}%</span>
          </div>
          <span class="layer-visibility" title="${layer.getVisible() ? 'Ocultar capa' : 'Mostrar capa'}">
            <i class="fas ${layer.getVisible() ? 'fa-eye' : 'fa-eye-slash'}"></i>
          </span>
        </div>
      `;

      // 3.3.a) Toggle visibilidad
      const visBtn = item.querySelector('.layer-visibility');
      const icon   = visBtn.querySelector('i');
      visBtn.addEventListener('click', e => {
        e.stopPropagation(); 
        const nowVisible = !layer.getVisible();
        layer.setVisible(nowVisible);
        // Actualizar ícono y estilo
        icon.classList.toggle('fa-eye', nowVisible);
        icon.classList.toggle('fa-eye-slash', !nowVisible);
        item.classList.toggle('active', nowVisible);
        visBtn.title = nowVisible ? 'Ocultar capa' : 'Mostrar capa';
        // Sólo refrescar el panel de orden
        //createLayerSwitcher(map, 'layerOrderContainer', ...orderLayers);
      });

      // 3.3.b) Control de opacidad
      const slider = item.querySelector('.layer-opacity-slider');
      slider.dataset.layerTitle = layer.get('title');
      const label  = item.querySelector('.layer-opacity-value');
      slider.addEventListener('input', e => {
        const v = parseFloat(e.target.value);
        layer.setOpacity(v);
        const np = Math.round(v * 100);
        label.textContent = `${np}%`;
        e.target.title = `Opacidad: ${np}%`;
      });

      list.appendChild(item);
    });

    // 3.4) Toggle expandir/colapsar grupo
    header.addEventListener('click', () => {
      const isOpen = list.style.display === 'block';
      list.style.display = isOpen ? 'none' : 'block';
      header.querySelector('i')
            .classList.toggle('fa-chevron-down', !isOpen);
      header.querySelector('i')
            .classList.toggle('fa-chevron-right',  isOpen);
    });
  });
  }

  

  function addLayerToUI(layer) {
  const layersContainer = document.getElementById('layersContainer');

  // Crear contenedor del control
  const item = document.createElement('div');
  item.className = 'layer-item';

  // Checkbox visibilidad
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = layer.getVisible();
  checkbox.addEventListener('change', () => {
    layer.setVisible(checkbox.checked);
  });

  // Label con título
  const label = document.createElement('span');
  label.textContent = layer.get('title');

  // Slider de opacidad
  const slider = document.createElement('input');
  slider.type = 'range';
  slider.min = 0;
  slider.max = 1;
  slider.step = 0.01;
  slider.value = layer.getOpacity();
  slider.addEventListener('input', () => {
    layer.setOpacity(parseFloat(slider.value));
  });

  // Agrega los elementos al contenedor
  item.appendChild(checkbox);
  item.appendChild(label);
  item.appendChild(slider);

  // Añade al contenedor principal
  layersContainer.appendChild(item);
  }


  setupCoordinateSystem(map);
  // —————— Selector de capa base + miniaturas ——————
  const baseSelect = document.getElementById('baseLayerSelect');

  // 1) Listener que cambia la fuente de baseLayer (mismo que antes)
  baseSelect.addEventListener('change', function() {
    switch (this.value) {
      case 'satellite':
        baseLayer.setSource(new XYZ({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
          maxZoom: 19,
          attributions: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community',
          crossOrigin: 'anonymous'
        }));
        break;
      case 'osm':
        baseLayer.setSource(new OSM());
        break;
      case 'terrain':
        baseLayer.setSource(new XYZ({
          url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
          maxZoom: 19,
          attributions: 'Esri, HERE, Garmin, FAO, NOAA',
          crossOrigin: 'anonymous'
        }));
        break;
    }
  });

  // 2) Establecemos el valor inicial y disparamos el change
  baseSelect.value = 'satellite';
  baseSelect.dispatchEvent(new Event('change'));

  // 3) Creamos las miniaturas
  ;(function initBaseLayerThumbs() {
    const formGroup = baseSelect.closest('.form-group');
    formGroup.classList.add('base-layer-select-container');

    const thumbs = document.createElement('div');
    thumbs.className = 'base-layer-thumbs';

    const types = [
      { id: 'satellite', name: 'Satélite', image: `${BASE}Imagenes/satellite-thumb.png` },
      { id: 'osm',       name: 'OSM',       image: `${BASE}Imagenes/OSM-thumb.png` },
      { id: 'terrain',   name: 'Terreno',   image: `${BASE}Imagenes/terrain-thumb.png` }
    ];

    types.forEach(t => {
      const d = document.createElement('div');
      d.className = 'base-layer-thumb';
      d.dataset.layer = t.id;
      if (baseSelect.value === t.id) d.classList.add('active');
      d.innerHTML = `
        <img src="${t.image}" alt="${t.name}" class="base-layer-thumb-img">
        <div class="base-layer-thumb-label">${t.name}</div>
      `;
      d.addEventListener('click', () => {
        baseSelect.value = t.id;
        baseSelect.dispatchEvent(new Event('change'));
        document.querySelectorAll('.base-layer-thumb').forEach(x=>x.classList.remove('active'));
        d.classList.add('active');
        // animación (opcional)
        const m = document.getElementById('map');
        m.classList.add('layer-change-animation');
        setTimeout(()=>m.classList.remove('layer-change-animation'),400);
      });
      thumbs.appendChild(d);
    });

    formGroup.appendChild(thumbs);
  })();
    // ——————————————————————————————————————————————
    

      // ——— Engancha tu buscador ———
    const searchInput     = document.getElementById('layerSearch');
    const clearBtn        = document.getElementById('clearLayerSearch');
    const layersContainer = document.getElementById('layersContainer');

    function filterLayers() {
      const q = searchInput.value.trim().toLowerCase();
      document.querySelectorAll('#layersContainer .layer-item').forEach(item => {
        const name = item.querySelector('.layer-name').textContent.toLowerCase();
        item.style.display = q === '' || name.startsWith(q) ? '' : 'none';
      });
      document.querySelectorAll('#layersContainer .layer-group-list').forEach(list => {
        const header     = list.previousElementSibling;
        const anyVisible = Array.from(list.children)
                                .some(li => li.style.display !== 'none');
        list.style.display   = anyVisible ? 'block' : 'none';
        header.style.display = anyVisible ? ''      : 'none';
      });
    }

    searchInput.addEventListener('input', filterLayers);
    clearBtn.addEventListener('click', () => {
      searchInput.value = '';
      filterLayers();
      searchInput.focus();
    });
    
    initCoordinatePicker(map);

    initUploadModule(map);

    const orderLayers = [
      ortoLayer,
      igacOrtoLayer,
      ...ortoMM,
      ...additionalLayers,
      ...additionalLayersCB,
      ...uploadedPdfLayers
    ];

    // para el panel de gestión
    const uploadedLayers = [];

    // cuando llega una capa nueva:
    document.addEventListener('layer-added', e => {
      const layer = e.detail;
      if (orderLayers.includes(layer)) return;
      layer.on('change:visible', refreshUI);
      //layer.on('change:opacity',  refreshUI);
      layer.on('change:opacity', () => {
        const title = layer.get('title'); 
        document
          .querySelectorAll(`.layer-opacity-slider[data-layer-title="${title}"]`)
          .forEach(slider => {
            const v = layer.getOpacity();
            slider.value = v;
            const label = slider.nextElementSibling;
            if (label) label.textContent = `${Math.round(v * 100)}%`;
            slider.title = `Opacidad: ${Math.round(v * 100)}%`;
          });
      });

      orderLayers.push(layer);

      if (!(layer.get && layer.get('isPdf'))) {
        uploadedLayers.push(layer);
        //console.log('Añadida a uploadedLayers:', layer.get && layer.get('title'));
      } else {
        //console.log('NO se añade a uploadedLayers porque es PDF');
      }

      // Verifica el contenido de los arrays
      //console.log('uploadedLayers:', uploadedLayers.map(l => l.get && l.get('title')));
      refreshUI();
    });

    // 3) Función única para refrescar ambos paneles
    function refreshUI() {
      // a) Reconstruye el listado de gestión de capas
      initLayersUI(map);

      // b) Reconstruye el panel de orden draggable según zIndex actual
      const visibleAndOrdered = orderLayers
        .filter(layer => layer.getVisible())                // sólo las visibles
        .sort((a, b) => b.getZIndex() - a.getZIndex());     // de mayor a menor zIndex

      createLayerSwitcher(
        map,
        'layerOrderContainer',
        ...visibleAndOrdered
      );
    }

    // 4) Escuchar cada vez que cambie visibility en cualquiera de esas capas
    orderLayers.forEach(layer => {
      layer.on('change:visible', refreshUI);
      layer.on('change:opacity', () => {
        document
          .querySelectorAll(`.layer-opacity-slider[data-layer-title="${layer.get('title')}"]`)
          .forEach(sliderEl => {
            const v   = layer.getOpacity();
            sliderEl.value = v;
            const pct = Math.round(v * 100);
            // actualiza también la etiqueta al lado
            const label = sliderEl.nextElementSibling;
            if (label) label.textContent = `${pct}%`;
            sliderEl.title = `Opacidad: ${pct}%`;
          });
      });
    });

    // 5) Primera invocación para mostrar todo al cargar
    refreshUI();

    // 6) Cada vez que se dispare “layer-added”, lo añadimos a orderLayers:
    document.addEventListener('layer-added', e => {
      const layer = e.detail;
      // evitamos duplicados
      if (orderLayers.includes(layer)) return;

      // 1) Ponemos un listener para visibilidad y opacidad
      layer.on('change:visible', refreshUI);
      //layer.on('change:opacity',  refreshUI);
      layer.on('change:opacity', () => {
        const title = layer.get('title'); 
        document
          .querySelectorAll(`.layer-opacity-slider[data-layer-title="${title}"]`)
          .forEach(slider => {
            const v = layer.getOpacity();
            slider.value = v;
            const label = slider.nextElementSibling;
            if (label) label.textContent = `${Math.round(v * 100)}%`;
            slider.title = `Opacidad: ${Math.round(v * 100)}%`;
          });
      });

      // 2) Lo registramos en el array y refrescamos UI
      orderLayers.push(layer);
      refreshUI();
    });

    document.addEventListener('layer-added', e => {
      const layer = e.detail;
      if (orderLayers.includes(layer)) return;
      layer.on('change:visible', refreshUI);
      layer.on('change:opacity', refreshUI);
      orderLayers.push(layer);
      refreshUI();
      addLayerToUI(layer);
    });

    initPdfModule(map, pdfList.pdfs);
        document.querySelector('[data-tab="view-pdf"]').addEventListener('click', () => {
      initPresentacionImagenes();
    });
    //initPresentacionImagenes();

  
  } catch (e) {
    console.error('Error al inicializar:', e);
    alert('Error al iniciar. Recargue la página.');
  } finally {
    loading.classList.remove('active');
  }
});

// —————— Select de municipios en el mapa ——————
function initMunicipioPicker(map, btnId, nombreInputId, codigoInputId) {
  // Basado en la configuración original de WFS y Select :contentReference[oaicite:0]{index=0}&#8203;:contentReference[oaicite:1]{index=1}
  const source = new VectorSource({
    format: new GeoJSON(),
    url: () =>
      `${GEOSERVER_PATH}/wfs?service=WFS&version=1.1.0&request=GetFeature` +
      `&typeName=Manizales:municipiodistr_risaralda&outputFormat=application/json`
  });
  const layer = new VectorLayer({ source, style: new Style({
    stroke: new Stroke({ color: 'rgba(0,0,0,0)', width: 0 }),
    fill:   new Fill({   color: 'rgba(0,0,0,0)' })
  }) });
  map.addLayer(layer);

  const selector = new Select({ layers: [layer], condition: click });
  const btn = document.getElementById(btnId);
  btn?.addEventListener('click', () => {
    map.getTargetElement().style.cursor = 'crosshair';
    map.addInteraction(selector);
    selector.once('select', evt => {
      const feat = evt.selected[0];
      if (feat) {
        document.getElementById(nombreInputId).value = feat.get('mpnombre') || '';
        document.getElementById(codigoInputId).value = feat.get('mpcodigo') || '';
      }
      map.removeInteraction(selector);
      map.getTargetElement().style.cursor = '';
    });
  });
}


function initMap() {
  const measureSource = new VectorSource();
  const measureLayer  = new VectorLayer({
    source: measureSource,
    zIndex: 100,  
    style: new Style({
      fill: new Fill({ color: 'rgba(255,255,255,0.2)' }),
      stroke: new Stroke({ color: '#ffcc33', width: 2 }),
      image: new CircleStyle({ radius: 7, fill: new Fill({ color: '#ffcc33' }) })
    })
  });
  
  const map = new Map({
    target: 'map',
    layers: [
      baseLayer,
      ortoLayer,
      igacOrtoLayer,
      ...ortoMM, 
      ...additionalLayers,
      ...additionalLayersCB,
      measureLayer
    ],
    view: new View({
      center: fromLonLat([-75.627306,4.876175]),
      zoom: 16,
      maxZoom: 24,
      //minZoom: 8
    }),
    controls: []
  });

  const baseSelect = document.getElementById('baseLayerSelect');
  baseSelect.value = 'satellite'; 
  baseSelect.dispatchEvent(new Event('change'));

  // Popup y consulta WFS
  const popup = createPopup();
  map.addOverlay(popup);
  const queryLayer = initLayerQueryUI(map);
  queryVisibleLayers(map, popup, queryLayer);

  // Medición
  initMeasureTools(map, measureSource, {
    measureTypeSelectId:    'measureType',
    stopButtonId:           'stopMeasure',
    measurementsListId:     'measurementsList'
  });

  // Botón “Limpiar” general
  document.getElementById('clearMeasure').addEventListener('click', () => {
    measureSource.clear();
    measurementOverlays.forEach(ov => map.removeOverlay(ov));
    measurementOverlays.length = 0;
    document.getElementById('measurementsList').innerHTML = '';
  });
  

  // Inicializar picker de coordenadas para Google Maps
  initCoordinatePicker(map);

  // Zoom / Home
  document.getElementById('zoomInBtn').addEventListener('click', () =>
    map.getView().animate({ zoom: map.getView().getZoom() + 1, duration: 250 })
  );
  document.getElementById('zoomOutBtn').addEventListener('click', () =>
    map.getView().animate({ zoom: map.getView().getZoom() - 1, duration: 250 })
  );
  document.getElementById('homeBtn').addEventListener('click', () =>
    map.getView().animate({ center: fromLonLat([-75.628533,4.870548]), zoom: 12, duration: 500 })
  );

  return map;
}


// VER PDF
const BASE = import.meta.env.BASE_URL;

/*
function loadPdfSidebar() {
  const panel = document.getElementById('view-pdf-panel');
  panel.innerHTML = '<p>Cargando documentos PDF…</p>';

  fetch(`${BASE}pdf-list.json`)
    .then(r => r.json())
    .then(({ pdfs }) => {
      panel.innerHTML = '';
      if (!pdfs.length) {
        panel.textContent = 'No hay PDFs disponibles.';
        return;
      }

      const ul     = document.createElement('ul');
      ul.className = 'pdf-list';
      const viewer = document.createElement('div');
      viewer.id    = 'pdfViewer';
      panel.append(ul, viewer);

      pdfs.forEach(name => {
        const encoded = encodeURIComponent(name);
        const li = document.createElement('li');
        li.innerHTML = `
          <a href="#" class="pdf-select" data-url="${BASE}pdf/${encoded}">
            ${name}
          </a>
          <a href="${BASE}pdf/${encoded}" target="_blank"
             title="Abrir en nueva pestaña" class="pdf-newtab">
            <i class="fas fa-external-link-alt"></i>
          </a>
        `;
        ul.appendChild(li);
      });

      ul.addEventListener('click', e => {
        const a = e.target.closest('.pdf-select');
        if (!a) return;
        e.preventDefault();
        viewer.innerHTML = `
          <iframe src="${a.dataset.url}" 
                  width="100%" height="500px" style="border:none">
          </iframe>
        `;
      });
    })
    .catch(err => {
      console.error('Error cargando lista de PDFs:', err);
      panel.textContent = 'Error al cargar PDFs.';
    });
}
*/
//document.addEventListener('DOMContentLoaded', loadPdfSidebar);

// login 
function validateUser() {
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  const loginError = document.getElementById('loginError');

  loginError.textContent = '';

  if (username === 'Admin' && password === 'Admin') {
    // Credenciales correctas: ocultar pantalla de login y mostrar la app
    document.getElementById('loginScreen').style.display = 'none';
    
  } else {
    // Credenciales incorrectas: mostrar mensaje de error
    loginError.textContent = 'Usuario o contraseña incorrectos';
  }
}

document.getElementById('loginBtn').addEventListener('click', validateUser);

// Opcional: permitir pulsar Enter desde el input de contraseña
document.getElementById('password').addEventListener('keypress', function(e) {
  if (e.key === 'Enter') validateUser();
});

// --- Slideshow de fondo ---
document.addEventListener('DOMContentLoaded', function() {
  const slides = document.querySelectorAll('.background-slide');
  let currentSlide = 0;
  
  // Asegúrate de tener en tu HTML varios elementos con clase 'background-slide',
  // posicionados uno encima de otro y con transición de opacidad en CSS.
  
  function nextSlide() {
    slides[currentSlide].style.opacity = '0';
    currentSlide = (currentSlide + 1) % slides.length;
    slides[currentSlide].style.opacity = '1';
  }
  
  // Arranca mostrando sólo el primer slide
  slides.forEach((s, i) => {
    s.style.opacity = i === 0 ? '1' : '0';
    s.style.transition = 'opacity 1s ease-in-out';
  });
  
  // Cambia slide cada 5 segundos
  setInterval(nextSlide, 5000);
});




