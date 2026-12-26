package com.agrimap.mobile;

import android.app.Application;
import com.facebook.react.ReactApplication;
import com.facebook.react.ReactNativeHost;
import com.facebook.react.ReactPackage;
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint;
import com.facebook.react.defaults.DefaultReactNativeHost;
import com.facebook.soloader.SoLoader;
import com.agrimap.gis.AgriMapGisPackage;
import com.agrimap.device.AgriMapDevicePackage;
import com.agrimap.location.LocationModule;
import com.agrimap.sync.SyncBridge;
import com.agrimap.sync.SyncWorker;

import java.util.ArrayList;
import java.util.List;

public class MainApplication extends Application implements ReactApplication {

    private final ReactNativeHost mReactNativeHost =
        new DefaultReactNativeHost(this) {
            @Override
            public boolean getUseDeveloperSupport() {
                return BuildConfig.DEBUG;
            }

            @Override
            protected List<ReactPackage> getPackages() {
                List<ReactPackage> packages = new ArrayList<>();
                packages.add(new AgriMapGisPackage());
                packages.add(new AgriMapDevicePackage());
                return packages;
            }

            @Override
            protected String getJSMainModuleName() {
                return "index";
            }
        };

    @Override
    public ReactNativeHost getReactNativeHost() {
        return mReactNativeHost;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        SoLoader.init(this, /* native exopackage */ false);
        DefaultNewArchitectureEntryPoint.load();

        // Initialize WorkManager for background sync
        SyncBridge.initialize(this);
    }
}
