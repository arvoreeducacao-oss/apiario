import { toolForHost } from "@/toolview/navigation";

import { demoWidgets } from "./widgets";

const NOW = Date.UTC(2027, 0, 5, 13);

test("every widget of the demo has something to show in each size", () => {
  for (const { view } of demoWidgets(NOW)) {
    expect(view.readAt).toBe("2027-01-05T13:00:00.000Z");
    for (const face of Object.values(view.faces)) {
      expect(face.length).toBeGreaterThan(0);
    }
  }
});

test("the widgets of the demo have their own ids", () => {
  const ids = demoWidgets(NOW).map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});

test("every link of the demo opens a tool of the app", () => {
  const links = demoWidgets(NOW).flatMap(({ view }) => [
    view.link,
    ...Object.values(view.faces).flatMap((face) =>
      face.flatMap((piece) => {
        if (piece.type === "next") {
          return [piece.button?.link ?? null];
        }
        return piece.type === "list" ? piece.rows.map(({ link }) => link) : [];
      }),
    ),
  ]);
  for (const link of links) {
    expect(link && toolForHost(new URL(link).host)).toBeTruthy();
  }
});
