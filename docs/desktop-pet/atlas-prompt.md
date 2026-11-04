# Quin 桌宠图集 · 素材生成提示词

## 角色描述（每次生成都必须原样带上）

Q 版毛绒机甲机器人，机甲轮廓，表面覆盖细腻奶白色短毛绒面料，圆润大头，
正面是弧形透明面罩，面罩内一对亮晶晶的黑圆大眼睛（带高光）；无嘴（面罩为完整光滑弧面，不画嘴部）；机甲骨架线条为
低饱和雾灰蓝色；胸口居中一枚珊瑚橙圆形能量指示灯；短小毛绒四肢，圆润手足，
无锐角。chibi 矮胖比例，头部约占整体高度的 45%。3D 毛绒潮玩渲染，C4D Octane
质感，柔和均匀影棚柔光，干净极简。

## 正向提示词

```
{角色描述}

character reference sheet, sprite sheet, 8 columns grid, 12 rows, each cell 192x208,
transparent background, consistent character across all cells, identical size and material,
feet aligned to the same baseline in every cell except the jumping row, character centered horizontally in each cell,
soft studio lighting baked into the material, no contact shadow, no ground shadow,
strict frontal view in every cell: torso, visor and chest energy light always face the camera directly,
walking rows change only leg and arm direction and gait pose, never turn the whole body sideways,
full body visible, chibi proportions,
high detail plush fabric texture, matte pastel palette, coral orange accent light
```

## 负向提示词

```
text, letters, numbers, watermark, logo, signature, label, tag, UI, frame border,
grid lines, background color, gradient background, vignette, drop shadow, contact shadow,
floor, ground plane, extra limbs, extra hands, deformed hands, missing fingers, fused fingers,
asymmetric eyes, distorted face, inconsistent character, different outfit between cells,
cropped character, character touching cell edge, oversaturated colors, harsh specular highlight,
multiple characters, scenery, unrelated props, scenery props, background objects, keyboard, chair,
single hand holding tablet, oversized tablet, tablet covering face, tablet on the ground,
head turned sideways, head rotating left or right, checkered background, gradient glow, halo, mouth, lips
```

## 逐行动作（0-based，必须按顺序）

| 行 | 帧数 | 动作描述 |
| --- | --- | --- |
| 0 | 6 | 自然站立，轻微呼吸起伏（胸腔 1-2px），眼神看正前方 |
| 1 | 8 | 朝屏幕右侧行走，短腿交替，手臂前后小幅摆动；只改变腿与手臂的朝向和步态姿态，躯干、面罩、胸口能量灯始终正对镜头，不整体侧转 |
| 2 | 8 | 朝屏幕左侧行走，同行动作镜像；只改变腿与手臂的朝向和步态姿态，躯干、面罩、胸口能量灯始终正对镜头，不整体侧转 |
| 3 | 4 | 一只前爪抬起挥动，另一只自然下垂，身体保持直立正对镜头（不侧倾、不侧转） |
| 4 | 5 | 双脚离地弹起：下蹲、起跳、最高点、下落、落地，表情开心，能量灯高亮 |
| 5 | 8 | 能量灯变暗，面罩内的眼睛下垂呈委屈状（角色没有嘴，不画嘴部），身体微微垮下 |
| 6 | 6 | 站立等待，头微抬看观众，一只手抬到胸前，能量灯缓慢呼吸闪烁 |
| 7 | 6 | 低头专注，双手在胸前做操作状，能量灯稳定亮起，不出现键盘等道具 |
| 8 | 6 | **双手捧一块小型平板查看**，头微低，表情认真；平板约手掌宽，不遮脸、不落地 |
| 9 | 8 | 视线 000°/022.5°/045°/067.5°/090°/112.5°/135°/157.5°；**000° 指正上方（12 点方向），不是正前方**；身体、四肢、能量灯必须与行 0 第 1 格逐像素一致，只有瞳孔与高光位置移动，禁止转头、禁止整头旋转 |
| 10 | 8 | 视线 180°/202.5°/225°/247.5°/270°/292.5°/315°/337.5°，同上；角度同为以正上方（12 点方向）为 000° 的绝对方向 |
| 11 | 8 | 闭眼（眼睛呈弧线），身体轻微下沉、头微低，双脚仍踩在基线上，能量灯极暗并呼吸式明暗 |

### 列占用示意（● = 有内容，· = 必须完全透明）

```
列号   01234567
行0    ●●●●●●··
行1    ●●●●●●●●
行2    ●●●●●●●●
行3    ●●●●····
行4    ●●●●●···
行5    ●●●●●●●●
行6    ●●●●●●··
行7    ●●●●●●··
行8    ●●●●●●··
行9    ●●●●●●●●
行10   ●●●●●●●●
行11   ●●●●●●●●
```

## 列占用规则

- 每行从**第 0 列**开始连续占用，占用格数等于该行帧数。
- 行内剩余列必须**完全透明**（alpha = 0），不得出现角色、道具、阴影或任何颜色块。
- 禁止为凑满 8 列而重复帧或补画不存在的帧。
- 行内右侧空格不参与动画，不得把已画帧挪位或拉伸去填满整行。


## 锚点（每格都必须满足）

- 水平中心 x = 96（±2），脚底基线 y = 190（±2）
- 站立主体高 168 ± 5 px，头顶约 y = 22
- 角色像素必须在 x∈[16,176]、y∈[8,192] 内，四边留 ≥ 6 px 透明
- 任何动作都不得让头身中心横向漂移——挥手只动手臂，行走只动腿，跳跃只改变整体高度
- `jumping` 行允许整体离地（最高点不得低于 y = 8，即离地不超过 14px），其余行脚底必须踩基线

## 交付

- 整图：`assets/desktop-pet/source/atlas-source.png`，1536×2496，PNG-32
- 或逐行：`assets/desktop-pet/source/rows/row-00.png … row-11.png`，每张 1536×208

## 自检清单（交给校验收敛）

1. 尺寸 1536×2496、8 列 12 行、无分隔线
2. 每格背景全透明，无阴影、无渐变、无地平面
3. 81 个使用格（各行帧数之和）角色大小、造型、材质一致；其余 15 格保持完全透明，且各行从第 0 列起连续占用、行内剩余列全透明
4. `review` 行双手捧平板、低头专注
5. 视线行身体逐像素一致，只有瞳孔移动
6. 无文字、水印、编号、辅助线
