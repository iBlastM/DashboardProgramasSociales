import xml.etree.ElementTree as ET
import json, os

kml_path = r'D:\Metrix\DashboardProgramasSociales\data\INDICE DE REZAGO SOCIAL.kml'
output_path = r'D:\Metrix\DashboardProgramasSociales\GeoJsons\REZAGO_SOCIAL.geojson'

ns = {'kml': 'http://www.opengis.net/kml/2.2'}

def parse_coords(coord_text):
    coords = []
    for part in coord_text.strip().split():
        lon, lat, *_ = part.split(',')
        coords.append([float(lon), float(lat)])
    return coords

tree = ET.parse(kml_path)
root = tree.getroot()

features = []
for placemark in root.findall('.//kml:Placemark', ns):
    name_el = placemark.find('kml:name', ns)
    name = name_el.text if name_el is not None else ''
    
    # Extraer ExtendedData
    props = {}
    ext = placemark.find('.//kml:ExtendedData', ns)
    if ext is not None:
        for sd in ext.findall('.//kml:SimpleData', ns):
            key = sd.get('name')
            val = sd.text
            props[key] = val
    
    # Extraer geometría
    geom = None
    poly = placemark.find('.//kml:Polygon', ns)
    if poly is not None:
        outer = poly.find('.//kml:outerBoundaryIs/kml:LinearRing/kml:coordinates', ns)
        if outer is not None:
            coords = parse_coords(outer.text)
            geom = {'type': 'Polygon', 'coordinates': [coords]}
    
    if geom:
        features.append({
            'type': 'Feature',
            'properties': props,
            'geometry': geom
        })

geojson = {'type': 'FeatureCollection', 'features': features}

with open(output_path, 'w', encoding='utf-8') as f:
    json.dump(geojson, f, ensure_ascii=False)

print('Convertido:', output_path)
print('Features:', len(features))
print('Valores REZ_SOC unicos:')
rez_vals = set()
for f in features:
    rez_vals.add(f['properties'].get('REZ_SOC', 'SIN'))
for v in sorted(rez_vals):
    print(' ', v)
print('Ejemplo props:', features[0]['properties'])
