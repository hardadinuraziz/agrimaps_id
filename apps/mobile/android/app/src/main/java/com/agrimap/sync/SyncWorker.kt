package com.agrimap.sync

import android.content.Context
import androidx.work.ListenableWorker
import androidx.work.Worker
import androidx.work.WorkerParameters
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule

class SyncWorker(context: Context, workerParams: WorkerParameters) : Worker(context, workerParams) {

    override fun doWork(): Result {
        try {
            // The actual sync logic is handled in JavaScript via the bridge.
            // This worker wakes up the JS runtime and triggers a sync event.
            val appContext = applicationContext
            val reactContext = appContext as? com.facebook.react.ReactApplicationContext
            reactContext?.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                ?.emit("AgriMapBackgroundSync", Arguments.createMap())

            return Result.success()
        } catch (e: Exception) {
            return Result.failure()
        }
    }
}
