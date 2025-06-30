// js/layers.js

import TileLayer      from 'ol/layer/Tile';
import XYZ            from 'ol/source/XYZ';
import TileWMS        from 'ol/source/TileWMS';
import WMTS           from 'ol/source/WMTS';
import WMTSTileGrid   from 'ol/tilegrid/WMTS';
import {fromLonLat} from 'ol/proj';
import {createXYZ as createTileGrid} from 'ol/tilegrid';
import ImageLayer   from 'ol/layer/Image';
import ImageWMS     from 'ol/source/ImageWMS';
import RasterSource from 'ol/source/Raster';
import {transformExtent} from 'ol/proj';


const GEOSERVER_PATH = (() => {
  // En dev: proxy de Vite a http://200.7.107.14:8080
  if (window.location.hostname === 'localhost') {
    return '/geoserver';
  }
  // En prod: usa tu subdominio seguro
  return 'https://geoserver.ctglobal.com.co/geoserver';
})();

// Capa base ESRI
export const baseLayer = new TileLayer({
  title: 'Satélite (Esri)',
  type: 'base',
  visible: true,
  zIndex: 1,
  source: new XYZ({
      url: 'https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      maxZoom: 19,
      attributions: 'Esri, Maxar, Earthstar Geographics, and the GIS User Community',
      crossOrigin: 'anonymous'
    }),
});

// tu EX_GeographicBoundingBox en grados:
const bbox9377_orto = [
  -75.62954692372138,  // min lon
  4.873749379448072,   // min lat
  -75.62525897830467,  // max lon
  4.880642625019303    // max lat
];

// reproyectas a WebMercator (EPSG:3857):
const extent900913 = transformExtent(
  bbox9377_orto,
  'EPSG:9377',
  'EPSG:3857'
);

console.log(""+extent900913);
// [ MIN_X, MIN_Y, MAX_X, MAX_Y ] en metros

export const ortoTileGrid = createTileGrid({
  extent: [
    -20037508.342789244, -20037508.342789244,
     20037508.342789244,  20037508.342789244
  ],
  //maxZoom: 19,    // hasta el zoom máximo que seediaste
  tileSize: 256,
  // obligamos el origen inferior-izquierdo:
  origin: [
    -20037508.342789244,
    -20037508.342789244
  ]
});

// 2) La capa XYZ apuntando al TMS de GeoWebCache
export const ortoLayer = new TileLayer({
  title:   'Orto 202502271',
  zIndex:  5,
  //preload: 18,
  visible: false,
  source: new XYZ({
    crossOrigin: 'anonymous',
    
    tileUrlFunction: (tileCoord) => {
      if (!tileCoord) return '';
      const [z, x, y] = tileCoord;
      // número total de filas globales a este zoom
      const n = 1 << z;
      // fila TMS = (total filas - 1) - fila XYZ
      const tmsRow = n - y - 1;
      return `${GEOSERVER_PATH}/gwc/service/tms/1.0.0/Manizales:Orto_202502271@EPSG:900913@png/${z}/${x}/${tmsRow}.png`;
    }
  })
});

// Configuración de las capas de GeoServer que quieres añadir
const layersConfig = [
  { name: 'Amenaza Avenida Torrencial',                     workspace: 'Manizales', layer: 'amenaza_avt' },
  { name: 'Amenaza Movimientos en Masa',                    workspace: 'Manizales', layer: 'amenaza_inund' },
  { name: 'Amenaza Inundación',                             workspace: 'Manizales', layer: 'amenaza_mm' },
  { name: 'Vulnerabilidad at',                              workspace: 'Manizales', layer: 'vulnerabilidad_avt' },
  { name: 'Vulnerabilidad mm',                              workspace: 'Manizales', layer: 'vulnerabilidad_inund' },
  { name: 'Vulnerabilidad inu',                             workspace: 'Manizales', layer: 'vulnerabilidad_mm' },
  { name: 'Elementos Geomorfologicos',                      workspace: 'Manizales', layer: 'elementos_geomorfologicos' },
  { name: 'Unidad Construcción',                            workspace: 'Manizales', layer: 'unidadconstruccion' },
  { name: 'Unidad Geológica',                               workspace: 'Manizales', layer: 'unidadgeologica' },
  { name: 'Unidad Geológica Superficial',                   workspace: 'Manizales', layer: 'unidadgeologicasuperficial' },
  { name: 'Unidad Geomorfológica SGC',                      workspace: 'Manizales', layer: 'unidadgeomorfologicasgc' },
  { name: 'Unidad Hidrogeológica',                          workspace: 'Manizales', layer: 'unidadhidrogeologica' },
  { name: 'Unidad Paisaje',                                 workspace: 'Manizales', layer: 'unidadpaisaje' },
  { name: 'Cobertura de Tierra',                            workspace: 'Manizales', layer: 'coberturastierra' },
  { name: 'Cuenca Hidrográfica',                            workspace: 'Manizales', layer: 'cuencahidrografica' },
  { name: 'Elementos Expuestos',                            workspace: 'Manizales', layer: 'elementosexpuestos' },
  { name: 'Estructura de Falla Lineal M',                   workspace: 'Manizales', layer: 'estructurafallalineam' },
  { name: 'Pendiente',                                      workspace: 'Manizales', layer: 'pendiente' },
  { name: 'Pendiente (grados)',                             workspace: 'Manizales', layer: 'pendientegrados' },  
  { name: 'Relieve Relativo',                               workspace: 'Manizales', layer: 'relieverelativo' },
  { name: 'Secciones Transversales',                        workspace: 'Manizales', layer: 'seccionestransversales' },
  { name: 'Sondeo Eléctrico Vertical',                      workspace: 'Manizales', layer: 'sondeoelectricovertical' },
];

