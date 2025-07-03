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
import WMSCapabilities from 'ol/format/WMSCapabilities';
import RasterSource from 'ol/source/Raster';
import {transformExtent} from 'ol/proj';


const GEOSERVER_PATH = (() => {
  // En dev: proxy de Vite a http://200.7.107.14:8080
  //if (window.location.hostname === 'localhost') {
  //  return '/geoserver';
  //}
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

//console.log(""+extent900913);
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
//console.log("🚀 Capa ortoLayer creada con URL:", ortoLayer.getSource().getTileUrlFunction()?.([10, 500, 300]));

// Configuración de las capas de GeoServer que quieres añadir
const layersConfig = [
  { name: 'Amenaza Avenida Torrencial',                     workspace: 'Manizales', layer: 'amenaza_avt' },
  { name: 'Amenaza Movimientos en Masa',                    workspace: 'Manizales', layer: 'amenaza_mm' },
  { name: 'Amenaza Inundación',                             workspace: 'Manizales', layer: 'amenaza_inund' },
  { name: 'Vulnerabilidad Avenidas Torrenciales',                              workspace: 'Manizales', layer: 'vulnerabilidad_avt' },
  { name: 'Vulnerabilidad Movimientos en Masa',                              workspace: 'Manizales', layer: 'vulnerabilidad_mm' },
  { name: 'Vulnerabilidad Inundación',                             workspace: 'Manizales', layer: 'vulnerabilidad_inund' },
  { name: 'Elementos Geomorfologicos',                      workspace: 'Manizales', layer: 'elementos_geomorfologicos' },
  { name: 'Unidad Construcción',                            workspace: 'Manizales', layer: 'unidadconstruccion' },
  { name: 'Unidad Geológica',                               workspace: 'Manizales', layer: 'unidadgeologica' },
  { name: 'Unidad Geológica Superficial',                   workspace: 'Manizales', layer: 'unidadgeologicasuperficial' },
  { name: 'Unidad Geomorfológica SGC',                      workspace: 'Manizales', layer: 'unidadgeomorfologicasgc' },
  { name: 'Unidades Geológicas Ingeniería',                 workspace: 'Manizales', layer: 'unidadgeologicaingenieria' },
  { name: 'Secciones Transversales de análisis de estabilidad', workspace: 'Manizales', layer: 'seccionestransversalesdeanalisisdeestabilidad' },
  { name: 'Zonas de Recarga',                               workspace: 'Manizales', layer: 'zona_recarga' },
  { name: 'SEV 130325',                                     workspace: 'Manizales', layer: 'sev_130325_v1' },
  { name: 'Linea SEV',                                      workspace: 'Manizales', layer: 'linea_sev_v1' },
  { name: 'Secciones Terraceo',                             workspace: 'Manizales', layer: 'secciones_terraceo' },
  { name: 'Terraceo Final',                                 workspace: 'Manizales', layer: 'terraceo_final' },
  { name: 'Obras',                                          workspace: 'Manizales', layer: 'obras' },
  { name: 'Vias Afectadas AVT INUND',                       workspace: 'Manizales', layer: 'vias_afectadas_avt_inund' },
  { name: 'Vias Afectadas MM',                              workspace: 'Manizales', layer: 'vias_afectadas_mm' },
  { name: 'Ordenamiento Paisajistico',                      workspace: 'Manizales', layer: 'ordenamiento_paisajistico' },
  { name: 'Zona Oportunidades VF',                          workspace: 'Manizales', layer: 'zonif_oportundadesvf' },
  { name: 'Zonificacion Ambiental',                         workspace: 'Manizales', layer: 'zonificacion_ambiental' },
  { name: 'Medio Abiotico',                                 workspace: 'Manizales', layer: 'medio_abiotico' },
  { name: 'Medio Biotico',                                  workspace: 'Manizales', layer: 'medio_biotico' },
  { name: 'Medio Socioeconomico',                           workspace: 'Manizales', layer: 'medio_socioeconomico' },
  { name: 'Riesgo Sin Obras Movimientos en Masa',           workspace: 'Manizales', layer: 'riesgo_sin_obras' },
  { name: 'Riesgo Sin Obras Inundación ',                   workspace: 'Manizales', layer: 'riesgo_sinobras_inund' },
  { name: 'Riesgo Sin Obras Avenida Torrencial',            workspace: 'Manizales', layer: 'riesgo_sinobrasavt' },
  { name: 'Unidad Hidrogeológica',                          workspace: 'Manizales', layer: 'unidadhidrogeologica' },
  { name: 'Riesgo Mitigable Movimientos en Masa',            workspace: 'Manizales', layer: 'riesgo_mitigable' },
  { name: 'Riesgo Mitigable Alternativa 1 Avenida Torrencial', workspace: 'Manizales', layer: 'riesgo_mitigable_alteranitiva_1_avt' },
  { name: 'Riesgo Mitigable Alternativa 1 Inundaciones',    workspace: 'Manizales', layer: 'riesgo_mitigable_alternativa_1_inund' },
  { name: 'Faja Forestal CTM',                              workspace: 'Manizales', layer: 'faja_forestal_ctm' },
  { name: 'Riesgo Final Movimientos en Masa',               workspace: 'Manizales', layer: 'riesgo_final' },

  { name: 'Amenaza Inundacion con Obras',               workspace: 'Manizales', layer: 'amenaza_inund_conobras' },
  { name: 'Obras Hidraulicas Final',               workspace: 'Manizales', layer: 'obras_hidraulicas_final' },
  { name: 'Riesgo Mitigable Alternativa 2 Inundación',               workspace: 'Manizales', layer: 'riesgo_mitigable_alternativa_2_inund' },
  { name: 'Amenaza Avenidas Torrenciales con obras',               workspace: 'Manizales', layer: 'amenaza_avt_conobras' },
  { name: 'Riesgo Mitigable Alternativa 2 Avenidas Torrenciales',               workspace: 'Manizales', layer: 'riesgo_mitigable_alternativa_2_avt' },
  { name: 'RSE_Personas_VUL',               workspace: 'Manizales', layer: 'personas_vul' },
  { name: 'RSE_Edificaciones_VUL',               workspace: 'Manizales', layer: 'edificaciones_vul' },
  { name: 'RSE_Obraslin_VUL',               workspace: 'Manizales', layer: 'obraslineales_vul' },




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
  { name: 'Via',                                  workspace: 'Manizales', layer: 'Viapg' },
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

const layersConfigPDF = [
  { name: 'ALTURA DE LA LÁMINA DE AGUA',                      workspace: 'Manizales', layer: 'ALTURA_DE_LA_LAMINA_DE_AGUA' },
  { name: 'ALTURA DE LA LÁMINA DE FLUJO',                      workspace: 'Manizales', layer: 'ALTURA_DE_LA_LAMINA_DE_FLUJO' },
  { name: 'AMENAZA POR AVENIDAS TORRENCIALES',                      workspace: 'Manizales', layer: 'AMENAZA_POR_AVENIDAS_TORRENCIALES' },
  { name: 'AMENAZA POR INUNDACIÓN Y AVENIDAS TORRENCIALES',                      workspace: 'Manizales', layer: 'AMENAZA_POR_INUNDACION' },
  { name: 'AMENAZA POR INUNDACIÓN',                      workspace: 'Manizales', layer: 'AMENAZA_POR_INUNDACION_Y_AVENIDAS_TORRENCIALES' },
  { name: 'AMENAZA POR MOVIMIENTOS EN MASA',                      workspace: 'Manizales', layer: 'AMENAZA_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'ÁREA DE AFECTACIÓN',                      workspace: 'Manizales', layer: 'AREA_DE_AFECTACION' },
  { name: 'ÁREA DE CONFLICTO',                      workspace: 'Manizales', layer: 'AREA_DE_CONFLICTO' },
  { name: 'ÁREA DE OBRAS PROYECTADAS',                      workspace: 'Manizales', layer: 'AREA_DE_OBRAS_PROYECTADAS' },
  { name: 'ÁREAS CON CONDICION DE RIESGO POR AVENIDAS TORRENCIALES',                      workspace: 'Manizales', layer: 'AREAS_CON_CONDICION_DE_RIESGO_POR_AVENIDAS_TORRENCIALES' },
  { name: 'ÁREAS CON CONDICION DE RIESGO POR INUNDACIÓN',                      workspace: 'Manizales', layer: 'AREAS_CON_CONDICION_DE_RIESGO_POR_INUNDACION' },
  { name: 'ÁREAS CON CONDICIÓN DE RIESGO POR MOVIMIENTOS EN MASA',                      workspace: 'Manizales', layer: 'AREAS_CON_CONDICION_DE_RIESGO_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'ÁREAS DE RECUPERACIÓN Y RESTAURACIÓN',                      workspace: 'Manizales', layer: 'AREAS_DE_RECUPERACION_Y_RESTAURACION' },
  { name: 'ÁREAS VERDES',    workspace: 'Manizales', layer: 'AREAS_VERDES' },
  { name: 'BARRIOS',    workspace: 'Manizales', layer: 'BARRIOS' },
  { name: 'BATIMETRÍA',    workspace: 'Manizales', layer: 'BATIMETRIA' },
  { name: 'CARTOGRAFÍA BASE',    workspace: 'Manizales', layer: 'CARTOGRAFIA_BASE' },
  { name: 'CLASIFICACIÓN HIPSOMÉTRICA - ÁREA DE ESTUDIO',    workspace: 'Manizales', layer: 'CLASIFICACION_HIPSOMETRICA_AREA_DE_ESTUDIO' },
  { name: 'CLASIFICACIÓN HIPSOMÉTRICA',    workspace: 'Manizales', layer: 'CLASIFICACION_HIPSOMETRICA' },
  { name: 'COBERTURAS DE LA TIERRA',    workspace: 'Manizales', layer: 'COBERTURAS_DE_LA_TIERRA' },
  { name: 'COMPONENTES ANTRÓPICOS',    workspace: 'Manizales', layer: 'COMPONENTES_ANTROPICOS' },
  { name: 'COMPONENTES NATURALES',    workspace: 'Manizales', layer: 'COMPONENTES_NATURALES' },
  { name: 'CONECTIVIDAD ECOLÓGICA',    workspace: 'Manizales', layer: 'CONECTIVIDAD_ECOLOGICA' },
  { name: 'DETONANTE SISMO',    workspace: 'Manizales', layer: 'DETONANTE_SISMO' },
  { name: 'DIRECCIÓN DE FLUJO',    workspace: 'Manizales', layer: 'DIRECCION_DE_FLUJO' },
  { name: 'DISEÑO PRELIMINAR DE OBRAS',    workspace: 'Manizales', layer: 'DISENO_PRELIMINAR_DE_OBRAS' },
  { name: 'DISTANCIA A VÍAS',    workspace: 'Manizales', layer: 'DISTANCIA_A_VIAS' },
  { name: 'DISTANCIA DE VIVIENDAS A BOSQUES',    workspace: 'Manizales', layer: 'DISTANCIA_DE_VIVIENDAS_A_BOSQUES' },
  { name: 'DIVISIÓN PREDIAL',    workspace: 'Manizales', layer: 'DIVISION_PREDIAL' },
  { name: 'ELEMENTOS EXPUESTOS',    workspace: 'Manizales', layer: 'ELEMENTOS_EXPUESTOS' },
  { name: 'ELEMENTOS GEOMORFOLÓGICOS',    workspace: 'Manizales', layer: 'ELEMENTOS_GEOMORFOLOGICOS' },
  { name: 'ELEMENTOS Y RASGOS GEOMORFOLÓGICOS',    workspace: 'Manizales', layer: 'ELEMENTOS_Y_RASGOS_GEOMORFOLOGICOS' },
  { name: 'EXPOSICIÓN DE ALUMBRADO PÚBLICO A AVENIDAS TORRENCIALES',    workspace: 'Manizales', layer: 'EXPOSICION_DE_ALUMBRADO_PUBLICO_A_AVENIDAS_TORRENCIALES' },
  { name: 'EXPOSICIÓN DE ALUMBRADO PÚBLICO ANTE MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'EXPOSICION_DE_ALUMBRADO_PUBLICO_ANTE_MOVIMIENTOS_EN_MASA' },
  { name: 'EXPOSICIÓN DE RED ELÉCTRICA A AVENIDAS TORRENCIALES',    workspace: 'Manizales', layer: 'EXPOSICION_DE_RED_ELECTRICA_A_AVENIDAS_TORRENCIALES' },
  { name: 'EXPOSICIÓN DE RED ELÉCTRICA A MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'EXPOSICION_DE_RED_ELECTRICA_A_MOVIMIENTOS_EN_MASA' },
  { name: 'GEOLOGÍA LOCAL',    workspace: 'Manizales', layer: 'GEOLOGIA_LOCAL' },
  { name: 'GEOLOGÍA REGIONAL',    workspace: 'Manizales', layer: 'GEOLOGIA_REGIONAL' },
  { name: 'GEOMORFOLOGÍA REGIONAL',    workspace: 'Manizales', layer: 'GEOMORFOLOGIA_REGIONAL' },
  { name: 'INFRAESTRUCTURA',    workspace: 'Manizales', layer: 'INFRAESTRUCTURA' },
  { name: 'INUNDACIÓN ESCENARIO 2 AÑOS',    workspace: 'Manizales', layer: 'INUNDACION_ESCENARIO_2_ANOS' },
  { name: 'INUNDACIÓN ESCENARIO 100 AÑOS',    workspace: 'Manizales', layer: 'INUNDACION_ESCENARIO_100_ANOS' },
  { name: 'INVENTARIO URBANO',    workspace: 'Manizales', layer: 'INVENTARIO_URBANO' },
  { name: 'LOCALIZACIÓN DE RED ELÉCTRICA',    workspace: 'Manizales', layer: 'LOCALIZACION' },
  { name: 'LOCALIZACIÓN ESTACIONES',    workspace: 'Manizales', layer: 'LOCALIZACION_DE_RED_ELECTRICA' },
  { name: 'LOCALIZACIÓN POSTES DE ALUMBRADO PÚBLICO',    workspace: 'Manizales', layer: 'LOCALIZACION_ESTACIONES' },
  { name: 'LOCALIZACIÓN PUNTOS DE MUESTREO',    workspace: 'Manizales', layer: 'LOCALIZACION_POSTES_DE_ALUMBRADO_PUBLICO' },
  { name: 'LOCALIZACIÓN SEVS',    workspace: 'Manizales', layer: 'LOCALIZACION_PUNTOS_DE_MUESTREO' },
  { name: 'LOCALIZACIÓN',    workspace: 'Manizales', layer: 'LOCALIZACION_SEVS' },
  { name: 'MODELO DE ELEVACIÓN DIGITAL DEL TERRENO',    workspace: 'Manizales', layer: 'MODELO_DE_ELEVACION_DIGITAL_DEL_TERRENO' },
  { name: 'NÚMERO DE FROUDE - AVT',    workspace: 'Manizales', layer: 'NUMERO_DE_FROUDE' },
  { name: 'NÚMERO DE FROUDE',    workspace: 'Manizales', layer: 'NUMERO_DE_FROUDE_AVT' },
  { name: 'OBRAS HIDRÁULICAS',    workspace: 'Manizales', layer: 'OBRAS_HIDRAULICAS' },
  { name: 'ORDENAMIENTO PAISAJÍSTICO',    workspace: 'Manizales', layer: 'ORDENAMIENTO_PAISAJISTICO' },
  { name: 'ORTOFOTO',    workspace: 'Manizales', layer: 'ORTOFOTO' },
  { name: 'ORTOFOTO - DESLIZAMIENTO',    workspace: 'Manizales', layer: 'ORTOFOTO_DESLIZAMIENTO' },  
  { name: 'PAISAJE',    workspace: 'Manizales', layer: 'PAISAJE' },
  { name: 'PENDIENTES DEL TERRENO',    workspace: 'Manizales', layer: 'PENDIENTES_DEL_TERRENO' },
  { name: 'PENDIENTES DEL TERRENO - GRADOS',    workspace: 'Manizales', layer: 'PENDIENTES_DEL_TERRENO_GRADOS' },
  { name: 'PRESIÓN ANTRÓPICA',    workspace: 'Manizales', layer: 'PRESION_ANTROPICA' },
  { name: 'PROCESOS MORFODINÁMICOS',    workspace: 'Manizales', layer: 'PROCESOS_MORFODINAMICOS' },
  { name: 'PROXIMIDAD AL RÍO',    workspace: 'Manizales', layer: 'PROXIMIDAD_AL_RIO' },
  { name: 'PUNTOS DE CONTROL',    workspace: 'Manizales', layer: 'PUNTOS_DE_CONTROL' },
  { name: 'PUNTOS PANORÁMICOS ÁREA DE BOSQUE',    workspace: 'Manizales', layer: 'PUNTOS_PANORAMICOS_AREA_DE_BOSQUE' },
  { name: 'PUNTOS PANORÁMICOS ÁREA DE PROCESO MORFODINÁMICO',    workspace: 'Manizales', layer: 'PUNTOS_PANORAMICOS_AREA_DE_PROCESO_MORFODINAMICO' },
  { name: 'RASGOS MORFODINÁMICOS',    workspace: 'Manizales', layer: 'RASGOS_MORFODINAMICOS' },
  { name: 'RELIEVE RELATIVO',    workspace: 'Manizales', layer: 'RELIEVE_RELATIVO' },
  { name: 'RETIRO AMBIENTAL',    workspace: 'Manizales', layer: 'RETIRO_AMBIENTAL' },
  { name: 'RIESGO FINAL POR MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'RIESGO_FINAL_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'RIESGO MITIGABLE AVT - ALTERNATIVA 1',    workspace: 'Manizales', layer: 'RIESGO_MITIGABLE_AVT_ALTERNATIVA_1' },
  { name: 'RIESGO POR AVENIDAS TORRENCIALES',    workspace: 'Manizales', layer: 'RIESGO_POR_AVENIDAS_TORRENCIALES' },
  { name: 'RIESGO POR INUNDACIÓN',    workspace: 'Manizales', layer: 'RIESGO_POR_INUNDACION' },
  { name: 'RIESGO POR MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'RIESGO_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'SECCIONES TRANSVERSALES DE ANÁLISIS DE ESTABILIDAD',    workspace: 'Manizales', layer: 'SECCIONES_TRANSVERSALES_DE_ANALISIS_DE_ESTABILIDAD' },
  { name: 'SECCIONES TRANSVERSALES DEL RÍO SAN EUGENIO',    workspace: 'Manizales', layer: 'SECCIONES_TRANSVERSALES_DEL_RIO_SAN_EUGENIO' },
  { name: 'SUBCUENCA DEL RÍO SAN EUGENIO',    workspace: 'Manizales', layer: 'SUBCUENCA_DEL_RIO_SAN_EUGENIO' },
  { name: 'SUSCEPTIBILIDAD POR MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'SUSCEPTIBILIDAD_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'TIPOS DE CONSTRUCCIONES',    workspace: 'Manizales', layer: 'TIPOS_DE_CONSTRUCCIONES' },
  { name: 'TIPOS DE ESPACIO PÚBLICO',    workspace: 'Manizales', layer: 'TIPOS_DE_ESPACIO_PUBLICO' },
  { name: 'TIPOS DE PAISAJE',    workspace: 'Manizales', layer: 'TIPOS_DE_PAISAJE' },
  { name: 'TOPOGRAFÍA',    workspace: 'Manizales', layer: 'TOPOGRAFIA' },
  { name: 'UNIDAD DE CONSTRUCCIÓN',    workspace: 'Manizales', layer: 'UNIDAD_DE_CONSTRUCCION' },
  { name: 'UNIDAD HIDROGEOLÓGICA',    workspace: 'Manizales', layer: 'UNIDAD_HIDROGEOLOGICA' },
  { name: 'UNIDADES GEOLÓGICAS INGENIERÍA',    workspace: 'Manizales', layer: 'UNIDADES_GEOLOGICAS_INGENIERIA' },
  { name: 'UNIDADES GEOLÓGICAS SUPERFICIALES',    workspace: 'Manizales', layer: 'UNIDADES_GEOLOGICAS_SUPERFICIALES' },
  { name: 'USO ACTUAL DEL SUELO',    workspace: 'Manizales', layer: 'USO_ACTUAL_DEL_SUELO' },
  { name: 'VALOR VISUAL',    workspace: 'Manizales', layer: 'VALOR_VISUAL' },
  { name: 'VELOCIDAD DE AGUA',    workspace: 'Manizales', layer: 'VELOCIDAD_DE_AGUA' },
  { name: 'VELOCIDAD DE FLUJO',    workspace: 'Manizales', layer: 'VELOCIDAD_DE_FLUJO' },
  { name: 'VULNERABILIDAD',    workspace: 'Manizales', layer: 'VULNERABILIDAD' },
  { name: 'VULNERABILIDAD POR AVENIDAS TORRENCIALES',    workspace: 'Manizales', layer: 'VULNERABILIDAD_POR_AVENIDAS_TORRENCIALES' },
  { name: 'VULNERABILIDAD POR INUNDACIÓN',    workspace: 'Manizales', layer: 'VULNERABILIDAD_POR_INUNDACION' },
  { name: 'VULNERABILIDAD POR MOVIMIENTOS EN MASA',    workspace: 'Manizales', layer: 'VULNERABILIDAD_POR_MOVIMIENTOS_EN_MASA' },
  { name: 'ZONAS DE RECARGA',    workspace: 'Manizales', layer: 'ZONAS_DE_RECARGA' },
  { name: 'ZONIFICACIÓN DE OPORTUNIDADES DE INTERVENCIÓN',    workspace: 'Manizales', layer: 'ZONIFICACION_DE_OPORTUNIDADES_DE_INTERVENCION' }
/*  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
  { name: '',    workspace: 'Manizales', layer: '' },
   */
];

export async function fetchLayerExtent(workspace, layerName) {
  const url = `${GEOSERVER_PATH}/${workspace}/wms?service=WMS&version=1.3.0&request=GetCapabilities`;
  //console.log(`GetCapabilities → ${url}`);

  // 1) Fetch y parse GetCapabilities
  const resp = await fetch(url);
  const xml  = await resp.text();
  const caps = new WMSCapabilities().read(xml);

  // 2) Recorrer recursivamente para hallar la capa
  function findLayer(layers) {
    for (const l of layers) {
      if (l.Name === `${workspace}:${layerName}` || l.Name === layerName) {
        return l;
      }
      if (l.Layer) {
        const nested = Array.isArray(l.Layer) ? l.Layer : [l.Layer];
        const found  = findLayer(nested);
        if (found) return found;
      }
    }
    return null;
  }

  const root   = caps.Capability.Layer.Layer;
  const list   = Array.isArray(root) ? root : [root];
  const target = findLayer(list);

  if (!target) {
    console.warn(`Capa WMS no encontrada: ${workspace}:${layerName}`);
    return null;
  }

  // 3) Buscar BoundingBox en EPSG:9377
  const bboxEntry = Array.isArray(target.BoundingBox)
    ? target.BoundingBox.find(b => (b.crs || b.CRS) === 'EPSG:9377')
    : ((target.BoundingBox.crs || target.BoundingBox.CRS) === 'EPSG:9377'
        ? target.BoundingBox
        : null);

  if (!bboxEntry) {
    console.warn(`Sin BoundingBox EPSG:9377 para ${workspace}:${layerName}`);
    return null;
  }

  // 4) Extraer rawExtent [minx, miny, maxx, maxy]
  const rawExtent = bboxEntry.extent
    ? bboxEntry.extent
    : [
        parseFloat(bboxEntry.minx ?? bboxEntry.minX),  // ← min X
        parseFloat(bboxEntry.miny ?? bboxEntry.minY),  // ← min Y
        parseFloat(bboxEntry.maxx ?? bboxEntry.maxX),  // ← max X
        parseFloat(bboxEntry.maxy ?? bboxEntry.maxY)   // ← max Y
      ];
  const fixedExtent = [rawExtent[1], rawExtent[0], rawExtent[3], rawExtent[2]];
  //console.log(`Raw EPSG:9377 extent for ${workspace}:${layerName} →`, rawExtent);
  //console.log(`Raw EPSG:9377 fix extent for ${workspace}:${layerName} →`, fixedExtent);

  // 5) Transformar a EPSG:3857 para uso en el mapa
  const extent3857 = transformExtent(
    fixedExtent,
    'EPSG:9377',
    'EPSG:3857'
  );

  //console.log(`Transformed extent to EPSG:3857 →`, extent3857);
  return extent3857;
}



async function makePDFTileLayer(cfg) {
  const extent3857 = await fetchLayerExtent(cfg.workspace, cfg.layer);
  if (!extent3857) return null;

  const layer = new TileLayer({
    title:  cfg.name,
    extent: extent3857,
    zIndex: 15,
    visible: false,  // O false, según prefieras
    source: new TileWMS({
      url: `${GEOSERVER_PATH}/${cfg.workspace}/wms`,
      params: {
        LAYERS:      `${cfg.workspace}:${cfg.layer}`,
        FORMAT:      'image/png',
        TRANSPARENT: false,
        TILED:       true       // ⚡ CRÍTICO PARA TESELAS Y RENDIMIENTO
      },
      serverType:  'geoserver',
      crossOrigin: 'anonymous'
    })
  });
  layer.set('isPdf', true); 
  return layer;
}

// Carga todos los PDF tileados:
export function loadPDFTileLayers() {
  return Promise.all(
    layersConfigPDF.map(cfg => makePDFTileLayer(cfg))
  ).then(layers => layers.filter(l => l !== null));
}