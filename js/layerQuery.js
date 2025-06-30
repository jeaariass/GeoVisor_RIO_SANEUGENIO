// js/layerQuery.js

import GeoJSON from 'ol/format/GeoJSON';
import { Vector as VectorLayer } from 'ol/layer';
import { Vector as VectorSource } from 'ol/source';
import { Style, Stroke, Fill, Circle as CircleStyle } from 'ol/style';
import { GEOSERVER_PATH } from './config.js';

// Lista de capas disponibles
const availableLayers = [
  { name: 'Nombre Barrios',                       workspace: 'Manizales', layer: 'barrios' },
  { name: 'Construcciones',                       workspace: 'Manizales', layer: 'constr_r' },
  { name: 'Drenaje doble',                        workspace: 'Manizales', layer: 'drenaj_r' },
  { name: 'Via',                                  workspace: 'Manizales', layer: 'via_pg' },
  { name: 'Zona dura',                            workspace: 'Manizales', layer: 'zdura' },
  { name: 'Curva de nivel',                       workspace: 'Manizales', layer: 'cnivel ' },
  { name: 'Cobertura de Tierra',                            workspace: 'Manizales', layer: 'coberturastierra' },
  { name: 'Cuenca Hidrográfica',                            workspace: 'Manizales', layer: 'cuencahidrografica' },
  { name: 'Elementos Expuestos',                            workspace: 'Manizales', layer: 'elementosexpuestos' },
  { name: 'Estructura de Falla Lineal M',                   workspace: 'Manizales', layer: 'estructurafallalineam' },
  { name: 'Pendiente',                                       workspace: 'Manizales', layer: 'pendiente' },
  { name: 'Pendiente (grados)',                             workspace: 'Manizales', layer: 'pendientegrados' },
  { name: 'Predios',                                         workspace: 'Manizales', layer: 'predios' },
  { name: 'Relieve Relativo',                               workspace: 'Manizales', layer: 'relieverelativo' },
  { name: 'Secciones Transversales',                        workspace: 'Manizales', layer: 'seccionestransversales' },
  { name: 'Sondeo Eléctrico Vertical',                      workspace: 'Manizales', layer: 'sondeoelectricovertical' },
  { name: 'Unidad Construcción',                            workspace: 'Manizales', layer: 'unidadconstruccion' },
  { name: 'Unidad Geológica',                              workspace: 'Manizales', layer: 'unidadgeologica' },
  { name: 'Unidad Geológica Superficial',                  workspace: 'Manizales', layer: 'unidadgeologicasuperficial' },
  { name: 'Unidad Geomorfológica SGC',                      workspace: 'Manizales', layer: 'unidadgeomorfologicasgc' },
  { name: 'Unidad Hidrogeológica',                         workspace: 'Manizales', layer: 'unidadhidrogeologica' },
  { name: 'Unidad Paisaje',                                 workspace: 'Manizales', layer: 'unidadpaisaje' },
];

