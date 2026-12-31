import Svg, { Path } from "react-native-svg";

type IconProps = { size: number; color: string };

export function BackIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="none"
        stroke={color}
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m14.5 5-7 7 7 7"
      />
    </Svg>
  );
}

export function CloseIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Path
        fill={color}
        d="M208.49 191.51a12 12 0 0 1-17 17L128 145l-63.51 63.49a12 12 0 0 1-17-17L111 128 47.51 64.49a12 12 0 0 1 17-17L128 111l63.51-63.52a12 12 0 0 1 17 17L145 128Z"
      />
    </Svg>
  );
}

export function GearIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
        d="M10.4 3h3.2l.6 2.4 1.7 1 2.4-.7 1.6 2.8-1.8 1.7v1.9l1.8 1.7-1.6 2.8-2.4-.7-1.7 1-.6 2.4h-3.2l-.6-2.4-1.7-1-2.4.7-1.6-2.8 1.8-1.7v-1.9L4.1 8.5l1.6-2.8 2.4.7 1.7-1Z"
      />
      <Path
        fill="none"
        stroke={color}
        strokeWidth={2}
        d="M12 8.3a2.85 2.85 0 1 1 0 5.7 2.85 2.85 0 0 1 0-5.7Z"
      />
    </Svg>
  );
}

export function MicIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      <Path
        fill={color}
        d="M128 180a52.06 52.06 0 0 0 52-52V64a52 52 0 0 0-104 0v64a52.06 52.06 0 0 0 52 52ZM100 64a28 28 0 0 1 56 0v64a28 28 0 0 1-56 0Zm40 155.22V240a12 12 0 0 1-24 0v-20.78A92.14 92.14 0 0 1 36 128a12 12 0 0 1 24 0 68 68 0 0 0 136 0 12 12 0 0 1 24 0 92.14 92.14 0 0 1-80 91.22Z"
      />
    </Svg>
  );
}

export function CheckIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="none"
        stroke={color}
        strokeWidth={3.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="m5 12.5 4.6 4.6L19 7.5"
      />
    </Svg>
  );
}

export function DeleteIcon({ size, color }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M9 5.5h10.5a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H9L3 12Zm3 4 5 5m0-5-5 5"
      />
    </Svg>
  );
}

type LineIconProps = IconProps & { paths: readonly string[] };

function LineIcon({ size, color, paths }: LineIconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {paths.map((d) => (
        <Path
          key={d}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          d={d}
        />
      ))}
    </Svg>
  );
}

const MIC_OFF = [
  "M9 9.5V11a3 3 0 0 0 4.9 2.3M15 10.5V6a3 3 0 0 0-5.7-1.3",
  "M5.5 11a6.5 6.5 0 0 0 10.6 5M18.5 11a6.4 6.4 0 0 1-.6 2.7M12 17.5V21M4 3.5l16 17",
] as const;
const SPEAKER = [
  "M4 9.5v5h3.2L12 18.5v-13L7.2 9.5Z",
  "M15.5 9a4.2 4.2 0 0 1 0 6M18.2 6.5a7.8 7.8 0 0 1 0 11",
] as const;
const KEYBOARD = [
  "M5 6.5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z",
  "M7 10.4h.01M10.3 10.4h.01M13.7 10.4h.01M17 10.4h.01M8.5 14h7",
] as const;
const HANG_UP = [
  "M3.2 13.6c4.9-4.8 12.7-4.8 17.6 0 .5.5.6 1.3.2 1.9l-1 1.5c-.3.5-1 .7-1.5.4l-2.7-1.2c-.5-.2-.8-.7-.7-1.3l.2-1.5a10.6 10.6 0 0 0-6.6 0l.2 1.5c.1.6-.2 1.1-.7 1.3l-2.7 1.2c-.5.3-1.2.1-1.5-.4l-1-1.5c-.4-.6-.3-1.4.2-1.9Z",
] as const;
const SEND = ["M12 19V5M5.5 11.5 12 5l6.5 6.5"] as const;

export const MicOffIcon = (props: IconProps) => <LineIcon {...props} paths={MIC_OFF} />;
export const SpeakerIcon = (props: IconProps) => <LineIcon {...props} paths={SPEAKER} />;
export const KeyboardIcon = (props: IconProps) => <LineIcon {...props} paths={KEYBOARD} />;
export const HangUpIcon = (props: IconProps) => <LineIcon {...props} paths={HANG_UP} />;
export const SendIcon = (props: IconProps) => <LineIcon {...props} paths={SEND} />;
