#!/usr/bin/env python3
"""
Convert an Overpass API JSON export (see tools/overpass_query.overpassql) into
js/data/campus-geo.js, the geometry used by the 3D campus map.

    python3 -I tools/extract_osm.py path/to/overpass.json js/data/campus-geo.js

Output coordinates are local metres on a simple equirectangular projection
around ORIGIN: x = east, y = north. Rings are de-duplicated, simplified
(Douglas-Peucker), outer rings counter-clockwise and holes clockwise.

Input data (c) OpenStreetMap contributors, ODbL 1.0.
The generated file is therefore a derivative database under ODbL 1.0.
"""
import json
import math
import sys

ORIGIN_LON, ORIGIN_LAT = 113.4776, 22.8914
# Length of one degree at latitude ~22.89 N (WGS84 series expansion).
M_PER_DEG_LON = 102604.2
M_PER_DEG_LAT = 110742.5
CAMPUS_WAY = 894157108          # amenity=university, 香港科技大学（广州）
REGION = (-1500.0, -1500.0, 1800.0, 1700.0)  # xmin, ymin, xmax, ymax for context data


def proj(lon, lat):
    return ((lon - ORIGIN_LON) * M_PER_DEG_LON, (lat - ORIGIN_LAT) * M_PER_DEG_LAT)


def signed_area(ring):
    a = 0.0
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % n]
        a += x1 * y2 - x2 * y1
    return a / 2.0


def centroid(ring):
    a = signed_area(ring)
    if abs(a) < 1e-9:
        return (sum(p[0] for p in ring) / len(ring), sum(p[1] for p in ring) / len(ring))
    cx = cy = 0.0
    n = len(ring)
    for i in range(n):
        x1, y1 = ring[i]
        x2, y2 = ring[(i + 1) % n]
        f = x1 * y2 - x2 * y1
        cx += (x1 + x2) * f
        cy += (y1 + y2) * f
    return (cx / (6 * a), cy / (6 * a))


def point_in_ring(x, y, ring):
    inside = False
    n = len(ring)
    j = n - 1
    for i in range(n):
        xi, yi = ring[i]
        xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / ((yj - yi) or 1e-12) + xi:
            inside = not inside
        j = i
    return inside


def _dp(points, tol):
    if len(points) < 3:
        return list(points)
    (x1, y1), (x2, y2) = points[0], points[-1]
    dx, dy = x2 - x1, y2 - y1
    norm = math.hypot(dx, dy)
    best_i, best_d = 0, -1.0
    for i in range(1, len(points) - 1):
        px, py = points[i]
        if norm < 1e-9:
            d = math.hypot(px - x1, py - y1)
        else:
            d = abs(dy * px - dx * py + x2 * y1 - y2 * x1) / norm
        if d > best_d:
            best_i, best_d = i, d
    if best_d <= tol:
        return [points[0], points[-1]]
    left = _dp(points[: best_i + 1], tol)
    right = _dp(points[best_i:], tol)
    return left[:-1] + right


def simplify_line(points, tol):
    return _dp(points, tol) if tol > 0 else list(points)


def simplify_ring(ring, tol):
    if tol <= 0 or len(ring) < 5:
        return list(ring)
    # split the ring at the vertex farthest from vertex 0 and simplify both chains
    far = max(range(len(ring)), key=lambda i: (ring[i][0] - ring[0][0]) ** 2 + (ring[i][1] - ring[0][1]) ** 2)
    a = _dp(ring[: far + 1], tol)
    b = _dp(ring[far:] + [ring[0]], tol)
    out = a[:-1] + b[:-1]
    return out if len(out) >= 3 else list(ring)


def clean_ring(pts):
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > 0.05:
            out.append(p)
    if len(out) > 1 and math.hypot(out[0][0] - out[-1][0], out[0][1] - out[-1][1]) <= 0.05:
        out.pop()
    return out


def orient(ring, ccw=True):
    a = signed_area(ring)
    if (a > 0) != ccw:
        ring = ring[::-1]
    return ring


