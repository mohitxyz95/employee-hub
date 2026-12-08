import { mediaUrl } from '../api/axiosClient';
import type { MediaFile } from '../types';

interface AvatarProps {
  photo?: MediaFile | null;
  firstName?: string;
  lastName?: string;
  size?: number; // pixels
}

export default function Avatar({ photo, firstName = '', lastName = '', size = 40 }: AvatarProps) {
  const url = mediaUrl(photo?.formats?.thumbnail?.url ?? photo?.url);
  const initials = `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || '?';
  const style = { width: size, height: size, fontSize: size * 0.38 };

  if (url) {
    return (
      <img
        src={url}
        alt={`${firstName} ${lastName}`}
        style={style}
        className="shrink-0 rounded-full object-cover"
      />
    );
  }

  return (
    <div
      style={style}
      className="flex shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold text-indigo-700"
    >
      {initials}
    </div>
  );
}