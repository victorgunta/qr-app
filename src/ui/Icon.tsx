import Svg, { Circle, Path, Rect } from 'react-native-svg';

const shapes = {
  back: <Path d="M19 12H5M11 6l-6 6 6 6" />,
  call: (
    <Path d="M7 4h3l1.5 4-2 1.5a10 10 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15 15 0 0 1 5 6a2 2 0 0 1 2-2z" />
  ),
  close: <Path d="M6 6l12 12M18 6 6 18" />,
  copy: (
    <>
      <Rect x="8.5" y="8.5" width="11" height="11" rx="2" />
      <Path d="M15.5 5.5v-1h-11v11h1" />
    </>
  ),
  edit: <Path d="M5 19l1-4L16 5l3 3L9 18zM14 7l3 3" />,
  history: (
    <>
      <Circle cx="12" cy="12" r="8.5" />
      <Path d="M12 7v5l3.5 2" />
    </>
  ),
  keep: <Path d="M7 4h10v16l-5-4-5 4z" />,
  light: <Path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  photo: (
    <>
      <Rect x="4" y="5" width="16" height="14" rx="2" />
      <Path d="M5 17l5-5 4 4 2-2 3 3" />
      <Circle cx="15.5" cy="9" r="1.2" />
    </>
  ),
  qr: (
    <>
      <Rect x="4.5" y="4.5" width="5.5" height="5.5" rx="1" />
      <Rect x="14" y="4.5" width="5.5" height="5.5" rx="1" />
      <Rect x="4.5" y="14" width="5.5" height="5.5" rx="1" />
      <Path d="M14 14h2v2M19.5 14v2M14 19.5h2M19.5 19.5h-.1" />
    </>
  ),
  save: <Path d="M12 4v11M8 11.5l4 4 4-4M5 20h14" />,
  share: <Path d="M12 15V4M8 7.5 12 3.5l4 4M5 12v8h14v-8" />,
  type: <Path d="M5 6h14M12 6v13M9 19h6M5 6v2.5M19 6v2.5" />,
  tick: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
};

export type IconName = keyof typeof shapes;

type Props = { name: IconName; color: string; size?: number; filled?: boolean };

export function Icon({ name, color, size = 22, filled = false }: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? color : 'none'}
      stroke={color}
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round">
      {shapes[name]}
    </Svg>
  );
}
