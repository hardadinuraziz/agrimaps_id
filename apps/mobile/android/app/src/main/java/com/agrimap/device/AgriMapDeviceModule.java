package com.agrimap.device;

import com.facebook.react.bridge.NativeModule;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableMap;

import android.content.Context;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.os.Build;

/**
 * Java native module for AgriMap AI device utilities.
 *
 * Provides connectivity status, device info, and offline-detection helpers
 * used by the offline-first mobile architecture.
 */
public class AgriMapDeviceModule extends ReactContextBaseJavaModule {

    public static final String NAME = "AgriMapDeviceModule";

    public AgriMapDeviceModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return NAME;
    }

    @ReactMethod
    public void isOnline(Promise promise) {
        try {
            ConnectivityManager cm = (ConnectivityManager)
                    getReactApplicationContext()
                            .getSystemService(Context.CONNECTIVITY_SERVICE);
            boolean online = false;
            if (cm != null) {
                NetworkInfo active = cm.getActiveNetworkInfo();
                online = active != null && active.isConnected();
            }
            promise.resolve(online);
        } catch (Exception e) {
            promise.reject("DEVICE_ERROR", e.getMessage(), e);
        }
    }

    @ReactMethod
    public void getDeviceInfo(Promise promise) {
        try {
            WritableMap map = Arguments.createMap();
            map.putString("manufacturer", Build.MANUFACTURER);
            map.putString("model", Build.MODEL);
            map.putString("androidVersion", Build.VERSION.RELEASE);
            map.putInt("sdkInt", Build.VERSION.SDK_INT);
            map.putString("appVersion", "0.1.0");
            promise.resolve(map);
        } catch (Exception e) {
            promise.reject("DEVICE_ERROR", e.getMessage(), e);
        }
    }

    @ReactMethod
    public void getNetworkType(Promise promise) {
        try {
            ConnectivityManager cm = (ConnectivityManager)
                    getReactApplicationContext()
                            .getSystemService(Context.CONNECTIVITY_SERVICE);
            String type = "none";
            if (cm != null) {
                NetworkInfo active = cm.getActiveNetworkInfo();
                if (active != null && active.isConnected()) {
                    switch (active.getType()) {
                        case ConnectivityManager.TYPE_WIFI:
                            type = "wifi";
                            break;
                        case ConnectivityManager.TYPE_MOBILE:
                            type = "mobile";
                            break;
                        case ConnectivityManager.TYPE_ETHERNET:
                            type = "ethernet";
                            break;
                        default:
                            type = "other";
                    }
                }
            }
            promise.resolve(type);
        } catch (Exception e) {
            promise.reject("DEVICE_ERROR", e.getMessage(), e);
        }
    }
}