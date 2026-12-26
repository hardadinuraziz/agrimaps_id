package com.agrimap.sync

import android.content.Context
import androidx.work.Configuration
import androidx.work.WorkManager
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class SyncBridge(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String = "SyncBridge"

    private val workManager: WorkManager by lazy {
        WorkManager.getInstance(reactContext.applicationContext)
    }

    @ReactMethod
    fun requestSync(promise: Promise) {
        try {
            // Enqueue a one-time sync request via WorkManager
            val request = androidx.work.OneTimeWorkRequestBuilder<SyncWorker>()
                .setInitialDelay(0, java.util.concurrent.TimeUnit.MILLISECONDS)
                .build()
            workManager.enqueue(request)
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("SYNC_ERROR", e.message, e)
        }
    }

    @ReactMethod
    fun isWorkerAvailable(promise: Promise) {
        try {
            val config = WorkManager.getInstance(reactContext.applicationContext).configuration
            promise.resolve(config != null)
        } catch (e: Exception) {
            promise.resolve(false)
        }
    }

    companion object {
        fun initialize(context: Context) {
            val config = Configuration.Builder()
                .setMinimumLoggingLevel(java.util.logging.Level.INFO)
                .build()
            WorkManager.initialize(context, config)
        }
    }
}
