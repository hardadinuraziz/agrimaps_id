package com.agrimap.mobile.modules

import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise

class LocationModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {
    override fun getName(): String = "LocationModule"

    @ReactMethod
    fun getCurrentLocation(promise: Promise) {
        // Placeholder - requires FusedLocationProviderClient
        promise.reject("NOT_IMPLEMENTED", "Location module not yet implemented")
    }
}
EOF