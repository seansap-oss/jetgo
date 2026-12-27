import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import "maplibre-gl/dist/maplibre-gl.css";
import { labelExpression } from "../../modules/journey/mapNames.mjs";
export async function vectorMap(map, mode, language, signal, fallback) {
  const response = await fetch("https://tiles.openfreemap.org/styles/liberty", {
    signal,
  });
  if (!response.ok) throw Error("No style");
  const style = await response.json();
  for (const layer of style.layers) {
    const field = layer.layout?.["text-field"];
    if (field && JSON.stringify(field).includes('"name'))
      layer.layout["text-field"] = labelExpression(mode, language);
  }
  if (signal.aborted) return;
  const layer = maplibreGL({ style, interactive: false, padding: 0.12 });
  try {
    layer.addTo(map);
    const gl = layer.getMaplibreMap();
    let ready = false;
    gl.once("idle", () => {
      ready = true;
    });
    gl.on("error", () => {
      if (!ready && !signal.aborted && !gl.isStyleLoaded()) fallback();
    });
    gl.on("webglcontextlost", () => {
      if (!signal.aborted) fallback();
    });
    signal.addEventListener("abort", () => layer.remove(), { once: true });
    return gl;
  } catch (e) {
    layer.remove();
    throw e;
  }
}
