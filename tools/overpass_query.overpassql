/*
  Overpass API query used to fetch the OpenStreetMap data behind js/data/campus-geo.js.
  Data (c) OpenStreetMap contributors, ODbL 1.0.  Snapshot used: osm_base 2026-12-21T07:30:51Z.

  Example (any public Overpass instance):
    curl -s --data-urlencode "data@tools/overpass_query.overpassql" \
         https://overpass-api.de/api/interpreter -o /tmp/hkustgz_osm.json
    python3 -I tools/extract_osm.py /tmp/hkustgz_osm.json js/data/campus-geo.js
*/
[out:json][timeout:90];
(
  way(894157108);   /* campus boundary: amenity=university 香港科技大学（广州） */
  nwr["building"](22.8830,113.4710,22.9000,113.4870);
  nwr["building:part"](22.8830,113.4710,22.9000,113.4870);
  way["highway"](22.8830,113.4710,22.9000,113.4870);
  nwr["natural"](22.8830,113.4710,22.9000,113.4870);
  nwr["water"](22.8830,113.4710,22.9000,113.4870);
  nwr["waterway"](22.8830,113.4710,22.9000,113.4870);
  nwr["leisure"](22.8830,113.4710,22.9000,113.4870);
  nwr["landuse"](22.8830,113.4710,22.9000,113.4870);
  nwr["amenity"](22.8830,113.4710,22.9000,113.4870);
  nwr["man_made"](22.8830,113.4710,22.9000,113.4870);
  nwr["railway"](22.8830,113.4710,22.9000,113.4870);
  nwr["barrier"](22.8830,113.4710,22.9000,113.4870);
  nwr["entrance"](22.8830,113.4710,22.9000,113.4870);
  nwr["name"](22.8830,113.4710,22.9000,113.4870);
);
out body;
>;
out skel qt;
