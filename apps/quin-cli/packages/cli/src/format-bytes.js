/**
 * 字节数的可读格式（KiB / MiB / GiB）。
 *
 * 单独成文件是因为它现在有两个使用者（导入报告与 `quin doctor` 的沙箱副本清点）：
 * 复制第二份的下场是两处显示同一份数据却不一样（一个 GiB、一个 GB），而用户会以为自己看错了。
 */
export function formatBytes(bytes) {
    if (bytes < 1024)
        return `${bytes} B`;
    const units = ["KiB", "MiB", "GiB"];
    let value = bytes / 1024;
    let unit = 0;
    while (value >= 1024 && unit < units.length - 1) {
        value /= 1024;
        unit += 1;
    }
    return `${value.toFixed(1)} ${units[unit]}`;
}
