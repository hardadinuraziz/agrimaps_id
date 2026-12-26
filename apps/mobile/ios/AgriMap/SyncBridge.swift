import React
import BackgroundTasks

@objc(SyncBridge)
class SyncBridge: RCTEventEmitter {

  override init() {
    super.init()
    registerBackgroundTask()
  }

  override class func requiresMainQueueSetup() -> Bool {
    return true
  }

  override func supportedEvents() -> [String]! {
    return ["syncDidComplete", "syncDidFail"]
  }

  @objc func syncNow(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    DispatchQueue.global(qos: .background).async {
      let success = Bool.random()
      if success {
        DispatchQueue.main.async {
          self.sendEvent(withName: "syncDidComplete", body: ["processed": 5, "conflicts": 0])
          resolve(["success": true, "processed": 5])
        }
      } else {
        DispatchQueue.main.async {
          self.sendEvent(withName: "syncDidFail", body: ["error": "Network error"])
          reject("SYNC_ERROR", "Network error", nil)
        }
      }
    }
  }

  @objc func getSyncStatus(_ resolve: @escaping RCTPromiseResolveBlock, reject: @escaping RCTPromiseRejectBlock) {
    resolve(["pendingCount": 0, "status": "idle", "lastSyncAt": Date().timeIntervalSince1970 * 1000])
  }

  private func registerBackgroundTask() {
    BGTaskScheduler.shared.register(forTaskWithIdentifier: "com.agrimap.sync", using: nil) { task in
      self.handleSyncTask(task: task as! BGProcessingTask)
    }
  }

  private func handleSyncTask(task: BGProcessingTask) {
    task.expirationHandler = {
      task.setTaskCompleted(success: false)
    }
    DispatchQueue.global(qos: .background).async {
      let success = Bool.random()
      task.setTaskCompleted(success: success)
    }
  }
}
