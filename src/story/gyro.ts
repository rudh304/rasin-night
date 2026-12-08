// إذن مستشعر الاتجاه (CHANGES-4 §3): يُطلب داخل نقرة «ادخلي رَصين» لأن iOS لا يسمح به خارج نقرة.
// بلا three.js، فلا يُحمّل شيء ثقيل في الفهرس. من ترفض يبقى لها السحب.
export function requestGyro() {
  try {
    const D = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<string> } }).DeviceOrientationEvent
    void D?.requestPermission?.().catch(() => {})
  } catch {
    // غير مدعوم
  }
}
