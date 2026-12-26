package com.agrimap.gis

import com.facebook.react.bridge.*
import com.facebook.react.module.annotations.ReactModule

/**
 * React Native bridge exposing the Kotlin geodesic GIS engine to JavaScript.
 *
 * Coordinates are passed as flat [lon, lat, lon, lat, ...] arrays to avoid
 * nested array overhead across the bridge.
 */
@ReactModule(name = AgriMapGisModule.NAME)
class AgriMapGisModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    companion object {
        const val NAME = "AgriMapGisModule"
    }

    override fun getName(): String = NAME

    private fun parseCoords(flat: ReadableArray): Array<DoubleArray> {
        val count = flat.size() / 2
        val coords = Array(count) { DoubleArray(2) }
        for (i in 0 until count) {
            coords[i][0] = flat.getDouble(i * 2)       // lon
            coords[i][1] = flat.getDouble(i * 2 + 1)   // lat
        }
        return coords
    }

    @ReactMethod
    fun measurePolygon(coords: ReadableArray, promise: Promise) {
        try {
            val parsed = parseCoords(coords)
            val result = GeodesicGis.measurePolygon(parsed)
            val map = Arguments.createMap()
            map.putDouble("areaHectares", result["areaHectares"] as Double)
            map.putDouble("perimeterMeters", result["perimeterMeters"] as Double)
            map.putDouble("centroidLongitude", result["centroidLon"] as Double)
            map.putDouble("centroidLatitude", result["centroidLat"] as Double)
            map.putDouble("geodesicArea", result["geodesicArea"] as Double)
            map.putBoolean("isApproximation", false)
            map.putInt("vertexCount", result["vertexCount"] as Int)
            promise.resolve(map)
        } catch (e: Exception) {
            promise.reject("GIS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun computeArea(coords: ReadableArray, promise: Promise) {
        try {
            val area = GeodesicGis.computeArea(parseCoords(coords))
            promise.resolve(area)
        } catch (e: Exception) {
            promise.reject("GIS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun computePerimeter(coords: ReadableArray, promise: Promise) {
        try {
            val perimeter = GeodesicGis.computePerimeter(parseCoords(coords))
            promise.resolve(perimeter)
        } catch (e: Exception) {
            promise.reject("GIS_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun isPointInPolygon(point: ReadableArray, polygon: ReadableArray, promise: Promise) {
        try {
            val lon = point.getDouble(0)
            val lat = point.getDouble(1)
            val inside = GeodesicGis.isPointInPolygon(lon, lat, parseCoords(polygon))
            promise.resolve(inside)
        } catch (e: Exception) {
            promise.reject("GIS_ERROR", e.message, e)
        }
    }
}