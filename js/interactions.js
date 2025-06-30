// js/interactions.js
import { Draw } from 'ol/interaction';
import { getLength, getArea } from 'ol/sphere';
import { LineString, Polygon } from 'ol/geom';
import Overlay from 'ol/Overlay';
import { unByKey } from 'ol/Observable';

let drawInteraction = null;
let activeTooltip = null;
let activeTooltipElement = null;
export const measurementOverlays = [];

/**
 * Inicializa las herramientas de medición y el panel de resultados.
 * @param {ol.Map} map
 * @param {ol.source.Vector} vectorSource
 * @param {Object} ids
 * @param {string} ids.measureTypeSelectId   id del <select> para 'length', 'area' o 'clear'
 * @param {string} ids.stopButtonId          id del botón 'Terminar medición'
 * @param {string} ids.measurementsListId    id del contenedor donde mostrar cada medición
 */
export function initMeasureTools(map, vectorSource, {
  measureTypeSelectId,
  stopButtonId,
  measurementsListId
}) {
  const typeSelect = document.getElementById(measureTypeSelectId);
  const stopBtn    = document.getElementById(stopButtonId);
  const listEl     = document.getElementById(measurementsListId);

  // Crear contador y mensaje vacío
  let counterEl = document.getElementById('measurementsCount');
  if (!counterEl) {
    counterEl = document.createElement('div');
    counterEl.id = 'measurementsCount';
    counterEl.style.margin = '0 0 8px';
    listEl.parentNode.insertBefore(counterEl, listEl);
  }
  let emptyMsg = listEl.querySelector('.empty-measurements');
  if (!emptyMsg) {
    emptyMsg = document.createElement('div');
    emptyMsg.className = 'empty-measurements';
    emptyMsg.textContent = 'No hay mediciones guardadas.';
    emptyMsg.style.margin = '8px 0';
    listEl.appendChild(emptyMsg);
  }
  updateMeasurementsCount();

  typeSelect.addEventListener('change', () => {
    // Detener dibujo si está activo
    if (drawInteraction) {
      map.removeInteraction(drawInteraction);
      drawInteraction = null;
      stopBtn.style.display = 'none';
    }
    // Limpiar todo
    if (typeSelect.value === 'clear') {
      vectorSource.clear();
      measurementOverlays.forEach(ov => map.removeOverlay(ov));
      measurementOverlays.length = 0;
      listEl.innerHTML = '';
      updateMeasurementsCount();
      return;
    }
    // Iniciar dibujo de línea o área
    if (['length','area'].includes(typeSelect.value)) {
      startDrawing(typeSelect.value);
    }
  });

  stopBtn.addEventListener('click', () => {
    if (drawInteraction?.finishDrawing) {
      drawInteraction.finishDrawing();
    }
  });

  function startDrawing(type) {
    drawInteraction = new Draw({
      source: vectorSource,
      type: type === 'length' ? 'LineString' : 'Polygon'
    });
    map.addInteraction(drawInteraction);
    stopBtn.style.display = 'inline-block';
    createActiveTooltip();

    let geomListener;
    drawInteraction.on('drawstart', evt => {
      const sketch = evt.feature;
      geomListener = sketch.getGeometry().on('change', e => {
        const geom   = e.target;
        const output = geom instanceof Polygon
          ? formatArea(geom)
          : formatLength(geom);
        const coord  = geom instanceof Polygon
          ? geom.getInteriorPoint().getCoordinates()
          : geom.getLastCoordinate();
        activeTooltipElement.innerHTML = output;
        activeTooltip.setPosition(coord);
      });
    });

    drawInteraction.on('drawend', evt => {
      unByKey(geomListener);

      const feat   = evt.feature;
      const geom   = feat.getGeometry();
      const output = geom instanceof Polygon
        ? formatArea(geom)
        : formatLength(geom);
      const coord  = geom instanceof Polygon
        ? geom.getInteriorPoint().getCoordinates()
        : geom.getLastCoordinate();

      // Convertir tooltip activo en estático
      activeTooltipElement.className = 'tooltip tooltip-static';
      activeTooltip.setOffset([0, -7]);
      activeTooltip.setPosition(coord);
      measurementOverlays.push(activeTooltip);

      // Guardar referencias para borrado posterior
      const entryOverlay = activeTooltip;
      const entryFeature = feat;

      // Preparar siguiente tooltip
      activeTooltip = null;
      activeTooltipElement = null;
      createActiveTooltip();

      // Detener interacción de dibujo
      map.removeInteraction(drawInteraction);
      drawInteraction = null;
      stopBtn.style.display = 'none';

      // Crear entrada en el panel de mediciones
      const entry = document.createElement('div');
      entry.className = 'measurement-entry';
      entry.style.display = 'flex';
      entry.style.alignItems = 'center';
      entry.style.justifyContent = 'space-between';
      entry.style.padding = '4px 0';

      const label = document.createElement('span');
      label.textContent = output;

      const delBtn = document.createElement('button');
      delBtn.className = 'delete-measurement';
      delBtn.textContent = '×';
      delBtn.title = 'Eliminar medición';
      delBtn.style.marginLeft = '8px';
      delBtn.style.background = 'none';
      delBtn.style.border = 'none';
      delBtn.style.cursor = 'pointer';
      delBtn.style.fontSize = '1.2em';
      delBtn.style.lineHeight = '1';

      delBtn.addEventListener('click', e => {
        e.stopPropagation();
        // Eliminar overlay & feature
        map.removeOverlay(entryOverlay);
        const idx = measurementOverlays.indexOf(entryOverlay);
        if (idx > -1) measurementOverlays.splice(idx, 1);
        vectorSource.removeFeature(entryFeature);
        // Eliminar del DOM
        listEl.removeChild(entry);
        updateMeasurementsCount();
      });

      entry.addEventListener('click', () => {
        map.getView().animate({ center: coord, duration: 500 });
        entryOverlay.setPosition(coord);
      });

      entry.appendChild(label);
      entry.appendChild(delBtn);
      listEl.appendChild(entry);
      updateMeasurementsCount();
    });
  }

  function createActiveTooltip() {
    if (activeTooltip) {
      map.removeOverlay(activeTooltip);
    }
    if (activeTooltipElement?.parentNode) {
      activeTooltipElement.parentNode.removeChild(activeTooltipElement);
    }
    activeTooltipElement = document.createElement('div');
    activeTooltipElement.className = 'tooltip tooltip-measure';
    activeTooltip = new Overlay({
      element: activeTooltipElement,
      offset: [0, -15],
      positioning: 'bottom-center'
    });
    map.addOverlay(activeTooltip);
  }

  function formatLength(line) {
    const len = getLength(line);
    return len > 1000
      ? `${(len / 1000).toFixed(2)} km`
      : `${len.toFixed(2)} m`;
  }

  function formatArea(poly) {
    const area = getArea(poly);
    return area > 1e6
      ? `${(area / 1e6).toFixed(2)} km²`
      : `${area.toFixed(2)} m²`;
  }

  function updateMeasurementsCount() {
    const count = listEl.querySelectorAll('.measurement-entry').length;
    counterEl.textContent = `Mediciones: ${count}`;
    emptyMsg.style.display = count === 0 ? 'block' : 'none';
    // Aquí añadimos el hide/show del icono
    const listIcon = document.getElementById('toggle-measurements');
    if (listIcon) {
      // si hay al menos 1 medición, oculta el icono; si no, muéstralo
      listIcon.style.display = count > 0 ? 'none' : '';
    }
  }
}

// Opcional: estilo enriquecido de tooltips dinámicos
setInterval(() => {
  document.querySelectorAll('.tooltip').forEach(tooltip => {
    if (tooltip.textContent.includes('²')) {
      tooltip.classList.add('tooltip-area');
    }
    if (!tooltip.querySelector('.tooltip-content')) {
      const txt = tooltip.textContent;
      tooltip.innerHTML = `<span class="tooltip-content">${txt}</span>`;
    }
  });
}, 1000);