def clip_ring(ring, rect):
    """Sutherland-Hodgman clip of a (possibly concave) ring to an axis-aligned rectangle."""
    xmin, ymin, xmax, ymax = rect
    edges = [
        (lambda p: p[0] >= xmin, lambda a, b: _ix(a, b, x=xmin)),
        (lambda p: p[0] <= xmax, lambda a, b: _ix(a, b, x=xmax)),
        (lambda p: p[1] >= ymin, lambda a, b: _ix(a, b, y=ymin)),
        (lambda p: p[1] <= ymax, lambda a, b: _ix(a, b, y=ymax)),
    ]
    out = list(ring)
    for inside, inter in edges:
        if not out:
            break
        src, out = out, []
        prev = src[-1]
        for cur in src:
            if inside(cur):
                if not inside(prev):
                    out.append(inter(prev, cur))
                out.append(cur)
            elif inside(prev):
                out.append(inter(prev, cur))
            prev = cur
    return out


def _ix(a, b, x=None, y=None):
    (x1, y1), (x2, y2) = a, b
    if x is not None:
        t = (x - x1) / ((x2 - x1) or 1e-12)
        return (x, y1 + t * (y2 - y1))
    t = (y - y1) / ((y2 - y1) or 1e-12)
    return (x1 + t * (x2 - x1), y)


def in_rect(p, rect, pad=0.0):
    return rect[0] - pad <= p[0] <= rect[2] + pad and rect[1] - pad <= p[1] <= rect[3] + pad


def clip_line(line, rect):
    """Keep runs of a polyline that touch the rectangle (segments with an endpoint inside)."""
    runs, cur = [], []
    for i, p in enumerate(line):
        inside = in_rect(p, rect)
        prev_inside = i > 0 and in_rect(line[i - 1], rect)
        if inside or prev_inside:
            if not cur and i > 0:
                cur.append(line[i - 1])
            cur.append(p)
        else:
            if len(cur) >= 2:
                runs.append(cur)
            cur = []
    if len(cur) >= 2:
        runs.append(cur)
    return runs


def r1(v):
    return round(v, 1)


def ring_out(ring):
    return [[r1(x), r1(y)] for x, y in ring]


def join_rings(way_node_lists):
    """Join open member ways of a multipolygon into closed rings (by node ids)."""
    segs = [list(w) for w in way_node_lists if len(w) >= 2]
    rings = []
    while segs:
        ring = segs.pop(0)
        changed = True
        while ring[0] != ring[-1] and changed:
            changed = False
            for i, s in enumerate(segs):
                if s[0] == ring[-1]:
                    ring += s[1:]
                elif s[-1] == ring[-1]:
                    ring += s[::-1][1:]
                elif s[-1] == ring[0]:
                    ring = s[:-1] + ring
                elif s[0] == ring[0]:
                    ring = s[::-1][:-1] + ring
                else:
                    continue
                segs.pop(i)
                changed = True
                break
        if ring[0] == ring[-1]:
            rings.append(ring)
    return rings


KEEP_TAGS = {
    "name", "name:en", "name:zh", "ref", "building", "building:part", "building:levels",
    "building:min_level", "height", "min_height", "roof:shape", "amenity", "leisure", "sport",
    "highway", "service", "bridge", "tunnel", "layer", "oneway", "lanes", "width", "waterway",
    "natural", "water", "landuse", "railway", "entrance", "barrier", "access", "tourism",
    "artwork_type", "cuisine", "brand", "healthcare", "parking", "public_transport", "area",
    "operator", "construction",
}


def keep(tags):
    return {k: v for k, v in (tags or {}).items() if k in KEEP_TAGS}


