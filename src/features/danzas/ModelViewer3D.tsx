import "@google/model-viewer"

// Se carga con React.lazy: la libreria pesa bastante y solo se necesita al
// abrir un modelo 3D en el visor.
export default function ModelViewer3D({ src }: { src: string }) {
  return (
    <model-viewer
      src={src}
      alt="Modelo 3D"
      camera-controls
      auto-rotate
      shadow-intensity="1"
      touch-action="pan-y"
      style={{ width: "100%", height: "65vh", background: "var(--muted)", borderRadius: 6 }}
    />
  )
}
