// 由 scripts/build-native-tokens.mts 生成，勿手改（改令牌请改 packages/ui/src/styles.css）。
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
import SwiftUI

public enum LuanTokens {
    public enum Color {
        /// rgba(250, 250, 250, 1)
        public static let background = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 1.0000)
        /// 深色：rgba(23, 23, 23, 1)
        public static let backgroundDark = Color(.sRGB, red: 0.0902, green: 0.0902, blue: 0.0902, opacity: 1.0000)

        /// rgba(64, 64, 64, 1)
        public static let foreground = Color(.sRGB, red: 0.2510, green: 0.2510, blue: 0.2510, opacity: 1.0000)
        /// 深色：rgba(229, 229, 229, 1)
        public static let foregroundDark = Color(.sRGB, red: 0.8980, green: 0.8980, blue: 0.8980, opacity: 1.0000)

        /// rgba(64, 64, 64, 0.6)
        public static let foregroundSubtle = Color(.sRGB, red: 0.2510, green: 0.2510, blue: 0.2510, opacity: 0.6000)
        /// 深色：rgba(229, 229, 229, 0.6)
        public static let foregroundSubtleDark = Color(.sRGB, red: 0.8980, green: 0.8980, blue: 0.8980, opacity: 0.6000)

        /// rgba(64, 64, 64, 0.4)
        public static let foregroundSubtlest = Color(.sRGB, red: 0.2510, green: 0.2510, blue: 0.2510, opacity: 0.4000)
        /// 深色：rgba(229, 229, 229, 0.3)
        public static let foregroundSubtlestDark = Color(.sRGB, red: 0.8980, green: 0.8980, blue: 0.8980, opacity: 0.3000)

