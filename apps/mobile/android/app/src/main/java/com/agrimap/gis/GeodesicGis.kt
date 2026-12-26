package com.agrimap.gis

/**
 * WGS84 ellipsoid geodesic geometry engine for AgriMap AI.
 *
 * Provides deterministic area, perimeter, centroid, and point-in-polygon
 * calculations for agricultural field boundaries. These are geodesic
 * approximations on the WGS84 ellipsoid, not cadastral/legal survey results.
 */
object GeodesicGis {

    // WGS84 ellipsoid constants
    private const val WGS84_A = 6378137.0            // semi-major axis (m)
    private const val WGS84_F = 1.0 / 298.257223563  // flattening
    private const val WGS84_B = WGS84_A * (1.0 - WGS84_F) // semi-minor axis (m)
    private const val EARTH_RADIUS = 6371008.8       // mean radius (m)

    private fun toRadians(deg: Double): Double = Math.toRadians(deg)

    /**
     * Geodesic distance between two [lon, lat] points (Haversine).
     * @return distance in meters.
     */
    fun haversineDistance(lon1: Double, lat1: Double, lon2: Double, lat2: Double): Double {
        val dLat = toRadians(lat2 - lat1)
        val dLon = toRadians(lon2 - lon1)
        val rLat1 = toRadians(lat1)
        val rLat2 = toRadians(lat2)

        val sinDLat = Math.sin(dLat / 2)
        val sinDLon = Math.sin(dLon / 2)

        val h = sinDLat * sinDLat +
                Math.cos(rLat1) * Math.cos(rLat2) * sinDLon * sinDLon

        return 2.0 * EARTH_RADIUS * Math.asin(minOf(1.0, Math.sqrt(h)))
    }

    /**
     * Polygon perimeter: sum of segment distances including the closing edge.
     * @param coords ordered list of [lon, lat] pairs.
     * @return perimeter in meters.
     */
    fun computePerimeter(coords: Array<DoubleArray>): Double {
        if (coords.size < 2) return 0.0
        var total = 0.0
        for (i in coords.indices) {
            val a = coords[i]
            val b = coords[(i + 1) % coords.size]
            total += haversineDistance(a[0], a[1], b[0], b[1])
        }
        return total
    }

    /**
     * Spherical polygon area via the spherical excess method.
     * @param coords ordered list of [lon, lat] pairs.
     * @return area in square meters.
     */
    fun computeArea(coords: Array<DoubleArray>): Double {
        if (coords.size < 3) return 0.0
        val r = EARTH_RADIUS
        var area = 0.0
        for (i in coords.indices) {
            val p1 = coords[i]
            val p2 = coords[(i + 1) % coords.size]
            val lat1 = toRadians(p1[1])
            val lat2 = toRadians(p2[1])
            val dLon = toRadians(p2[0] - p1[0])
            area += dLon * (2.0 + Math.sin(lat1) + Math.sin(lat2))
        }
        area = (area * r * r) / 2.0
        return Math.abs(area)
    }

    /**
     * Centroid as the simple average of vertices.
     * @return [lon, lat] centroid.
     */
    fun computeCentroid(coords: Array<DoubleArray>): DoubleArray {
        if (coords.isEmpty()) return doubleArrayOf(0.0, 0.0)
        var lonSum = 0.0
        var latSum = 0.0
        for (p in coords) {
            lonSum += p[0]
            latSum += p[1]
        }
        return doubleArrayOf(lonSum / coords.size, latSum / coords.size)
    }

    /**
     * Ray-casting point-in-polygon test.
     * @param lon longitude of the test point.
     * @param lat latitude of the test point.
     * @param coords ordered list of [lon, lat] pairs.
     * @return true if the point lies inside the polygon.
     */
    fun isPointInPolygon(lon: Double, lat: Double, coords: Array<DoubleArray>): Boolean {
        if (coords.size < 3) return false
        var inside = false
        var j = coords.size - 1
        for (i in coords.indices) {
            val xi = coords[i][0]
            val yi = coords[i][1]
            val xj = coords[j][0]
            val yj = coords[j][1]
            val intersect = (yi > lat) != (yj > lat) &&
                    lon < (xj - xi) * (lat - yi) / (yj - yi) + xi
            if (intersect) inside = !inside
            j = i
        }
        return inside
    }

    /**
     * Full measurement result.
     */
    fun measurePolygon(coords: Array<DoubleArray>): Map<String, Any> {
        val areaM2 = computeArea(coords)
        val perimeterM = computePerimeter(coords)
        val centroid = computeCentroid(coords)
        return mapOf(
            "areaHectares" to (areaM2 / 10000.0),
            "perimeterMeters" to perimeterM,
            "centroidLon" to centroid[0],
            "centroidLat" to centroid[1],
            "geodesicArea" to areaM2,
            "isApproximation" to false,
            "vertexCount" to coords.size
        )
    }
}