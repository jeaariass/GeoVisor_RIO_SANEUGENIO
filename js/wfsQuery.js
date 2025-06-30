// js/wfsQuery.js

import Overlay from 'ol/Overlay';

export function createPopup() {
  const popupElement = document.createElement('div');
  popupElement.id = 'popup';
  popupElement.style.cssText = `
    position: absolute;
    z-index: 10000;
    background: rgba(255,255,255,0.9);
    padding: 10px;
    border: 1px solid #333;
    border-radius: 4px;
    max-width: 300px;
    font-family: monospace;
    white-space: pre-wrap;
  `;
  
  const popupOverlay = new Overlay({
    element: popupElement,
    positioning: 'bottom-center',
    stopEvent: false,
    autoPan: true,
    autoPanAnimation: { duration: 250 },
  });
  
  return popupOverlay;
}

/**
 * Consulta WFS en capas visibles usando getFeatureInfoUrl.
 * Si la feature tiene la propiedad "codigo", se consulta el endpoint
 * /list-pdfs?codigo=<codigo> para obtener los PDFs asociados.
 * Si se encuentran PDFs, se muestra la lista; de lo contrario,
 * se indica que, aunque tiene código, no tiene pdf asociado.
 */
export function queryVisibleLayers(map, popup, queryLayer) {
  map.on('singleclick', function (evt) {
    console.log('[Popup] Singleclick detectado en coordenada:', evt.coordinate, 'pixel:', evt.pixel);
    
    let foundFeature = false;
    let predioFeature = null;
    
    // Recorremos todas las features en el pixel y mostramos su layerName
    map.forEachFeatureAtPixel(evt.pixel, (feature, layer) => {
      const layerName = layer && typeof layer.get === 'function' ? layer.get('layerName') : 'Sin layerName';
      console.log('[Popup] Feature encontrada con layerName:', layerName);
      
      // Si la feature proviene del queryLayer (la que se usa para consulta)
      if (layer === queryLayer) {
        foundFeature = true;
        predioFeature = feature;
        console.log('[Popup] Se detectó queryLayer con layerName:', layerName);
      }
    });
    
    if (foundFeature && predioFeature) {
      const { geometry, ...props } = predioFeature.getProperties();
      
      if (props.codigo) {
        const codigo = props.codigo;
        console.log('[Popup] Se encontró propiedad "codigo":', codigo);
        
        // Consulta al endpoint para obtener la lista de PDFs asociados.
        // Se usa URL absoluta para apuntar a tu servidor Express (puerto 3000)
        fetch(`http://localhost:3000/list-pdfs?codigo=${codigo}`)
          .then((response) => {
            console.log('[Popup] Respuesta fetch status:', response.status);
            return response.json();
          })
          .then((data) => {
            console.log('[Popup] Datos recibidos del endpoint:', data);
            let htmlContent = `<h3>Predio: ${codigo}</h3>`;
            htmlContent += `<p><b>GID:</b> ${props.gid}</p>`;
            htmlContent += `<p><b>Código Ant:</b> ${props.codigo_ant || 'N/A'}</p>`;
            htmlContent += `<p><b>Código Mun:</b> ${props.codigo_mun || 'N/A'}</p>`;
            if (data.pdfs && data.pdfs.length > 0) {
              console.log('[Popup] PDFs asociados:', data.pdfs);
              htmlContent += `<hr><p><b>Documentos Disponibles:</b></p><ul>`;
              data.pdfs.forEach(file => {
                // Se asume que el nombre del archivo es: "codigo_descripcion.pdf"
                // Extraemos la parte descriptiva (lo que sigue después del guión bajo)
                const parts = file.split('_');
                const displayName = parts.slice(1).join('_');
                htmlContent += `<li><a href="#" class="pdf-link" data-url="/pdf/${file}">${displayName}</a></li>`;
              });
              htmlContent += `</ul>`;
            } else {
              console.log('[Popup] Aunque tiene código, no tiene pdf asociado');
              htmlContent += `<p>Aunque tiene código, no tiene pdf asociado</p>`;
            }
            popup.getElement().innerHTML = htmlContent;
            popup.getElement().style.display = 'block';
            popup.setPosition(evt.coordinate);
            console.log('[Popup] Popup actualizado y posicionado.');
          })
          .catch((err) => {
            const fetchUrl = `http://localhost:3000/list-pdfs?codigo=${codigo}`;
            console.error('[Popup] Error al consultar PDFs. URL:', fetchUrl, 'Error:', err);
            popup.getElement().innerText = `Error al consultar PDFs. URL: ${fetchUrl}`;
            popup.getElement().style.display = 'block';
            popup.setPosition(evt.coordinate);
          });
      } else {
        // Si la feature no tiene la propiedad "codigo", se muestran sus propiedades en JSON
        popup.getElement().innerText = JSON.stringify(props, null, 2);
        popup.getElement().style.display = 'block';
        popup.setPosition(evt.coordinate);
      }
    } else {
      // Si no se encontró feature en queryLayer, se intenta con WMS (GetFeatureInfo) o se oculta el popup
      let foundWMS = false;
      map.getLayers().getArray().forEach((layer) => {
        const source = layer.getSource && layer.getSource();
        if (source && typeof source.getFeatureInfoUrl === 'function' && layer.getVisible()) {
          const viewResolution = map.getView().getResolution();
          const url = source.getFeatureInfoUrl(
            evt.coordinate,
            viewResolution,
            map.getView().getProjection().getCode(),
            {
              INFO_FORMAT: 'application/json',
              FEATURE_COUNT: 1,
            }
          );
          if (url) {
            foundWMS = true;
            fetch(url)
              .then((response) => response.json())
              .then((json) => {
                if (json.features && json.features.length > 0) {
                  const feature = json.features[0];
                  const { geometry, ...props } = feature.properties;
                  popup.getElement().innerText = JSON.stringify(props, null, 2);
                  popup.setPosition(evt.coordinate);
                } else {
                  popup.setPosition(undefined);
                }
              })
              .catch((err) => {
                console.error('[Popup] Error en GetFeatureInfo:', err);
                popup.setPosition(undefined);
              });
          }
        }
      });
      if (!foundWMS) {
        popup.getElement().style.display = 'none';
        popup.setPosition(undefined);
      }
    }
  });
  
  // Delegación de eventos para manejar clics en enlaces PDF usando un overlay para el visor
  document.body.addEventListener('click', function (e) {
    if (e.target.classList.contains('pdf-link')) {
      e.preventDefault();
      const pdfUrl = e.target.getAttribute('data-url');
      console.log('[Popup] Se hizo clic en enlace PDF. URL:', pdfUrl);
      
      // Buscar o crear un overlay para el visor de PDF
      let pdfOverlay = document.getElementById('pdfOverlay');
      if (!pdfOverlay) {
        pdfOverlay = document.createElement('div');
        pdfOverlay.id = 'pdfOverlay';
        // Se posiciona en el lado derecho con las mismas dimensiones que el sidebar (25% de ancho)
        pdfOverlay.style.cssText = `
          position: fixed;
          top: 0;
          right: 0;
          width: 25%;
          height: 100%;
          background: rgba(0, 0, 0, 0.8);
          z-index: 20000;
          display: flex;
          flex-direction: column;
        `;
        
        const closeBtn = document.createElement('button');
        closeBtn.id = 'closePdf';
        closeBtn.textContent = 'Cerrar PDF';
        closeBtn.style.cssText = `
          align-self: flex-end;
          margin: 0px;
          padding: 8px 12px;
          font-size: 1rem;
          cursor: pointer;
          z-index: 20001;
        `;
        
        const iframe = document.createElement('iframe');
        iframe.id = 'pdfIframe';
        iframe.style.cssText = `
          flex: 1;
          width: 100%;
          border: none;
        `;
        
        pdfOverlay.appendChild(closeBtn);
        pdfOverlay.appendChild(iframe);
        document.body.appendChild(pdfOverlay);
        
        closeBtn.addEventListener('click', () => {
          pdfOverlay.style.display = 'none';
        });
      }
      
      pdfOverlay.style.display = 'flex';
      document.getElementById('pdfIframe').src = pdfUrl;
    }
  });
}