export function initLayerQueryUI(map) {
  // Referencias al DOM
  const layerSelect        = document.getElementById('queryLayerSelect');
  const attributeContainer = document.getElementById('attributesContainer');
  const attributeSelect    = document.getElementById('attributeSelect');
  const filterContainer    = document.getElementById('filterContainer');
  const filterInput        = document.getElementById('filterValue');
  const executeBtn         = document.getElementById('executeQuery');
  const resultsDiv         = document.getElementById('queryResults');
  const resultsSelect      = document.getElementById('queryResultsSelect');

  // 1) Inicializar selector de capas
  layerSelect.innerHTML = '<option value="">Seleccione una capa</option>';
  availableLayers.forEach(lyr => {
    const opt = document.createElement('option');
    opt.value       = JSON.stringify(lyr);
    opt.textContent = lyr.name;
    layerSelect.appendChild(opt);
  });

  // 2) Ocultar controles secundarios
  attributeContainer.style.display = 'none';
  filterContainer.style.display    = 'none';
  executeBtn.style.display         = 'none';
  resultsSelect.innerHTML          = '<option value="">Seleccione un resultado</option>';

  // 3) Crear capa vectorial para mostrar resultados
  const querySource = new VectorSource();
  const queryLayer  = new VectorLayer({
    source: querySource,
    zIndex: 100,
    style: feature => {
      const geom = feature.getGeometry().getType();
      const isSel = feature.get('selected');
      const color = isSel ? 'blue' : 'red';
      const width = isSel ? 4 : 2;
      if (/Point/.test(geom)) {
        return new Style({
          image: new CircleStyle({
            radius: isSel ? 7 : 5,
            fill: new Fill({ color }),
            stroke: new Stroke({ color, width })
          })
        });
      }
      return new Style({ stroke: new Stroke({ color, width }) });
    }
  });
  map.addLayer(queryLayer);

  // 4) Al cambiar capa, cargar atributos
  layerSelect.addEventListener('change', async () => {
    // reset controles
    attributeSelect.innerHTML = '<option value="">Seleccione un atributo</option>';
    resultsDiv.innerHTML      = '';
    resultsSelect.innerHTML   = '<option value="">Seleccione un resultado</option>';
    querySource.clear();

    if (!layerSelect.value) {
      attributeContainer.style.display = 'none';
      filterContainer.style.display    = 'none';
      executeBtn.style.display         = 'none';
      return;
    }

    attributeContainer.style.display = 'block';
    filterContainer.style.display    = 'block';
    executeBtn.style.display         = 'inline-block';

    const { workspace, layer } = JSON.parse(layerSelect.value);
    try {
      const url = `${GEOSERVER_PATH}/wfs?service=WFS&version=1.1.0`
                + `&request=DescribeFeatureType&typeName=${workspace}:${layer}`;
      console.debug('[LayerQuery] DescribeFeatureType URL:', url);
      const rsp = await fetch(url);
      const xml = await rsp.text();
      const doc = new DOMParser().parseFromString(xml, 'application/xml');
      const names = Array.from(doc.getElementsByTagNameNS('*','element'))
                         .map(el => el.getAttribute('name'))
                         .filter(n => n && !n.toLowerCase().includes('geom'));

      names.forEach(name => {
        const o = document.createElement('option');
        o.value       = name;
        o.textContent = name;
        attributeSelect.appendChild(o);
      });
    } catch(err) {
      console.error('DescribeFeatureType error:', err);
      resultsDiv.textContent = 'Error cargando atributos.';
    }
  });

  // 5) Ejecutar consulta
  executeBtn.addEventListener('click', async () => {
    // reset previos
    resultsDiv.innerHTML    = '<h4>Cargando resultados...</h4>';
    resultsSelect.innerHTML = '<option value="">Seleccione un resultado</option>';
    querySource.clear();

    if (!layerSelect.value || !attributeSelect.value || !filterInput.value.trim()) {
      resultsDiv.textContent = 'Complete todos los campos.';
      return;
    }

    const { workspace, layer } = JSON.parse(layerSelect.value);
    const attr = attributeSelect.value;
    const val  = filterInput.value.trim();
    const num = Number(val);
    let cql;
    if (!isNaN(num)) {
      // filtro numérico (no usamos comillas)
      cql = `${attr} = ${num}`;
    } else {
      // sigue siendo texto: usamos ILIKE
      cql = `${attr} ILIKE '%${val}%'`;
    }
    const url  = `${GEOSERVER_PATH}/wfs?service=WFS&version=1.1.0`
               + `&request=GetFeature&typeName=${workspace}:${layer}`
               + `&outputFormat=application/json&CQL_FILTER=${encodeURIComponent(cql)}`;

    console.debug('[LayerQuery] GetFeature URL:', url);
    try {
      const rsp  = await fetch(url);
      const json = await rsp.json();
      if (!json.features || json.features.length === 0) {
        resultsDiv.innerHTML = '<p>No se encontraron resultados.</p>';
        return;
      }

      // leer y mostrar en mapa
      const format = new GeoJSON();
      const feats  = format.readFeatures(json, {
        featureProjection: map.getView().getProjection().getCode()
      });
      querySource.addFeatures(feats);
      queryLayer.changed();

      // construir tarjetas y select
      resultsDiv.innerHTML = '';
      const container = document.createElement('div');
      container.className = 'query-results-list';

      feats.forEach((f, idx) => {
        // tarjeta
        const item = document.createElement('div');
        item.className = 'query-result-item';
        const props = { ...f.getProperties() };
        delete props.geometry;
        let html = `<h5>Resultado #${idx+1}</h5>`;
        Object.entries(props).forEach(([k, v]) => {
          html += `<div><strong>${k}:</strong> ${v}</div>`;
        });
        html += `<button class="btn btn-sm btn-secondary btn-zoom" data-idx="${idx}">Zoom</button>`;
        item.innerHTML = html;
        container.appendChild(item);

        // opción en select resultados
        
        const opt = document.createElement('option');
        opt.value       = idx;
        opt.textContent = `#${idx+1}`;
        resultsSelect.appendChild(opt);
        
      });

      resultsDiv.appendChild(container);

      // función de zoom
      function zoomTo(idx) {
        feats.forEach(feat => feat.set('selected', false));
        const f = feats[idx];
        f.set('selected', true);
        queryLayer.changed();
        map.getView().fit(f.getGeometry().getExtent(), {
          duration: 500,
          maxZoom: 18
        });
      }

      // zoom desde tarjetas
      container.addEventListener('click', e => {
        const btn = e.target.closest('.btn-zoom');
        if (!btn) return;
        zoomTo(Number(btn.dataset.idx));
      });

      // zoom desde select
      resultsSelect.addEventListener('change', () => {
        const idx = Number(resultsSelect.value);
        if (!isNaN(idx)) zoomTo(idx);
      });

    } catch(err) {
      console.error('GetFeature error:', err);
      resultsDiv.textContent = 'Error al ejecutar consulta.';
    }
  });

  // Devolver la capa creada para poder referenciarla desde main.js
  return queryLayer;
}
