import { useState } from 'react';
import { Image, PlayCircle, Video } from 'lucide-react';
import { toast } from 'sonner';

interface PromptConfig {
  title: string;
  placeholder: string;
  onSubmit: (value: string) => void;
}

interface BlogMediaToolbarProps {
  onInsertSnippet: (snippet: string) => void;
}

function getYouTubeEmbedUrl(urlOrId: string): string {
  if (!urlOrId) return '';
  if (urlOrId.includes('youtube.com/embed/')) return urlOrId;

  let videoId = '';
  try {
    if (urlOrId.includes('youtube.com') || urlOrId.includes('youtu.be')) {
      const url = new URL(urlOrId);
      if (url.hostname.includes('youtu.be')) {
        videoId = url.pathname.slice(1);
      } else {
        videoId = url.searchParams.get('v') || '';
        if (!videoId && url.pathname.startsWith('/embed/')) {
          videoId = url.pathname.split('/')[2] || '';
        }
      }
    } else {
      videoId = urlOrId.trim();
    }
  } catch {
    videoId = urlOrId.trim();
  }

  return videoId ? `https://www.youtube.com/embed/${videoId}` : '';
}

export function BlogMediaToolbar({ onInsertSnippet }: BlogMediaToolbarProps) {
  const [promptConfig, setPromptConfig] = useState<PromptConfig | null>(null);
  const [promptInputValue, setPromptInputValue] = useState('');

  const openPrompt = (config: PromptConfig) => {
    setPromptInputValue('');
    setPromptConfig(config);
  };

  const handleConfirm = () => {
    const trimmed = promptInputValue.trim();
    if (!trimmed || !promptConfig) return;
    promptConfig.onSubmit(trimmed);
    setPromptConfig(null);
  };

  return (
    <>
      <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800">
        <button
          type="button"
          onClick={() =>
            openPrompt({
              title: 'Chèn hình ảnh vào bài viết',
              placeholder: 'Nhập URL hình ảnh (ví dụ: https://.../image.jpg)...',
              onSubmit: (url) =>
                onInsertSnippet(
                  `\n<img src="${url}" alt="Hình ảnh bài viết" class="rounded-xl my-4 mx-auto max-w-full" />\n`,
                ),
            })
          }
          className="p-1 px-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-didongviet-red hover:bg-white dark:hover:bg-slate-900 rounded-md transition-all flex items-center gap-1 cursor-pointer border-none bg-transparent"
          title="Chèn hình ảnh"
        >
          <Image size={12} className="text-emerald-500" />
          <span>Ảnh</span>
        </button>
        <div className="h-3 w-px bg-slate-200 dark:bg-slate-800" />
        <button
          type="button"
          onClick={() =>
            openPrompt({
              title: 'Chèn video MP4 vào bài viết',
              placeholder: 'Nhập URL video (ví dụ: https://.../video.mp4)...',
              onSubmit: (url) =>
                onInsertSnippet(
                  `\n<video src="${url}" controls class="w-full rounded-xl my-4"></video>\n`,
                ),
            })
          }
          className="p-1 px-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-didongviet-red hover:bg-white dark:hover:bg-slate-900 rounded-md transition-all flex items-center gap-1 cursor-pointer border-none bg-transparent"
          title="Chèn video MP4"
        >
          <Video size={12} className="text-blue-500" />
          <span>Video</span>
        </button>
        <div className="h-3 w-px bg-slate-200 dark:bg-slate-800" />
        <button
          type="button"
          onClick={() =>
            openPrompt({
              title: 'Chèn video YouTube vào bài viết',
              placeholder: 'Nhập URL hoặc ID video YouTube...',
              onSubmit: (input) => {
                const embedUrl = getYouTubeEmbedUrl(input);
                if (!embedUrl) {
                  toast.error('Đường dẫn YouTube không hợp lệ!');
                  return;
                }
                onInsertSnippet(
                  `\n<iframe src="${embedUrl}" class="w-full aspect-video rounded-xl my-4" allowfullscreen></iframe>\n`,
                );
              },
            })
          }
          className="p-1 px-2 text-[11px] font-semibold text-slate-600 dark:text-slate-300 hover:text-didongviet-red hover:bg-white dark:hover:bg-slate-900 rounded-md transition-all flex items-center gap-1 cursor-pointer border-none bg-transparent"
          title="Chèn video YouTube"
        >
          <PlayCircle size={12} className="text-red-500" />
          <span>YouTube</span>
        </button>
      </div>

      {promptConfig && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-2xl max-w-md w-full p-6 space-y-4 text-left">
            <div className="space-y-1.5">
              <h4 className="text-sm font-extrabold text-slate-900 dark:text-white uppercase tracking-tight">
                {promptConfig.title}
              </h4>
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Hãy dán liên kết (URL) vào ô bên dưới:
              </p>
            </div>
            <input
              type="text"
              autoFocus
              value={promptInputValue}
              onChange={(e) => setPromptInputValue(e.target.value)}
              placeholder={promptConfig.placeholder}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleConfirm();
                }
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-800 dark:text-slate-100 text-xs font-medium focus:border-didongviet-red outline-none shadow-2xs transition-colors"
            />
            <div className="flex items-center gap-3 pt-2 justify-end">
              <button
                type="button"
                onClick={() => setPromptConfig(null)}
                className="h-8 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-bold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="h-8 px-4 rounded-lg bg-didongviet-red hover:bg-red-700 text-white text-xs font-bold cursor-pointer border-none"
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
