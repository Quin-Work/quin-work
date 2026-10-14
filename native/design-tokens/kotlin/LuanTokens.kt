// 由 scripts/build-native-tokens.mts 生成，勿手改（改令牌请改 packages/ui/src/styles.css）。
// 令牌真相源：packages/ui/src/styles.css（+ Tailwind 默认调色板作为基底）
package com.luanwork.design

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

object LuanTokens {
    object Colors {
        val background = Color(0xfffafafa)
        val backgroundDark = Color(0xff171717)
        val foreground = Color(0xff404040)
        val foregroundDark = Color(0xffe5e5e5)
        val foregroundSubtle = Color(0x99404040)
        val foregroundSubtleDark = Color(0x99e5e5e5)
        val foregroundSubtlest = Color(0x66404040)
        val foregroundSubtlestDark = Color(0x4de5e5e5)
        val card = Color(0xffffffff)
        val cardDark = Color(0xff262626)
        val cardBorder = Color(0x1a0a0a0a)
        val cardBorderDark = Color(0x1afafafa)
        val cardSelected = Color(0xffe5e5e5)
        val cardSelectedDark = Color(0xff404040)
        val popover = Color(0xffffffff)
        val popoverDark = Color(0xff262626)
        val popoverForeground = Color(0xff404040)
        val popoverForegroundDark = Color(0xffe5e5e5)
        val surface = Color(0x080a0a0a)
        val surfaceDark = Color(0x0affffff)
        val surfaceHover = Color(0x140a0a0a)
        val surfaceHoverDark = Color(0x1affffff)
        val border = Color(0x1a0a0a0a)
        val borderDark = Color(0x1afafafa)
        val borderHover = Color(0x330a0a0a)
        val borderHoverDark = Color(0x4dfafafa)
        val primary = Color(0xff0a0a0a)
        val primaryDark = Color(0xfffafafa)
        val primaryForeground = Color(0xfffafafa)
        val primaryForegroundDark = Color(0xff0a0a0a)
        val accent = Color(0xfff0f9ff)
        val accentDark = Color(0x80052f4a)
        val hover = Color(0x140a0a0a)
        val hoverDark = Color(0x1affffff)
        val selected = Color(0x140a0a0a)
        val selectedDark = Color(0x1affffff)
        val header = Color(0xfffafafa)
        val headerDark = Color(0xff171717)
        val panel = Color(0xfffafafa)
        val panelDark = Color(0xff171717)
        val sidebar = Color(0xfff5f5f5)
        val sidebarDark = Color(0xff1a1a1a)
        val brand = Color(0xff00bcff)
        val brandDark = Color(0xff00a6f4)
        val findHighlight = Color(0xfffde68a)
        val findHighlightDark = Color(0xff713f12)
        val findHighlightActive = Color(0xfffacc15)
        val findHighlightActiveDark = Color(0xffa16207)
    }

    object Radius {
        val xs = 2.dp
        val sm = 4.dp
        val md = 6.dp
        val lg = 8.dp
        val xl = 12.dp
        val _2xl = 16.dp
    }

    object Text {
        val xl = 18.sp
        val lg = 16.sp
        val base = 14.sp
        val caption = 13.sp
        val sm = 12.sp
        val xs = 10.sp
        val _2xs = 9.sp
    }

    object Fonts {
        val mono = listOf("ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "Liberation Mono", "Courier New", "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "monospace")
        val sans = listOf("ui-sans-serif", "system-ui", "sans-serif", "'Apple Color Emoji'", "'Segoe UI Emoji'", "'Segoe UI Symbol'", "'Noto Color Emoji'")
    }
}