const layersConfigCB = [
  { name: 'AMENAZA POR AVENIDAS TORRENCIALES',    workspace: 'Manizales', layer: 'AMENAZA POR AVENIDAS TORRENCIALES' },
  { name: 'Área de estudio',                      workspace: 'Manizales', layer: 'areaestudio' },
  { name: 'Predios',                              workspace: 'Manizales', layer: 'predios' },
  { name: 'Construcciones',                       workspace: 'Manizales', layer: 'constr_r' },
  { name: 'Poste',                                workspace: 'Manizales', layer: 'pdistr' },
  { name: 'Tapa de servicios públicos',           workspace: 'Manizales', layer: 'tspubl' },
  { name: 'Cerca',                                workspace: 'Manizales', layer: 'cerca' },
  { name: 'Curva de nivel',                       workspace: 'Manizales', layer: 'cnivel ' },
  { name: 'Drenaje sencillo',                     workspace: 'Manizales', layer: 'drenaj_l' },
  { name: 'Limite via',                           workspace: 'Manizales', layer: 'lvia ' },
  { name: 'Muro',                                 workspace: 'Manizales', layer: 'muro' },
  { name: 'Puente',                               workspace: 'Manizales', layer: 'puente_l' },
  { name: 'Red de alta tension',                  workspace: 'Manizales', layer: 'ratens' },
  { name: 'Anden',                                workspace: 'Manizales', layer: 'anden' },
  { name: 'Nombre Barrios',                       workspace: 'Manizales', layer: 'barrios' },  
  { name: 'Drenaje doble',                        workspace: 'Manizales', layer: 'drenaj_r' },
  { name: 'Via',                                  workspace: 'Manizales', layer: 'via_pg' },
  { name: 'Zona dura',                            workspace: 'Manizales', layer: 'zdura' },
  
];

export const additionalLayersCB = layersConfigCB.map(({ name, workspace, layer }) => {
  
  const wms = new TileLayer({
    title:   name,
    visible: false,
    zIndex:  5,
    source: new TileWMS({
      url:       `${GEOSERVER_PATH}/${workspace}/wms`,
      params: {
        LAYERS:      `${workspace}:${layer}`,
        FORMAT:      'image/png',
        TRANSPARENT: false,
        TILED:       true,
      },
      serverType:  'geoserver',
      crossOrigin: 'anonymous',
    }),
  });
  wms.set('workspace', workspace);
  wms.set('layerName',  layer);
  return wms;
});

const layersConfigMM = [
  { name: 'Ortomosaico MM El Triunfo', workspace: 'Manizales', layer: 'Ortomosaico_MM_ElTriunfo' },
];

export const additionalLayers = layersConfig.map(({ name, workspace, layer }) => {
  
  const wms = new TileLayer({
    title:   name,
    visible: false,
    zIndex:  5,
    source: new TileWMS({
      url:       `${GEOSERVER_PATH}/${workspace}/wms`,
      params: {
        LAYERS:      `${workspace}:${layer}`,
        FORMAT:      'image/png',
        TRANSPARENT: true,
        TILED:       true,
      },
      serverType:  'geoserver',
      crossOrigin: 'anonymous',
    }),
  });
  wms.set('workspace', workspace);
  wms.set('layerName',  layer);
  return wms;
});

export const ortoMM = layersConfigMM.map(({ name, workspace, layer }) => {
  
  const wms = new TileLayer({
    title:   name,
    visible: false,
    zIndex:  5,
    source: new TileWMS({
      url:       `${GEOSERVER_PATH}/${workspace}/wms`,
      params: {
        LAYERS:      `${workspace}:${layer}`,
        FORMAT:      'image/png',
        TRANSPARENT: true,
        TILED:       true,
      },
      serverType:  'geoserver',
      crossOrigin: 'anonymous',
    }),
  });
  wms.set('workspace', workspace);
  wms.set('layerName',  layer);
  return wms;
});

export const igacOrtoLayer = new TileLayer({
  title:     'Orto Santa Rosa de Cabal',
  className: 'igac-layer',    // ← esta es la clase que usaremos en CSS
  visible:   true,
  zIndex:    6,
  source: new TileWMS({
    url: 'https://mapas2.igac.gov.co/image/services/orto/orto66682santarosadecabal/' +
         'ImageServer/WMSServer',
    params: {
      LAYERS:      'orto66682santarosadecabal',
      FORMAT:      'image/png',
      TRANSPARENT: true,
      CRS:         'EPSG:3857',
      TILED:       true
    },
    serverType:  'geoserver',
    crossOrigin: 'anonymous',
    preload:     2
  })
});