        /// rgba(255, 255, 255, 1)
        public static let card = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 1.0000)
        /// 深色：rgba(38, 38, 38, 1)
        public static let cardDark = Color(.sRGB, red: 0.1490, green: 0.1490, blue: 0.1490, opacity: 1.0000)

        /// rgba(10, 10, 10, 0.1)
        public static let cardBorder = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.1000)
        /// 深色：rgba(250, 250, 250, 0.1)
        public static let cardBorderDark = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 0.1000)

        /// rgba(229, 229, 229, 1)
        public static let cardSelected = Color(.sRGB, red: 0.8980, green: 0.8980, blue: 0.8980, opacity: 1.0000)
        /// 深色：rgba(64, 64, 64, 1)
        public static let cardSelectedDark = Color(.sRGB, red: 0.2510, green: 0.2510, blue: 0.2510, opacity: 1.0000)

        /// rgba(255, 255, 255, 1)
        public static let popover = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 1.0000)
        /// 深色：rgba(38, 38, 38, 1)
        public static let popoverDark = Color(.sRGB, red: 0.1490, green: 0.1490, blue: 0.1490, opacity: 1.0000)

        /// rgba(64, 64, 64, 1)
        public static let popoverForeground = Color(.sRGB, red: 0.2510, green: 0.2510, blue: 0.2510, opacity: 1.0000)
        /// 深色：rgba(229, 229, 229, 1)
        public static let popoverForegroundDark = Color(.sRGB, red: 0.8980, green: 0.8980, blue: 0.8980, opacity: 1.0000)

        /// rgba(10, 10, 10, 0.03)
        public static let surface = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.0300)
        /// 深色：rgba(255, 255, 255, 0.04)
        public static let surfaceDark = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 0.0400)

        /// rgba(10, 10, 10, 0.08)
        public static let surfaceHover = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.0800)
        /// 深色：rgba(255, 255, 255, 0.1)
        public static let surfaceHoverDark = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 0.1000)

        /// rgba(10, 10, 10, 0.1)
        public static let border = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.1000)
        /// 深色：rgba(250, 250, 250, 0.1)
        public static let borderDark = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 0.1000)

        /// rgba(10, 10, 10, 0.2)
        public static let borderHover = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.2000)
        /// 深色：rgba(250, 250, 250, 0.3)
        public static let borderHoverDark = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 0.3000)

        /// rgba(10, 10, 10, 1)
        public static let primary = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 1.0000)
        /// 深色：rgba(250, 250, 250, 1)
        public static let primaryDark = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 1.0000)

        /// rgba(250, 250, 250, 1)
        public static let primaryForeground = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 1.0000)
        /// 深色：rgba(10, 10, 10, 1)
        public static let primaryForegroundDark = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 1.0000)

        /// rgba(240, 249, 255, 1)
        public static let accent = Color(.sRGB, red: 0.9412, green: 0.9765, blue: 1.0000, opacity: 1.0000)
        /// 深色：rgba(5, 47, 74, 0.5)
        public static let accentDark = Color(.sRGB, red: 0.0196, green: 0.1843, blue: 0.2902, opacity: 0.5000)

        /// rgba(10, 10, 10, 0.08)
        public static let hover = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.0800)
        /// 深色：rgba(255, 255, 255, 0.1)
        public static let hoverDark = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 0.1000)

        /// rgba(10, 10, 10, 0.08)
        public static let selected = Color(.sRGB, red: 0.0392, green: 0.0392, blue: 0.0392, opacity: 0.0800)
        /// 深色：rgba(255, 255, 255, 0.1)
        public static let selectedDark = Color(.sRGB, red: 1.0000, green: 1.0000, blue: 1.0000, opacity: 0.1000)

        /// rgba(250, 250, 250, 1)
        public static let header = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 1.0000)
        /// 深色：rgba(23, 23, 23, 1)
        public static let headerDark = Color(.sRGB, red: 0.0902, green: 0.0902, blue: 0.0902, opacity: 1.0000)

        /// rgba(250, 250, 250, 1)
        public static let panel = Color(.sRGB, red: 0.9804, green: 0.9804, blue: 0.9804, opacity: 1.0000)
        /// 深色：rgba(23, 23, 23, 1)
        public static let panelDark = Color(.sRGB, red: 0.0902, green: 0.0902, blue: 0.0902, opacity: 1.0000)

        /// rgba(245, 245, 245, 1)
        public static let sidebar = Color(.sRGB, red: 0.9608, green: 0.9608, blue: 0.9608, opacity: 1.0000)
        /// 深色：rgba(26, 26, 26, 1)
        public static let sidebarDark = Color(.sRGB, red: 0.1020, green: 0.1020, blue: 0.1020, opacity: 1.0000)

        /// rgba(0, 188, 255, 1)
        public static let brand = Color(.sRGB, red: 0.0000, green: 0.7373, blue: 1.0000, opacity: 1.0000)
        /// 深色：rgba(0, 166, 244, 1)
        public static let brandDark = Color(.sRGB, red: 0.0000, green: 0.6510, blue: 0.9569, opacity: 1.0000)

        /// rgba(253, 230, 138, 1)
        public static let findHighlight = Color(.sRGB, red: 0.9922, green: 0.9020, blue: 0.5412, opacity: 1.0000)
        /// 深色：rgba(113, 63, 18, 1)
        public static let findHighlightDark = Color(.sRGB, red: 0.4431, green: 0.2471, blue: 0.0706, opacity: 1.0000)

        /// rgba(250, 204, 21, 1)
        public static let findHighlightActive = Color(.sRGB, red: 0.9804, green: 0.8000, blue: 0.0824, opacity: 1.0000)
        /// 深色：rgba(161, 98, 7, 1)
        public static let findHighlightActiveDark = Color(.sRGB, red: 0.6314, green: 0.3843, blue: 0.0275, opacity: 1.0000)
    }

    public enum Radius {
        public static let xs: CGFloat = 2
        public static let sm: CGFloat = 4
        public static let md: CGFloat = 6
        public static let lg: CGFloat = 8
        public static let xl: CGFloat = 12
        public static let _2xl: CGFloat = 16
    }

    public enum Text {
        public static let xl: CGFloat = 18
        public static let lg: CGFloat = 16
        public static let base: CGFloat = 14
        public static let caption: CGFloat = 13
        public static let sm: CGFloat = 12
        public static let xs: CGFloat = 10
        public static let _2xs: CGFloat = 9
    }

    public enum Font {
        public static let mono = ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "monospace"]
        public static let sans = ["ui-sans-serif", "system-ui", "sans-serif", "'Apple Color Emoji'", "'Segoe UI Emoji'", "'Segoe UI Symbol'", "'Noto Color Emoji'"]
    }
}