def main(src, dst):
    data = json.load(open(src, encoding="utf-8"))
    nodes, ways, rels = {}, {}, {}
    for e in data["elements"]:
        table = {"node": nodes, "way": ways, "relation": rels}[e["type"]]
        if e["id"] in table and "tags" in table[e["id"]]:
            continue
        table[e["id"]] = e

    def way_pts(w):
        return [proj(nodes[n]["lon"], nodes[n]["lat"]) for n in w["nodes"] if n in nodes]

    campus = clean_ring(way_pts(ways[CAMPUS_WAY]))
    campus = orient(campus, True)

    def in_campus(p):
        return point_in_ring(p[0], p[1], campus)

    out = {
        "origin": {"lon": ORIGIN_LON, "lat": ORIGIN_LAT, "mPerDegLon": M_PER_DEG_LON, "mPerDegLat": M_PER_DEG_LAT},
        "osmTimestamp": data.get("osm3s", {}).get("timestamp_osm_base"),
        "campus": ring_out(simplify_ring(campus, 0.5)),
        "buildings": [], "context": [], "areas": [], "water": [], "waterways": [],
        "roads": [], "rail": [], "pois": [],
    }

    # ---------------- polygons (ways + multipolygon relations) ----------------
    polys = []  # (id, type, tags, outer_rings, inner_rings)
    used_in_rel = set()
    for rid, r in rels.items():
        t = r.get("tags", {})
        if t.get("type") != "multipolygon":
            continue
        outers = [ways[m["ref"]]["nodes"] for m in r["members"] if m["type"] == "way" and m["role"] == "outer" and m["ref"] in ways]
        inners = [ways[m["ref"]]["nodes"] for m in r["members"] if m["type"] == "way" and m["role"] == "inner" and m["ref"] in ways]
        for m in r["members"]:
            if m["type"] == "way":
                used_in_rel.add(m["ref"])
        o_rings = [clean_ring([proj(nodes[n]["lon"], nodes[n]["lat"]) for n in ring if n in nodes]) for ring in join_rings(outers)]
        i_rings = [clean_ring([proj(nodes[n]["lon"], nodes[n]["lat"]) for n in ring if n in nodes]) for ring in join_rings(inners)]
        polys.append((rid, "relation", t, [o for o in o_rings if len(o) >= 3], [i for i in i_rings if len(i) >= 3]))
    for wid, w in ways.items():
        t = w.get("tags")
        if not t or wid == CAMPUS_WAY or len(w["nodes"]) < 4 or w["nodes"][0] != w["nodes"][-1]:
            continue
        if wid in used_in_rel and not any(k in t for k in ("building", "building:part", "leisure", "barrier")):
            continue  # untagged-ish member of a relation, handled above
        polys.append((wid, "way", t, [clean_ring(way_pts(w))], []))

    building_recs = {}
    parts = []
    for pid, ptype, t, outers, inners in polys:
        if not outers:
            continue
        is_building = "building" in t and t.get("building") != "no"
        is_part = "building:part" in t and not is_building
        if not (is_building or is_part):
            continue
        for oi, outer in enumerate(outers):
            c = centroid(outer)
            holes = [h for h in inners if point_in_ring(h[0][0], h[0][1], outer)]
            rec = {
                "id": pid if oi == 0 else f"{pid}_{oi}",
                "osm": f"{ptype}/{pid}",
                "tags": keep(t),
                "outer": ring_out(orient(simplify_ring(outer, 0.25), True)),
                "holes": [ring_out(orient(simplify_ring(h, 0.25), False)) for h in holes],
                "c": [r1(c[0]), r1(c[1])],
                "area": round(abs(signed_area(outer)) - sum(abs(signed_area(h)) for h in holes)),
            }
            if is_part:
                parts.append((rec, c))
            elif in_campus(c):
                building_recs[rec["id"]] = (rec, outer)
            elif in_rect(c, REGION):
                rec.pop("holes") if not rec["holes"] else None
                out["context"].append(rec)
    for rec, c in parts:
        parent = None
        for bid, (b, outer) in building_recs.items():
            if point_in_ring(c[0], c[1], outer):
                parent = b
                break
        if parent is not None:
            parent.setdefault("parts", []).append({k: rec[k] for k in ("id", "tags", "outer", "area")})
        elif in_campus(c):
            rec["tags"]["building"] = rec["tags"].get("building", "yes")
            building_recs[rec["id"]] = (rec, None)
    out["buildings"] = [b for b, _ in building_recs.values()]
    out["buildings"].sort(key=lambda b: (b["c"][0], b["c"][1]))

    # ---------------- other areas ----------------
    for pid, ptype, t, outers, inners in polys:
        if "building" in t or "building:part" in t:
            continue
        kind = None
        if t.get("natural") == "water" or "water" in t:
            kind = "water"
        elif t.get("leisure") in ("pitch", "track", "garden", "park", "sports_centre", "playground", "stadium"):
            kind = t["leisure"]
        elif t.get("landuse") in ("grass", "meadow", "village_green", "recreation_ground", "forest", "farmland",
                                  "orchard", "residential", "commercial", "construction", "industrial", "retail"):
            kind = t["landuse"]
        elif t.get("amenity") in ("parking", "kindergarten", "school"):
            kind = t["amenity"]
        elif t.get("highway") == "pedestrian" or t.get("area") == "yes" and "highway" in t:
            kind = "pedestrian"
        elif t.get("barrier") == "roof":
            kind = "roof"
        elif t.get("barrier") == "wall":
            kind = "wall"
        elif t.get("place") == "island":
            kind = "island"
        if not kind:
            continue
        tol = 0.25 if kind in ("pitch", "track", "pedestrian", "roof", "wall") else 1.0
        for outer in outers:
            if not any(in_rect(p, REGION) for p in outer):
                continue
            o = clip_ring(outer, REGION) if not all(in_rect(p, REGION) for p in outer) else outer
            o = clean_ring(o)
            if len(o) < 3:
                continue
            holes = []
            for h in inners:
                if point_in_ring(h[0][0], h[0][1], outer):
                    hc = clean_ring(clip_ring(h, REGION))
                    if len(hc) >= 3:
                        holes.append(ring_out(orient(simplify_ring(hc, tol), False)))
            rec = {"id": pid, "kind": kind, "outer": ring_out(orient(simplify_ring(o, tol), True))}
            if holes:
                rec["holes"] = holes
            for k in ("name", "sport", "name:en"):
                if k in t:
                    rec[k.replace(":", "_")] = t[k]
            c = centroid(o)
            rec["inCampus"] = in_campus(c)
            if kind == "water":
                out["water"].append(rec)
            else:
                out["areas"].append(rec)

    # ---------------- lines: roads, waterways, rail ----------------
    for wid, w in ways.items():
        t = w.get("tags") or {}
        pts = way_pts(w)
        if len(pts) < 2:
            continue
        closed = w["nodes"][0] == w["nodes"][-1]
        if "highway" in t and not (closed and (t.get("area") == "yes" or t.get("highway") == "pedestrian" and closed)):
            for run in clip_line(pts, REGION):
                rec = {"id": wid, "hw": t["highway"], "line": [[r1(x), r1(y)] for x, y in simplify_line(run, 0.4)]}
                for k in ("name", "bridge", "tunnel", "layer", "oneway", "service", "lanes", "width", "access"):
                    if k in t:
                        rec[k] = t[k]
                mid = run[len(run) // 2]
                rec["inCampus"] = in_campus(mid) or in_campus(run[0]) or in_campus(run[-1])
                out["roads"].append(rec)
        elif "waterway" in t:
            for run in clip_line(pts, REGION):
                rec = {"id": wid, "kind": t["waterway"], "line": [[r1(x), r1(y)] for x, y in simplify_line(run, 1.0)]}
                if "name" in t:
                    rec["name"] = t["name"]
                if "name:en" in t:
                    rec["name_en"] = t["name:en"]
                out["waterways"].append(rec)
        elif "railway" in t:
            for run in clip_line(pts, REGION):
                rec = {"id": wid, "kind": t["railway"], "line": [[r1(x), r1(y)] for x, y in simplify_line(run, 0.5)]}
                for k in ("name", "bridge", "tunnel", "layer"):
                    if k in t:
                        rec[k] = t[k]
                out["rail"].append(rec)

    # ---------------- points of interest ----------------
    bldg_lookup = [(b["id"], b["outer"]) for b in out["buildings"]]
    for nid, n in nodes.items():
        t = n.get("tags")
        if not t:
            continue
        p = proj(n["lon"], n["lat"])
        transport = t.get("highway") == "bus_stop" or t.get("railway") in ("station", "subway_entrance", "stop") \
            or t.get("public_transport") in ("station", "stop_position", "platform")
        if not (in_campus(p) or (transport and in_rect(p, (-900, -900, 900, 600)))):
            continue
        rec = {"id": nid, "x": r1(p[0]), "y": r1(p[1]), "tags": keep(t), "inCampus": in_campus(p)}
        for bid, ring in bldg_lookup:
            if point_in_ring(p[0], p[1], ring):
                rec["inBuilding"] = bid
                break
        out["pois"].append(rec)

    js = (
        "// AUTO-GENERATED by tools/extract_osm.py - do not edit by hand.\n"
        "// Geometry derived from OpenStreetMap data (c) OpenStreetMap contributors, ODbL 1.0\n"
        "// https://www.openstreetmap.org/copyright . This file is a derivative database under ODbL 1.0.\n"
        "// Coordinates: metres, x = east, y = north, relative to GEO.origin.\n"
        "export const GEO = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    )
    open(dst, "w", encoding="utf-8").write(js)
    print(f"wrote {dst}: {len(js) / 1024:.0f} KiB; buildings={len(out['buildings'])} context={len(out['context'])} "
          f"areas={len(out['areas'])} water={len(out['water'])} roads={len(out['roads'])} rail={len(out['rail'])} "
          f"pois={len(out['pois'])}")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    main(sys.argv[1], sys.argv[2])
