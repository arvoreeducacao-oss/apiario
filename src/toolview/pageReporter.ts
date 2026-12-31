import type { ToolId } from "@/tools/tools";

export type PageReport = {
  title: string;
  heading: string;
  url: string;
  background: string;
  painted: boolean;
};

const PAGE_HEADINGS: Record<ToolId, readonly string[]> = {
  hive: ["#seatTitle", "h1"],
  polen: [".mobile-title .mt"],
  propolis: [".title-input", ".crumb b", "h1"],
};

export const reportPageScript = (tool: ToolId) => `
(function () {
  if (window.__toolsAppReporter) { return true; }
  window.__toolsAppReporter = true;
  var last = "";
  var headings = ${JSON.stringify(PAGE_HEADINGS[tool] ?? ["h1"])};
  function heading() {
    for (var i = 0; i < headings.length; i++) {
      var nodes = document.querySelectorAll(headings[i]);
      for (var j = 0; j < nodes.length; j++) {
        var text = (nodes[j].value || nodes[j].textContent || "").trim();
        var box = nodes[j].getBoundingClientRect();
        if (text && box.width > 0 && getComputedStyle(nodes[j]).visibility === "visible") {
          return text.slice(0, 120);
        }
      }
    }
    return "";
  }
  function background() {
    var nodes = [document.body, document.documentElement];
    var stack = document.elementsFromPoint(window.innerWidth / 2, 2);
    nodes = stack.concat(nodes);
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i]) { continue; }
      var color = getComputedStyle(nodes[i]).backgroundColor;
      if (color && color !== "transparent" && !/,\\s*0\\)$/.test(color)) {
        var canvas = document.createElement("canvas");
        canvas.width = canvas.height = 1;
        var context = canvas.getContext("2d");
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        var data = context.getImageData(0, 0, 1, 1).data;
        if (data[3] === 255) { return "rgb(" + data[0] + ", " + data[1] + ", " + data[2] + ")"; }
      }
    }
    return "";
  }
  var hasPaint = false;
  function painted() {
    hasPaint = hasPaint ||
      document.body.innerText.trim().length > 0 ||
      document.querySelector("img, canvas, svg, input") !== null;
    return hasPaint;
  }
  function report() {
    if (!document.body) { return; }
    var message = JSON.stringify({
      type: "page",
      title: document.title,
      heading: heading(),
      url: location.href,
      background: background(),
      painted: painted()
    });
    if (message !== last) {
      last = message;
      window.ReactNativeWebView.postMessage(message);
    }
  }
  var pace;
  var rest;
  var until = 0;
  function follow(time) {
    until = Math.max(until, Date.now() + time);
    clearInterval(pace);
    clearTimeout(rest);
    pace = setInterval(report, 150);
    rest = setTimeout(function () {
      clearInterval(pace);
      pace = setInterval(report, 1500);
    }, until - Date.now());
  }
  ["click", "popstate"].forEach(function (name) {
    window.addEventListener(name, function () { follow(2000); }, true);
  });
  follow(12000);
  report();
})();
true;
`;

export function isBlockedByAccess({ title }: PageReport): boolean {
  return /^Error\b.*\bCloudflare Access$/.test(title);
}

export function readPageReport(data: string): PageReport | null {
  try {
    const message: unknown = JSON.parse(data);
    if (
      typeof message !== "object" ||
      message === null ||
      !("type" in message) ||
      message.type !== "page"
    ) {
      return null;
    }
    const { title, heading, url, background, painted } = message as Record<
      string,
      unknown
    >;
    if (
      typeof title !== "string" ||
      typeof heading !== "string" ||
      typeof url !== "string" ||
      typeof background !== "string" ||
      typeof painted !== "boolean"
    ) {
      return null;
    }
    return { title: title.trim(), heading: heading.trim(), url, background, painted };
  } catch {
    return null;
  }
}
