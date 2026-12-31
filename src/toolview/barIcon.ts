import { Skia } from "@shopify/react-native-skia";

const SIDE_PX = 78;

const drawn = new Map<string, string>();

function draw(svg: string): string {
  const picture = Skia.SVG.MakeFromString(svg);
  const surface = Skia.Surface.Make(SIDE_PX, SIDE_PX);
  if (!picture || !surface) {
    return "";
  }
  surface.getCanvas().drawSvg(picture, SIDE_PX, SIDE_PX);
  return surface.makeImageSnapshot().encodeToBase64();
}

export function drawBarIcon(svg: string): string {
  const known = drawn.get(svg);
  if (known !== undefined) {
    return known;
  }
  const png = draw(svg);
  drawn.set(svg, png);
  return png;
}
