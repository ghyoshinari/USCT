# Midjourney Scanner - apresentação HTML offline

Abra `index.html` diretamente no navegador para rodar a apresentação offline.

Também é possível servir a pasta localmente:

```powershell
cd "C:\Users\gerso\Documents\Codex\2026-06-21\fa\outputs\midjourney-scanner"
python -m http.server 5174 --bind 127.0.0.1
```

Depois acesse `http://127.0.0.1:5174/`.

O pacote não usa CDN nem internet. Os módulos originais ficam em `js/*.js`, e `js/app.js` é o bundle clássico carregado pelo HTML para funcionar também via arquivo local.

Asset 3D da seção inicial: Cesium Man, do repositório KhronosGroup/glTF-Sample-Models, licenciado em Creative Commons Attribution 4.0 International. O arquivo local fica em `assets/models/CesiumMan.glb` e também é embutido no bundle para evitar bloqueios de carregamento via `file:///`.

Biblioteca 3D local: Three.js 0.128.0 com OrbitControls e GLTFLoader em `vendor/three`.

Visualizador médico do último slide: CornerstoneJS local em `vendor/cornerstone`, carregando um DICOM do TCIA em `assets/dicom/tcia-us-liver.dcm`.

Fonte do exame: TCIA Collection `B-mode-and-CEUS-Liver`, SeriesInstanceUID `1.3.6.1.4.1.14519.5.2.1.1188.2803.107705246080914591037161918079`, baixado via NBIA API `getImageWithMD5Hash`. O arquivo incluído é apenas a primeira instância DICOM da série.
