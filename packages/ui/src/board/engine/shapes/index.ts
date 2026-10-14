export {
  localBounds,
  pageBounds,
  scaleShape,
  toLocal,
} from "./bounds.js";
export {
  assetImage,
  resetBoardImageCache,
} from "./assets.js";
export {
  drawShape,
  type DrawShapeOptions,
} from "./render.js";
export {
  hitShape,
  marqueeHits,
  sampleLinePts,
} from "./hit.js";
export {
  geoLabelLayout,
  lineBaseline,
  noteLayout,
  setBoardTextMeasurer,
  textLayout,
  type BoardNoteLayout,
  type BoardTextLayout,
  type BoardTextLine,
  type BoardTextMeasurer,
} from "./textLayout.js";
export {
  NOTE_W,
  type BoardAssetRecord,
  type BoardGeoProps,
  type BoardImageProps,
  type BoardInkProps,
  type BoardLineProps,
  type BoardNoteProps,
  type BoardShapeProps,
  type BoardShapeRecord,
  type BoardShapeType,
  type BoardTextProps,
  type BoardTypedRecord,
} from "./types.js";
