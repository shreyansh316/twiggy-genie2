import { ImageResponse } from "next/og";
import { lampTileSvg } from "@/components/brand/Lamp";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const svg = lampTileSvg(180).replace('rx="12"', 'rx="0"');

export default function AppleIcon() {
  return new ImageResponse(
    (
      // eslint-disable-next-line @next/next/no-img-element
      <img alt="" width={180} height={180} src={`data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`} />
    ),
    size,
  );
}
