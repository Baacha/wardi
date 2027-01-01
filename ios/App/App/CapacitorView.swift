import SwiftUI
import Capacitor

struct CapacitorView: UIViewControllerRepresentable {
    let bridge: CAPBridgeViewController

    func makeUIViewController(context: Context) -> CAPBridgeViewController {
        bridge
    }

    func updateUIViewController(_ vc: CAPBridgeViewController, context: Context) {}
}
