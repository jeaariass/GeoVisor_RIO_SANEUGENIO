// js/controls.js
import { GEOSERVER_PATH } from './config.js';
import MousePosition from 'ol/control/MousePosition';
import { createStringXY } from 'ol/coordinate';

// Función para crear el control de coordenadas
export function createMousePositionControl() {
  return new MousePosition({
    coordinateFormat: createStringXY(6),
    projection: 'EPSG:4326',
    className: 'mouse-position',
    target: document.getElementById('mouse-coordinates'),
    undefinedHTML: 'Fuera del mapa',
  });
}

// Gestor de capas básico
export function createLayerSwitcher(map, containerId, ...layers) {
  const layerSwitcher = document.getElementById(containerId);
  layerSwitcher.innerHTML = '';

  // Filtrar sólo las capas visibles
  const visibleLayers = layers.filter(layer => layer.getVisible());

  // Si no hay ninguna capa activa, mostramos el aviso
  if (visibleLayers.length === 0) {
    const notice = document.createElement('div');
    notice.textContent =
      'Este es el apartado para ordenar las capas.\n' +
      'Arrastre las capas para cambiar su orden de visualización. Las capas superiores se muestran encima de las inferiores.\n' +
      'Active una o más capas en el panel de gestión para poder organizarlas.\n' +
      'El orden de las capas determina cuáles se muestran encima de otras.';
    notice.className = 'layer-order-notice';
    notice.style.padding = '8px';
    notice.style.fontStyle = 'italic';
    layerSwitcher.appendChild(notice);
    return;
  }

  // Título e info cuando hay capas activas
  const title = document.createElement('h3');
  title.textContent = 'Orden de Capas';
  title.style.margin = '0 0 4px';
  layerSwitcher.appendChild(title);

  const info = document.createElement('p');
  info.textContent = 'Suba o baje las capas o suba o baje la transparencia.';
  info.style.margin = '0 0 8px';
  layerSwitcher.appendChild(info);

  // Crear la lista draggable
  const ul = document.createElement('ul');
  ul.id = 'layerList';
  ul.style.listStyle = 'none';
  ul.style.padding = '0';
  ul.style.margin = '0';

  // Función para actualizar z-index según orden en la lista
  function updateZIndices() {
    Array.from(ul.children).forEach((item, idx) => {
      const layer = item.layerRef;
      if (layer) {
        layer.setZIndex(ul.children.length - idx);
      }
    });
  }

  visibleLayers.forEach(layer => {
    // Creamos el <li> como contenedor vertical
    const li = document.createElement('li');
    li.draggable = true;
    li.layerRef = layer;
    li.style.display = 'flex';
    li.style.flexDirection = 'column'; // Columna: fila de controles + leyenda debajo
    li.style.padding = '4px';
    li.style.border = '1px solid #ccc';
    li.style.marginBottom = '8px';
    li.style.cursor = 'move';

    // Creamos una fila para los controles
    const row = document.createElement('div');
    row.style.display = 'flex';
    row.style.justifyContent = 'flex-start';
    row.style.alignItems = 'center';
    row.style.gap = '8px';

    // 1) Nombre de la capa
    const name = document.createElement('span');
    name.textContent = layer.get('title');

    // 2) Checkbox oculto estilizado como ojo
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.id = `visible-${layer.get('title').replace(/\s+/g, '-')}`;
    checkbox.checked = layer.getVisible();
    checkbox.className = 'eye-checkbox';
    checkbox.addEventListener('change', () => {
      layer.setVisible(checkbox.checked);
      createLayerSwitcher(map, containerId, ...layers);
    });

    const label = document.createElement('label');
    label.htmlFor = checkbox.id;
    label.className = 'eye-checkbox-label';
    label.title = checkbox.checked ? 'Ocultar capa' : 'Mostrar capa';

    // 3) Control de opacidad
    const opacityContainer = document.createElement('div');
    opacityContainer.className = 'layer-opacity-container';
    opacityContainer.draggable = false;
    opacityContainer.addEventListener('dragstart', e => e.stopPropagation());

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.01';
    slider.value = layer.getOpacity();
    slider.className = 'layer-opacity-slider';
    slider.dataset.layerTitle = layer.get('title');

    ['pointerdown', 'mousedown', 'touchstart'].forEach(evt =>
      slider.addEventListener(evt, e => {
        e.stopPropagation();
        li.draggable = false;
      })
    );
    ['pointerup', 'mouseup', 'touchend'].forEach(evt =>
      slider.addEventListener(evt, e => {
        e.stopPropagation();
        li.draggable = true;
      })
    );

    const opacityValue = document.createElement('span');
    opacityValue.className = 'layer-opacity-value';
    opacityValue.textContent = `${Math.round(layer.getOpacity() * 100)}%`;

    slider.addEventListener('input', e => {
      const v = parseFloat(e.target.value);
      layer.setOpacity(v);
      opacityValue.textContent = `${Math.round(v * 100)}%`;
      slider.title = `Opacidad: ${Math.round(v * 100)}%`;
    });

    opacityContainer.appendChild(slider);
    opacityContainer.appendChild(opacityValue);

    // 4) Botón leyenda
    const legendBtn = document.createElement('button');
    legendBtn.textContent = 'Ver leyenda';
    legendBtn.className = 'layer-legend-btn';
    legendBtn.type = 'button';

    // Contenedor de la leyenda, bajo la fila
    const legendContainer = document.createElement('div');
    legendContainer.className = 'layer-legend-container';
    legendContainer.style.display = 'none';
    legendContainer.style.marginTop = '8px';

    legendBtn.addEventListener('click', () => {
      const show = legendContainer.style.display === 'none';
      legendContainer.style.display = show ? 'block' : 'none';
      legendBtn.textContent = show ? 'Ocultar leyenda' : 'Ver leyenda';

      if (show && legendContainer.childElementCount === 0) {
        const source = layer.getSource();
        if (source.getParams) {
          const params = source.getParams();
          const layerName = params.LAYERS || params.layers;
          const url = `${GEOSERVER_PATH}/wms?REQUEST=GetLegendGraphic&SERVICE=WMS&VERSION=1.0.0&FORMAT=image/png&LAYER=${layerName}`;
          const img = document.createElement('img');
          img.src = url;
          img.alt = layer.get('title') + ' leyenda';
          img.style.maxWidth = '100%';
          legendContainer.appendChild(img);
        }
      }
    });

    // Armar la fila de controles
    row.appendChild(name);
    row.appendChild(opacityContainer);
    row.appendChild(checkbox);
    row.appendChild(label);
    row.appendChild(legendBtn);

    // Añadir fila y contenedor de leyenda al <li>
    li.appendChild(row);
    li.appendChild(legendContainer);

    // Drag & Drop
    li.addEventListener('dragstart', e => {
      e.dataTransfer.setData('text/plain', '');
      ul.draggedItem = li;
      li.classList.add('dragging');
      slider.disabled = true;
    });
    li.addEventListener('dragend', () => {
      slider.disabled = false;
      li.classList.remove('dragging');
    });
    li.addEventListener('dragover', e => {
      e.preventDefault();
      li.classList.add('drag-over');
    });
    li.addEventListener('dragleave', () => {
      li.classList.remove('drag-over');
    });
    li.addEventListener('drop', e => {
      e.preventDefault();
      li.classList.remove('drag-over');
      const dragged = ul.draggedItem;
      if (dragged && dragged !== li) {
        const rect = li.getBoundingClientRect();
        if (e.clientY - rect.top < rect.height / 2) {
          ul.insertBefore(dragged, li);
        } else {
          ul.insertBefore(dragged, li.nextSibling);
        }
        updateZIndices();
      }
    });

    ul.appendChild(li);
  });

  layerSwitcher.appendChild(ul);
  updateZIndices();
}
