import { File, FileArchive, FileAudio, FileImage, FileLock2, FileText, FileVideo } from 'lucide-react';

export function FileIcon({ mime = '', name = '' }: { mime?: string; name?: string }) {
  const Icon = name.endsWith('.cvlt')
    ? FileLock2
    : mime.startsWith('image/')
      ? FileImage
      : mime.startsWith('video/')
        ? FileVideo
        : mime.startsWith('audio/')
          ? FileAudio
          : /zip|rar|7z|tar|gzip/.test(mime)
            ? FileArchive
            : mime.startsWith('text/') || /pdf|word|document|sheet|presentation/.test(mime)
              ? FileText
              : File;
  return (
    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground">
      <Icon className="h-4 w-4" />
    </div>
  );
}
