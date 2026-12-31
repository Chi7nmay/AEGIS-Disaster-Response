import json,math
from shapely.geometry import LineString,Polygon,box
data=json.load(open('nashik.osm.json'))
nodes={e['id']:[round((e['lon']-73.779)*104600),round((20.016-e['lat'])*111200)] for e in data['elements'] if e['type']=='node'}
ids={};points=[];edges=[];layers={k:[] for k in 'bpgwrsht'}
def idx(a):
 if a not in ids:ids[a]=len(points);points.append(nodes[a])
 return ids[a]
bounds=box(-100,-100,2500,1650)
bridges={51736220:1,1019968013:1,116833075:2,51736666:3,229991261:3,51736665:3,742052746:3}
for e in data['elements']:
 if e['type']!='way':continue
 t=e.get('tags',{}); ns=e['nodes']; coords=[nodes[n] for n in ns];h=t.get('highway')
 if len(ns)<2:continue
 if h:
  level='h' if h.split('_')[0] in ['primary','secondary','trunk','tertiary','motorway'] else 'r' if h in ['residential','unclassified','living_street'] else 's'
  layers[level].append(coords)
  if level=='s' and h!='service' or any(t.get(a) in ['private','no'] for a in ['access','motor_vehicle','vehicle','motorcar']) or t.get('service')=='parking_aisle':continue
  way=t.get('oneway','yes' if t.get('junction')=='roundabout' else 'no')
  for a,b in zip(ns,ns[1:]):
   if any(not (-50<x<2450 and -50<y<1610) for x,y in (nodes[a],nodes[b])):continue
   edges.append([idx(a),idx(b),bridges.get(e['id'],0),1 if way in ('yes','1','true') else -1 if way=='-1' else 0])
 elif t.get('waterway') in ('river','stream'):layers['t'].append(coords)
 elif ns[0]==ns[-1] and len(ns)>3:
  k='w' if t.get('natural')=='water' or t.get('water')=='river' else 'b' if 'building' in t else 'g' if t.get('leisure') or t.get('landuse') in ('grass','forest','recreation_ground') else 'p' if t.get('landuse') else None
  if k:
   geo=Polygon(coords).buffer(0).intersection(bounds)
   for part in getattr(geo,'geoms',[geo]):
    if part.area>5: layers[k].append([[round(x),round(y)] for x,y in part.exterior.coords])
print(len(points),len(edges),{k:len(v) for k,v in layers.items()})
json.dump(dict(points=points,edges=edges,layers=layers),open('map.json','w'),separators=(',',':'))
