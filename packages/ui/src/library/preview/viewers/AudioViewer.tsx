/** 音频查看器：使用原生 audio 控件，并显示文件名。 */
export function AudioViewer({ url, fileName }: { url: string; fileName: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 px-6">
      <p className="text-ui-base font-medium text-foreground">{fileName}</p>
      <audio src={url} controls className="w-full max-w-lg" aria-label={fileName} />
    </div>
  );
}
