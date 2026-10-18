/** 桌宠动画资源键，与素材 / 热区文件名保持一致。 */
export type PetAnimationKey =
  | "gift-intro"
  | "idle-intro"
  | "idle-standing"
  | "idle-walking"
  | "sleep-start"
  | "sleep-loop"
  | "sleep-end"
  | "task-start"
  | "task-loop"
  | "task-end"
  | "celebrate";

export interface PetAnimationMeta {
  key: PetAnimationKey;
  /** 动画 WebP 的资源地址。 */
  src: string;
  /** 动画帧数，用于帧索引与热区匹配。 */
  frames: number;
  /** 是否循环播放。 */
  loop: boolean;
  /** 一轮播放时长（毫秒）。 */
  durationMs: number;
  /** 每帧热区 JSON 地址；缺省表示该动画不做逐帧命中判定。 */
  hitmap: string | null;
}

const BASE = "./desktop-pet";

/** 全部动画资源表（静态 WebP 自带帧动画，用 <img> 即可播放）。 */
export const PET_ANIMATIONS: Record<PetAnimationKey, PetAnimationMeta> = {
  "gift-intro": {
    key: "gift-intro",
    src: `${BASE}/assets/gift-intro.webp?v=20261018-5`,
    frames: 262,
    loop: false,
    durationMs: 10_875,
    hitmap: `${BASE}/hitmaps/gift-intro.json`,
  },
  "idle-intro": {
    key: "idle-intro",
    src: `${BASE}/assets/idle-intro.webp?v=20261018-5`,
    frames: 9,
    loop: false,
    durationMs: 375,
    hitmap: `${BASE}/hitmaps/idle-intro.json`,
  },
  "idle-standing": {
    key: "idle-standing",
    src: `${BASE}/assets/idle-standing.webp?v=20261018-5`,
    frames: 48,
    loop: true,
    durationMs: 2_000,
    hitmap: `${BASE}/hitmaps/idle-standing.json`,
  },
  "idle-walking": {
    key: "idle-walking",
    src: `${BASE}/assets/idle-walking.webp?v=20261018-5`,
    frames: 48,
    loop: true,
    durationMs: 2_000,
    hitmap: `${BASE}/hitmaps/idle-walking.json`,
  },
  "sleep-start": {
    key: "sleep-start",
    src: `${BASE}/assets/sleep-start.webp?v=20261018-5`,
    frames: 138,
    loop: false,
    durationMs: 5_750,
    hitmap: `${BASE}/hitmaps/sleep-start.json`,
  },
  "sleep-loop": {
    key: "sleep-loop",
    src: `${BASE}/assets/sleep-loop.webp?v=20261018-5`,
    frames: 40,
    loop: true,
    durationMs: 1_667,
    hitmap: `${BASE}/hitmaps/sleep-loop.json`,
  },
  "sleep-end": {
    key: "sleep-end",
    src: `${BASE}/assets/sleep-end.webp?v=20261018-5`,
    frames: 86,
    loop: false,
    durationMs: 3_583,
    hitmap: `${BASE}/hitmaps/sleep-end.json`,
  },
  "task-start": {
    key: "task-start",
    src: `${BASE}/assets/task-start.webp?v=20261018-5`,
    frames: 120,
    loop: false,
    durationMs: 5_000,
    hitmap: `${BASE}/hitmaps/task-start.json`,
  },
  "task-loop": {
    key: "task-loop",
    src: `${BASE}/assets/task-loop.webp?v=20261018-5`,
    frames: 78,
    loop: true,
    durationMs: 3_250,
    hitmap: `${BASE}/hitmaps/task-loop.json`,
  },
  "task-end": {
    key: "task-end",
    src: `${BASE}/assets/task-end.webp?v=20261018-5`,
    frames: 43,
    loop: false,
    durationMs: 1_792,
    hitmap: `${BASE}/hitmaps/task-end.json`,
  },
  celebrate: {
    key: "celebrate",
    src: `${BASE}/assets/celebrate.webp?v=20261018-5`,
    frames: 96,
    loop: false,
    durationMs: 4_000,
    hitmap: `${BASE}/hitmaps/celebrate.json`,
  },
};

/** 预加载图片并等待解码完成，确保首帧不会闪烁空白。 */
export function imageReady(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      void image.decode().then(() => resolve(image), reject);
    };
    image.onerror = () => reject(new Error(`pet asset failed: ${src}`));
    image.src = src;
  });
}
