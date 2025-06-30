// js/config.js

import proj4 from 'proj4';
import { register } from 'ol/proj/proj4';
import { get as getProjection, addProjection } from 'ol/proj';

// Definir la proyección EPSG:9377 y su extensión
proj4.defs(
  'EPSG:9377',
  '+proj=tmerc +lat_0=4 +lon_0=-73 +k=0.9992 +x_0=5000000 +y_0=2000000 +ellps=GRS80 +units=m +no_defs'
);
register(proj4);

export const projection9377 = getProjection('EPSG:9377');
const bbox9377 = [4708283.99, 2097022.20, 4709122.99, 2097793.70];
projection9377.setExtent(bbox9377);
addProjection(projection9377);

// Transformar el BBOX a EPSG:3857 (por si quieres limitar la vista o usarlo en algo)
import { transformExtent } from 'ol/proj';
export const bbox3857 = transformExtent(bbox9377, 'EPSG:9377', 'EPSG:3857');


export const API_BASE = 'https://geoserver.ctglobal.com.co';


export const GEOSERVER_PATH = window.location.hostname === 'localhost'
  ? '/geoserver'
  : 'https://geoserver.ctglobal.com.co/geoserver';
