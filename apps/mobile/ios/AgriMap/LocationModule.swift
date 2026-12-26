import CoreLocation
import React

@objc(LocationModule)
class LocationModule: RCTEventEmitter, CLLocationManagerDelegate {

  private let locationManager = CLLocationManager()
  private var resolveCallback: RCTPromiseResolveBlock?
  private var rejectCallback: RCTPromiseRejectBlock?

  override init() {
    super.init()
    locationManager.delegate = self
    locationManager.desiredAccuracy = kCLLocationAccuracyBest
  }

  override class func requiresMainQueueSetup() -> Bool {
    return true
  }

  override func supportedEvents() -> [String]! {
    return ["locationDidChange"]
  }

  @objc func getCurrentLocation(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let status = CLLocationManager.authorizationStatus()
    if status != .authorizedWhenInUse && status != .authorizedAlways {
      reject("PERMISSION_DENIED", "Location permission not granted", nil)
      return
    }

    resolveCallback = resolve
    rejectCallback = reject
    locationManager.requestLocation()
  }

  @objc func startLocationUpdates(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let status = CLLocationManager.authorizationStatus()
    if status != .authorizedWhenInUse && status != .authorizedAlways {
      reject("PERMISSION_DENIED", "Location permission not granted", nil)
      return
    }
    locationManager.startUpdatingLocation()
    resolve(true)
  }

  @objc func stopLocationUpdates(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    locationManager.stopUpdatingLocation()
    resolve(true)
  }

  func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    guard let location = locations.last else { return }
    let payload: [String: Any] = [
      "latitude": location.coordinate.latitude,
      "longitude": location.coordinate.longitude,
      "accuracy": location.horizontalAccuracy,
      "timestamp": location.timestamp.timeIntervalSince1970 * 1000,
    ]
    sendEvent(withName: "locationDidChange", body: payload)
    resolveCallback?([payload])
    resolveCallback = nil
    rejectCallback = nil
  }

  func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    rejectCallback?("LOCATION_ERROR", error.localizedDescription, error)
    rejectCallback = nil
  }

  func locationManager(_ manager: CLLocationManager, didChangeAuthorization status: CLAuthorizationStatus) {
    if status == .authorizedWhenInUse || status == .authorizedAlways {
      resolveCallback?(["authorized": true])
      resolveCallback = nil
      rejectCallback = nil
    }
  }
}
