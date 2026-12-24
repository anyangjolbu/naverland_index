// What the 3D walk (web_mobile/assets/tour*.js) uses of three.js, for bundling web_mobile/assets/vendor/three.js again.
// Copy this file to an empty folder outside the repository and run there:
//
//   npm install three@0.188.0 esbuild
//   npx esbuild three_entry.js --bundle --minify --format=esm --target=safari17 --legal-comments=eof --outfile=three.js
//
// tour-air.js and tour-life.js change parts of the shaders by looking for certain lines in them. After taking a newer
// version, run tests/test_tour.py and look at the shadows on the screen.
export {
  WebGLRenderer, WebGLRenderTarget, DepthTexture, Scene, Group, PerspectiveCamera, OrthographicCamera, Mesh, InstancedMesh,
  BufferGeometry, BufferAttribute, InstancedBufferAttribute, ShapeUtils, CanvasTexture, DataTexture, DataArrayTexture,
  MeshLambertMaterial, MeshDepthMaterial, ShaderMaterial, ShadowMaterial, ShaderChunk,
  HemisphereLight, Color, Vector2, Vector3, Vector4, Matrix4,
  PCFShadowMap, SRGBColorSpace, ACESFilmicToneMapping, AgXToneMapping, CustomToneMapping, NoToneMapping, DoubleSide, AdditiveBlending,
  LinearFilter, NearestFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat, RGFormat, RedFormat, FloatType, HalfFloatType, UnsignedShortType, UnsignedShort5551Type,
  LessEqualCompare, DynamicDrawUsage,
  EqualStencilFunc, KeepStencilOp, IncrementStencilOp,
} from "three";
export { SunLight } from "three/addons/lights/SunLight.js";
export { SunLightShadow } from "three/addons/lights/SunLightShadow.js";
