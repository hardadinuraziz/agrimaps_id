import React
import UIKit

@objc(AgriMapDeviceModule)
class AgriMapDeviceModule: NSObject {

  @objc func getDeviceInfo(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let device = UIDevice.current
    resolve([
      "model": device.model,
      "systemName": device.systemName,
      "systemVersion": device.systemVersion,
      "identifierForVendor": device.identifierForVendor?.uuidString ?? "",
      "isTablet": device.userInterfaceIdiom == .pad,
      "batteryLevel": device.batteryLevel,
    ])
  }

  @objc func checkBiometricAvailability(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let context = LAContext()
    var error: NSError?
    let available = context.canEvaluatePolicy(.deviceOwnerAuthentication, error: &error)
    resolve([
      "available": available,
      "error": error?.localizedDescription ?? "",
    ])
  }

  @objc func authenticateWithBiometrics(_ reason: String, resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let context = LAContext()
    context.evaluatePolicy(.deviceOwnerAuthentication, localizedReason: reason) { success, error in
      if success {
        resolve(["authenticated": true])
      } else {
        reject("BIOMETRIC_FAILED", error?.localizedDescription ?? "Authentication failed", nil)
      }
    }
  }
}
