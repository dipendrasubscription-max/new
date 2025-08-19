"use client";

import { useEffect } from "react";
import { onCLS, onFCP, onINP, onLCP, onTTFB, Metric } from "web-vitals";

function sendToAnalytics(metric: Metric) {
  try {
    // For demo: log to console. Replace with POST to your analytics endpoint.
    // Example: navigator.sendBeacon('/api/vitals', JSON.stringify(metric))
    console.log("web-vitals", metric);
  } catch {}
}

export function WebVitals() {
  useEffect(() => {
    onCLS(sendToAnalytics);
    onFCP(sendToAnalytics);
    onINP(sendToAnalytics);
    onLCP(sendToAnalytics);
    onTTFB(sendToAnalytics);
  }, []);
  return null;
}

