// Windows 本地离线 OCR helper：调用 Windows.Media.Ocr.OcrEngine 识别选区 PNG 中的文字。
// 协议：quin-ocr.exe <pngPath> [--language <bcp47-tag>]
// stdout 输出一行 JSON：{"ok":true,"text":"..."} 或 {"ok":false,"error":"..."}（退出码 0/1）。
// 图片只经临时文件传入，不联网、不写项目目录。
using System;
using System.IO;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Windows.Globalization;
using Windows.Graphics.Imaging;
using Windows.Media.Ocr;
using Windows.Storage;

internal static class Program
{
    private static void WriteJson(object payload)
    {
        Console.OutputEncoding = Encoding.UTF8;
        Console.WriteLine(JsonSerializer.Serialize(payload));
    }

    private static int Main(string[] args)
    {
        try
        {
            if (args.Length == 0)
            {
                WriteJson(new { ok = false, error = "usage: quin-ocr <pngPath> [--language <tag>]" });
                return 1;
            }
            var imagePath = args[0];
            string? languageTag = null;
            for (var i = 1; i < args.Length - 1; i++)
            {
                if (args[i] == "--language") languageTag = args[i + 1];
            }
            if (!File.Exists(imagePath))
            {
                WriteJson(new { ok = false, error = "image file not found" });
                return 1;
            }
            var result = RunAsync(imagePath, languageTag).GetAwaiter().GetResult();
            WriteJson(new { ok = true, text = result });
            return 0;
        }
        catch (Exception error)
        {
            WriteJson(new { ok = false, error = error.Message });
            return 1;
        }
    }

    private static async Task<string> RunAsync(string imagePath, string? languageTag)
    {
        var file = await StorageFile.GetFileFromPathAsync(Path.GetFullPath(imagePath));
        using var stream = await file.OpenAsync(FileAccessMode.Read);
        var decoder = await BitmapDecoder.CreateAsync(stream);
        using var bitmap = await decoder.GetSoftwareBitmapAsync(
            BitmapPixelFormat.Bgra8,
            BitmapAlphaMode.Premultiplied);

        OcrEngine? engine = null;
        if (!string.IsNullOrWhiteSpace(languageTag))
        {
            try
            {
                var language = new Language(languageTag);
                if (OcrEngine.IsLanguageSupported(language))
                {
                    engine = OcrEngine.TryCreateFromLanguage(language);
                }
            }
            catch
            {
                // 非法语言标签：回退到用户配置语言 / 默认语言。
            }
        }
        engine ??= OcrEngine.TryCreateFromUserProfileLanguages();
        engine ??= OcrEngine.TryCreateFromLanguage(new Language("en-US"));
        if (engine == null)
        {
            throw new InvalidOperationException("no Windows OCR language pack is installed");
        }

        var ocrResult = await engine.RecognizeAsync(bitmap);
        var builder = new StringBuilder();
        foreach (var line in ocrResult.Lines)
        {
            if (builder.Length > 0) builder.Append('\n');
            builder.Append(line.Text);
        }
        return builder.ToString();
    }
}
