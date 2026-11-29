// Loads OpenCV.js from the site's own origin (/runtime/opencvjs/opencv.js,
// downloaded at build time with a pinned URL and sha256). The tool page
// preloads it so a conversion starts the moment the visitor presses the
// button, and the tool works offline once it is loaded.

let loadPromise: Promise<CvModule> | null = null;

export type CvModule = any;

export function openCvState(): "empty" | "loading" | "ready" {
  if (typeof window === "undefined") return "empty";
  const cv = (window as unknown as { cv?: CvModule }).cv;
  if (cv && cv.Mat) return "ready";
  if (loadPromise) return "loading";
  return "empty";
}

export function loadOpenCv(): Promise<CvModule> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("opencv_needs_browser"));
  }
  const w = window as unknown as { cv?: CvModule };
  if (w.cv && w.cv.Mat) return Promise.resolve(w.cv);
  if (loadPromise) return loadPromise;

  loadPromise = new Promise<CvModule>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "/runtime/opencvjs/opencv.js";
    script.async = true;
    script.onload = () => {
      const started = Date.now();
      const poll = () => {
        const cv = (window as unknown as { cv?: CvModule }).cv;
        if (cv && cv.Mat) {
          resolve(cv);
          return;
        }
        if (Date.now() - started > 40000) {
          loadPromise = null;
          reject(new Error("opencv_timeout"));
          return;
        }
        window.setTimeout(poll, 50);
      };
      poll();
    };
    script.onerror = () => {
      loadPromise = null;
      reject(new Error("opencv_load_failed"));
    };
    document.head.appendChild(script);
  });
  return loadPromise;
}
