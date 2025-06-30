// js/coordinatePicker.js
import { toLonLat } from 'ol/proj';

export function initCoordinatePicker(map) {
  const activateBtn         = document.getElementById('activateCoordinatePicker');
  const pickedCoordinatesDiv= document.getElementById('pickedCoordinates');
  const coordinateDisplay   = document.getElementById('coordinateDisplay');
  const googleMapsLink      = document.getElementById('openInGoogleMaps');
  let isActive = false, clickListener = null;

  activateBtn.addEventListener('click', () => {
    if (!isActive) {
      isActive = true;
      activateBtn.classList.add('active');
      activateBtn.innerHTML = ' Cancelar selección';
      map.getTargetElement().style.cursor = 'crosshair';

      const helpMsg = document.createElement('div');
      helpMsg.id    = 'coordinatePickerHelp';
      helpMsg.className = 'alert alert-info';
      Object.assign(helpMsg.style, {
        position:   'absolute',
        top:        '10px',
        left:       '50%',
        transform:  'translateX(-50%)',
        zIndex:     '1000',
        padding:    '10px',
        borderRadius:'var(--border-radius)',
        backgroundColor:'rgba(52, 152, 219, 0.8)',
        color:      'white'
      });
      helpMsg.innerHTML = '<i class="fas fa-info-circle"></i> Haga clic en el mapa para capturar coordenadas';
      map.getViewport().appendChild(helpMsg);

      clickListener = evt => {
        const [lon, lat] = toLonLat(evt.coordinate).map(n => n.toFixed(6));
        coordinateDisplay.textContent = `Lon: ${lon}, Lat: ${lat}`;
        pickedCoordinatesDiv.style.display = 'block';
        googleMapsLink.href = `https://www.google.com/maps?q=${lat},${lon}`;
        deactivatePicker();
        evt.stopPropagation();
      };

      map.once('click', clickListener);
    } else {
      deactivatePicker();
    }
  });

  function deactivatePicker() {
    isActive = false;
    activateBtn.classList.remove('active');
    activateBtn.innerHTML = 'Capturar coordenadas';
    map.getTargetElement().style.cursor = '';
    map.getViewport().querySelector('#coordinatePickerHelp')?.remove();
    if (clickListener) { map.un('click', clickListener); clickListener = null; }
  }

  document.querySelectorAll('.tab').forEach(tab =>
    tab.addEventListener('click', () => isActive && deactivatePicker())
  );
}
