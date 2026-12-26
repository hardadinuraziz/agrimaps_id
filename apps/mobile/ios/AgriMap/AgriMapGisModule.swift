import React
import CoreLocation

@objc(AgriMapGisModule)
class AgriMapGisModule: NSObject {

  @objc func calculateArea(_ coordinates: [[String: Double]], resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    guard coordinates.count >= 3 else {
      reject("INVALID_INPUT", "At least 3 coordinates required", nil)
      return
    }
    var area: Double = 0
    for i in 0..<coordinates.count {
      let j = (i + 1) % coordinates.count
      area += coordinates[i]["longitude"]! * coordinates[j]["latitude"]!
      area -= coordinates[j]["longitude"]! * coordinates[i]["latitude"]!
    }
    area = abs(area) / 2.0
    resolve(["area": area, "unit": "square_degrees"])
  }

  @objc func calculateDistance(_ from: [String: Double], _ to: [String: Double], resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    let loc1 = CLLocation(latitude: from["latitude"] ?? 0, longitude: from["longitude"] ?? 0)
    let loc2 = CLLocation(latitude: to["latitude"] ?? 0, longitude: to["longitude"] ?? 0)
    let distance = loc1.distance(from: loc2)
    resolve(["distance": distance, "unit": "meters"])
  }

  @objc func validatePolygon(_ coordinates: [[String: Double]], resolve: @escaping RCTPromiseResolveBlock, reject: @escalating RCTPromiseRejectBlock) {
    guard coordinates.count >= 4 else {
      resolve(["valid": false, "reason": "At least 4 coordinates (closed ring) required"])
      return
    }
    let first = coordinates[0]
    let last = coordinates[coordinates.count - 1]
    let isClosed = abs(first["longitude"]! - last["longitude"]!) < 0.000001 &&
                   abs(first["latitude"]! - last["latitude"]!) < 0.000001
    resolve(["valid": isClosed, "reason": isClosed ? "Valid polygon" : "Ring not closed"])
  }
}
