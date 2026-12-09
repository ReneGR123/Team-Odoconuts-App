// Which region (territory) a spot on the map is inside, or null if it's in none.
// Region boundaries are GeoJSON Polygons or MultiPolygons, the same shapes
// the backend checks when it saves a quest, so both agree on the region.

// is the point inside one ring of points? (counts how many edges a line from it crosses)
function insideRing(lng, lat, ring) {
    let inside = false;

    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];

        const crosses =
            yi > lat !== yj > lat &&
            lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;

        if (crosses) inside = !inside;
    }

    return inside;
}

// first ring is the outline, any others are holes cut out of it
function insidePolygon(lng, lat, rings) {
    if (!insideRing(lng, lat, rings[0])) return false;
    return !rings.slice(1).some((hole) => insideRing(lng, lat, hole));
}

export function findRegion(point, territories) {
    if (!point || !territories) return null;

    const { longitude: lng, latitude: lat } = point;

    return (
        territories.find((territory) => {
            const boundary = territory.boundary;
            if (!boundary) return false;

            if (boundary.type === "Polygon") {
                return insidePolygon(lng, lat, boundary.coordinates);
            }

            if (boundary.type === "MultiPolygon") {
                return boundary.coordinates.some((polygon) =>
                    insidePolygon(lng, lat, polygon)
                );
            }

            return false;
        }) ?? null
    );
}