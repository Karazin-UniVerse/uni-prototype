const sessionClips = /* @__PURE__ */ new Map();
let clipDatabase;
function openClips() {
  if (!clipDatabase)
    clipDatabase = new Promise((resolve, reject2) => {
      const req = indexedDB.open("universe-canvas-media", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("clips");
      req.onerror = () => reject2(req.error);
      req.onsuccess = () => {
        const db = req.result;
        db.onversionchange = () => {
          db.close();
          clipDatabase = null;
        };
        resolve(db);
      };
    });
  return clipDatabase;
}
async function clipStore(method, key, blob) {
  const db = await openClips();
  return new Promise((resolve, reject2) => {
    const tx = db.transaction(
      "clips",
      method === "get" ? "readonly" : "readwrite"
    ), store = tx.objectStore("clips");
    const req = method === "put" ? store.put(blob, key) : store[method](key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject2(tx.error);
  });
}
function forgetClip(key) {
  if (!key) return;
  sessionClips.delete(key);
  clipStore("delete", key).catch(() => {
  });
}
async function inspectClip(file) {
  if (!file.size || file.size > 64 * 1024 * 1024)
    throw Error("\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u043D\u0435\u043F\u043E\u0440\u043E\u0436\u043D\u0456\u0439 \u0444\u0430\u0439\u043B \u0434\u043E 64 \u041C\u0411.");
  const ext = file.name.split(".").pop().toLowerCase();
  const type = file.type || {
    gif: "image/gif",
    webp: "image/webp",
    mp4: "video/mp4",
    webm: "video/webm"
  }[ext];
  if (!["image/gif", "image/webp", "video/mp4", "video/webm"].includes(type))
    return null;
  const blob = file.slice(0, file.size, type);
  if (type.startsWith("video/")) {
    const video = document.createElement("video"), url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject2) => {
        const timer = setTimeout(
          () => reject2(Error("\u041D\u0435 \u0432\u0434\u0430\u043B\u043E\u0441\u044F \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u0438 \u0432\u0456\u0434\u0435\u043E.")),
          15e3
        );
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.onloadeddata = () => {
          clearTimeout(timer);
          video.videoWidth ? resolve() : reject2(Error("\u0424\u0430\u0439\u043B \u043D\u0435 \u043C\u0456\u0441\u0442\u0438\u0442\u044C \u0432\u0456\u0434\u0435\u043E."));
        };
        video.onerror = () => {
          clearTimeout(timer);
          reject2(
            Error(
              "\u0411\u0440\u0430\u0443\u0437\u0435\u0440 \u043D\u0435 \u043F\u0456\u0434\u0442\u0440\u0438\u043C\u0443\u0454 \u0446\u0435\u0439 \u0432\u0456\u0434\u0435\u043E\u043A\u043E\u0434\u0435\u043A. \u0421\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 MP4 (H.264) \u0430\u0431\u043E WebM."
            )
          );
        };
        video.src = url;
      });
    } finally {
      video.onloadeddata = video.onerror = null;
      video.removeAttribute("src");
      video.load();
      URL.revokeObjectURL(url);
    }
  } else {
    const sequence = await openSequence(blob);
    try {
      if (sequence.count === 1 && type === "image/webp" && file.type)
        return null;
      const frame = await sequence.frame(0);
      frame.image.close();
    } finally {
      sequence.close();
    }
  }
  return { blob, type };
}
async function openSequence(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (window.ImageDecoder && await ImageDecoder.isTypeSupported(blob.type)) {
    const decoder = new ImageDecoder({
      data: bytes,
      type: blob.type,
      preferAnimation: true
    });
    try {
      await decoder.tracks.ready;
      const count = decoder.tracks.selectedTrack.frameCount;
      if (!count) throw Error("\u041D\u0435\u043C\u0430\u0454 \u043A\u0430\u0434\u0440\u0456\u0432");
      return {
        count,
        close: () => decoder.close(),
        async frame(i) {
          const { image } = await decoder.decode({ frameIndex: i });
          return {
            image,
            delay: Math.max(16, (image.duration || 1e5) / 1e3)
          };
        }
      };
    } catch (e) {
      decoder.close();
      throw e;
    }
  }
  return unpackSequence(bytes, blob.type);
}
function unpackSequence(b, type) {
  const frames = [], view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (p) => view.getUint16(p, true), u24 = (p) => u16(p) + b[p + 2] * 65536, u32 = (p) => view.getUint32(p, true);
  const str = (p, n) => String.fromCharCode(...b.subarray(p, p + n));
  const size = (f) => f & 128 ? 6 << (f & 7) : 0;
  let width, height;
  if (type === "image/gif" && str(0, 3) === "GIF") {
    let blocks2 = function() {
      while (p < b.length && b[p]) p += 1 + b[p];
      if (p >= b.length) throw Error();
      p++;
    };
    var blocks = blocks2;
    width = u16(6);
    height = u16(8);
    const start = 13 + size(b[10]);
    let p = start, gce = null;
    while (p < b.length) {
      const marker = b[p++];
      if (marker === 59) break;
      if (marker === 33) {
        const label = b[p++], off = p;
        blocks2();
        if (label === 249 && b[off] === 4) gce = b.slice(off - 2, p);
        continue;
      }
      if (marker !== 44) throw Error();
      const left = u16(p), top = u16(p + 2), w = u16(p + 4), h = u16(p + 6), desc2 = b.slice(p - 1, p + 9);
      desc2.fill(0, 1, 5);
      const header = b.slice(0, start);
      header.set(desc2.subarray(5, 9), 6);
      const data2 = p + 9;
      p = data2 + size(b[p + 8]) + 1;
      blocks2();
      const delay = gce ? (gce[4] + 256 * gce[5]) * 10 : 100, dispose = gce ? gce[3] >> 2 & 7 : 0;
      if (gce) gce[3] &= 1;
      frames.push({
        left,
        top,
        w,
        h,
        delay: delay < 20 ? 100 : delay,
        dispose,
        parts: [
          header,
          gce || new Uint8Array(),
          desc2,
          b.subarray(data2, p),
          new Uint8Array([59])
        ]
      });
      gce = null;
    }
  } else if (type === "image/webp" && str(8, 4) === "WEBP") {
    for (let p = 12; p + 8 <= b.length; ) {
      const tag = str(p, 4), n = u32(p + 4), a = p + 8;
      if (a + n > b.length) throw Error();
      if (tag === "VP8X") {
        width = u24(a + 4) + 1;
        height = u24(a + 7) + 1;
      }
      if (tag === "ANMF") {
        const w = u24(a + 6) + 1, h = u24(a + 9) + 1, flags = b[a + 15], payload = b.subarray(a + 16, a + n);
        const hdr = new Uint8Array(30), v = new DataView(hdr.buffer);
        hdr.set([82, 73, 70, 70]);
        v.setUint32(4, 22 + payload.length, true);
        hdr.set([87, 69, 66, 80, 86, 80, 56, 88, 10, 0, 0, 0, 16], 8);
        hdr.set(b.subarray(a + 6, a + 12), 24);
        frames.push({
          w,
          h,
          left: u24(a) * 2,
          top: u24(a + 3) * 2,
          delay: Math.max(16, u24(a + 12)),
          dispose: flags & 1 ? 2 : 0,
          replace: !!(flags & 2),
          parts: [hdr, payload]
        });
      }
      p = a + n + (n & 1);
    }
    if (!frames.length)
      return {
        count: 1,
        close() {
        },
        async frame() {
          return {
            image: await createImageBitmap(new Blob([b], { type })),
            delay: 100
          };
        }
      };
  }
  if (!frames.length || !width || !height || width * height > 16777216)
    throw Error("\u041D\u0435 \u0432\u0434\u0430\u043B\u043E\u0441\u044F \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u0442\u0438 \u043A\u0430\u0434\u0440\u0438 \u0430\u0431\u043E \u0437\u0430\u0432\u0435\u043B\u0438\u043A\u0430 \u0440\u043E\u0437\u0434\u0456\u043B\u044C\u043D\u0456\u0441\u0442\u044C.");
  const surface = document.createElement("canvas");
  surface.width = width;
  surface.height = height;
  const ctx = surface.getContext("2d");
  return {
    count: frames.length,
    close() {
      surface.width = 0;
    },
    async frame(i) {
      const f = frames[i];
      const part = await createImageBitmap(new Blob(f.parts, { type }));
      if (!i) ctx.clearRect(0, 0, width, height);
      const rect = [f.left, f.top, f.w, f.h];
      const saved = f.dispose === 3 ? ctx.getImageData(...rect) : null;
      if (f.replace) ctx.clearRect(...rect);
      ctx.drawImage(part, f.left, f.top);
      part.close();
      const image = await createImageBitmap(surface);
      if (saved) ctx.putImageData(saved, f.left, f.top);
      else if (f.dispose === 2) ctx.clearRect(...rect);
      return { image, delay: f.delay };
    }
  };
}
function useCoverMotion() {
  const read = () => !data.motion || !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [blocked, set] = useState(read);
  useEffect(() => {
    const update = () => set(read()), watch = new MutationObserver(update);
    watch.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"]
    });
    const pref = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    pref?.addEventListener?.("change", update);
    return () => {
      watch.disconnect();
      pref?.removeEventListener?.("change", update);
    };
  }, []);
  return blocked;
}
function ProfileClip({ cover, style }) {
  const el = useRef(null), blocked = useCoverMotion(), [error, fail] = useState("");
  const video = cover.mediaType.startsWith("video/"), stopped = blocked || cover.paused;
  const control = useRef(null);
  const options = useRef({});
  options.current = { stopped, rate: cover.rate || 1 };
  useEffect(() => {
    control.current?.();
  }, [stopped, cover.rate]);
  useEffect(() => {
    let disposed = false, url, sequence, timer, seen = true, ready = false, index = 0, pending = false;
    const node = el.current;
    fail("");
    const canPlay = () => !disposed && !document.hidden && seen && !options.current.stopped;
    async function advance() {
      if (disposed || pending) return;
      pending = true;
      try {
        const t = performance.now(), { image, delay } = await sequence.frame(index);
        try {
          if (disposed) return;
          const w = image.displayWidth || image.width, h = image.displayHeight || image.height;
          if (node.width !== w || node.height !== h) {
            node.width = w;
            node.height = h;
          }
          const ctx = node.getContext("2d");
          ctx.clearRect(0, 0, w, h);
          ctx.drawImage(image, 0, 0, w, h);
        } finally {
          image.close();
        }
        index = (index + 1) % sequence.count;
        ready = true;
        if (sequence.count > 1 && canPlay())
          timer = setTimeout(
            advance,
            Math.max(4, delay / options.current.rate - (performance.now() - t))
          );
      } catch {
        if (!disposed) fail("\u041D\u0435 \u0432\u0434\u0430\u043B\u043E\u0441\u044F \u0432\u0456\u0434\u0442\u0432\u043E\u0440\u0438\u0442\u0438 \u0431\u0430\u043D\u0435\u0440");
      } finally {
        pending = false;
      }
    }
    function update() {
      if (!ready || disposed) return;
      if (video) {
        node.muted = true;
        node.playbackRate = options.current.rate;
        if (canPlay())
          node.play().catch((e) => {
            if (!disposed && e.name !== "AbortError")
              fail("\u0411\u0440\u0430\u0443\u0437\u0435\u0440 \u0437\u0430\u0431\u043B\u043E\u043A\u0443\u0432\u0430\u0432 \u0432\u0456\u0434\u0442\u0432\u043E\u0440\u0435\u043D\u043D\u044F");
          });
        else node.pause();
      } else {
        clearTimeout(timer);
        if (canPlay() && sequence.count > 1 && !pending) advance();
      }
    }
    control.current = update;
    const obs = window.IntersectionObserver ? new IntersectionObserver((entries) => {
      seen = entries[0].isIntersecting;
      update();
    }) : null;
    obs?.observe(node);
    document.addEventListener("visibilitychange", update);
    (async () => {
      const blob = cover.draftBlob || sessionClips.get(cover.mediaKey) || await clipStore("get", cover.mediaKey);
      if (disposed) return;
      if (!blob) throw Error();
      if (video) {
        node.muted = true;
        node.onloadeddata = () => {
          ready = true;
          update();
        };
        node.onerror = () => fail("\u0412\u0456\u0434\u0435\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435");
        url = URL.createObjectURL(blob);
        node.src = url;
      } else {
        sequence = await openSequence(blob);
        if (disposed) {
          sequence.close();
          return;
        }
        await advance();
      }
    })().catch(() => {
      if (!disposed) fail("\u041C\u0435\u0434\u0456\u0430 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435. \u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0442\u0435 \u0444\u0430\u0439\u043B \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E.");
    });
    return () => {
      disposed = true;
      control.current = null;
      obs?.disconnect();
      document.removeEventListener("visibilitychange", update);
      clearTimeout(timer);
      sequence?.close();
      if (video) {
        node.onloadeddata = node.onerror = null;
        node.pause();
        node.removeAttribute("src");
        node.load();
      }
      if (url) URL.revokeObjectURL(url);
    };
  }, [cover.draftBlob, cover.mediaKey, video]);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, video ? /* @__PURE__ */ React.createElement(
    "video",
    {
      ref: el,
      muted: true,
      loop: true,
      playsInline: true,
      preload: "auto",
      disablePictureInPicture: true,
      style
    }
  ) : /* @__PURE__ */ React.createElement("canvas", { ref: el, style }), error && /* @__PURE__ */ React.createElement("span", { className: "clip-error" }, error));
}
function PlaybackSettings({ v, patch }) {
  const blocked = useCoverMotion();
  return /* @__PURE__ */ React.createElement("div", { className: "clip-settings" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("b", null, v.mediaType.split("/")[1].toUpperCase(), " \xB7 \u0411\u0435\u0437 \u0437\u0432\u0443\u043A\u0443"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad clip-pause",
      "aria-pressed": !!v.paused,
      disabled: blocked,
      onClick: () => patch({ paused: !v.paused })
    },
    /* @__PURE__ */ React.createElement(Icon, { k: v.paused ? "play" : "pause", size: 15 }),
    v.paused ? "\u0412\u0456\u0434\u0442\u0432\u043E\u0440\u0438\u0442\u0438" : "\u041F\u0430\u0443\u0437\u0430"
  )), /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "clip-speeds",
      role: "group",
      "aria-label": "\u0428\u0432\u0438\u0434\u043A\u0456\u0441\u0442\u044C \u0432\u0456\u0434\u0442\u0432\u043E\u0440\u0435\u043D\u043D\u044F"
    },
    [0.25, 0.5, 0.75, 1, 1.5, 2].map((n) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: n,
        "data-rate": n,
        "aria-pressed": (v.rate || 1) === n,
        onClick: () => patch({ rate: n })
      },
      n,
      "\xD7"
    ))
  ), /* @__PURE__ */ React.createElement("small", null, blocked ? "\u0410\u043D\u0456\u043C\u0430\u0446\u0456\u0457 \u0432\u0438\u043C\u043A\u043D\u0435\u043D\u043E \u0432 \u0441\u0438\u0441\u0442\u0435\u043C\u0456 \u0430\u0431\u043E \u0443 \xAB\u0412\u0438\u0433\u043B\u044F\u0434 \u0456 \u0440\u0443\u0445\xBB." : v.paused ? "\u041F\u0456\u0441\u043B\u044F \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F \u0431\u0443\u0434\u0435 \u0432\u0438\u0434\u043D\u043E \u043F\u0435\u0440\u0448\u0438\u0439 \u043A\u0430\u0434\u0440." : "\u0428\u0432\u0438\u0434\u043A\u0456\u0441\u0442\u044C \u0456 \u0440\u0435\u0436\u0438\u043C \u0432\u0456\u0434\u0442\u0432\u043E\u0440\u0435\u043D\u043D\u044F \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u044E\u0442\u044C\u0441\u044F \u0437 \u0431\u0430\u043D\u0435\u0440\u043E\u043C."));
}
const { useState, useEffect, useLayoutEffect, useRef } = React;
Object.assign(icons, {
  edit: "M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4",
  leave: "M10 3H4v18h6M9 12h13m-5-5 5 5-5 5",
  search: "M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0M16 16l6 6",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  sliders: "M3 7h4m4 0h10M3 17h10m4 0h4M11 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0M17 17a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  focus: "M9 2H5Q2 2 2 5v4m13-7h4q3 0 3 3v4M2 15v4q0 3 3 3h4m13-7v4q0 3-3 3h-4M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0",
  play: "M7 4v16l13-8z",
  pause: "M8 5v14M16 5v14",
  reset: "M3 10a9 9 0 1 1 2 8M3 4v6h6"
});
function Icon({ k, size = 19, fill = false }) {
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      "aria-hidden": "true",
      width: size,
      height: size,
      viewBox: "0 0 24 24",
      fill: fill ? "currentColor" : "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ React.createElement("path", { d: icons[k] })
  );
}
let pageRoots = [], boxRoot;
function mount(target, component) {
  let el = $(target);
  if (!el) return;
  let root = ReactDOM.createRoot(el);
  root.render(component);
  return root;
}
function releasePage() {
  pageRoots.forEach((r) => r?.unmount());
  pageRoots = [];
}
function releaseDialog() {
  if (boxRoot) {
    boxRoot.unmount();
    boxRoot = null;
  }
}
dialog.addEventListener("close", () => {
  if (!dialog.open) releaseDialog();
});
function box(t, component) {
  modal(t, '<div id="component"></div>');
  boxRoot = mount("#component", component);
}
const focusBox = () => box("\u0427\u0430\u0441 \u0434\u043B\u044F \u0444\u043E\u043A\u0443\u0441\u0443", /* @__PURE__ */ React.createElement(Focus, null)), customize = () => box("\u0412\u0438\u0433\u043B\u044F\u0434 \u0456 \u0440\u0443\u0445", /* @__PURE__ */ React.createElement(Preferences, null)), palette = () => box("\u0428\u0432\u0438\u0434\u043A\u0438\u0439 \u043F\u043E\u0448\u0443\u043A", /* @__PURE__ */ React.createElement(Palette, null));
function later(fn) {
  return () => setTimeout(() => {
    closeBox();
    fn();
  }, 0);
}
const accents = [
  ["#6448e4", "#eeeaff", "#baaaff"],
  ["#007965", "#d8f7ef", "#72e1c7"],
  ["#b3356c", "#ffecf4", "#ff9dcc"],
  ["#245ace", "#e6efff", "#95bbff"]
];
function appearance() {
  delete document.body.dataset.wall;
  for (const k of [
    "ui-font",
    "title-font",
    "corner",
    "control-corner",
    "card-paint",
    "frost",
    "wall-paint",
    "cycle"
  ])
    document.body.style.removeProperty("--" + k);
  document.body.classList.toggle("dark", data.dark);
  document.body.classList.toggle("notion", data.themeId === 2);
  for (const k of [
    "bg",
    "paper",
    "ink",
    "sub",
    "line",
    "on-brand",
    "on-accent"
  ])
    document.body.style.removeProperty("--" + k);
  document.body.dataset.scheme = themeList[data.themeId].key;
  document.body.dataset.jinxArt = data.jinxArt || "alpha";
  paintArtwork(data.artStrength?.[document.body.dataset.scheme] ?? 100);
  let [color, soft, light] = accents[data.accent], s = document.body.style;
  const preset = {
    black: ["#414146", "#26262a", "#efefef"],
    snow: ["#25262b", "#eceef2", "#fafafa"],
    notion: ["#316ca6", "#313131", "#abcaff"],
    gold: ["#825600", "#fff3d2", "#ffcf5b"],
    vice: ["#b72378", "#522044", "#ff91cb"],
    jinx: data.dark ? ["#355887", "#25364c", "#85dafa"] : ["#19334c", "#e9e4dd", "#90b5cd"],
    cyber: ["#796100", "#393515", "#ffe630"]
  }[themeList[data.themeId].key];
  if (preset && (data.accent === 0 || themeList[data.themeId].key === "gold")) [color, soft, light] = preset;
  document.body.toggleAttribute("data-neon", themeList[data.themeId].key === "cyber" && data.accent === 0);
  s.setProperty("--brand", color);
  s.setProperty("--a", data.dark ? light : color);
  s.setProperty(
    "--soft",
    data.dark && !(data.accent === 0 && ["black", "notion"].includes(document.body.dataset.scheme)) ? "color-mix(in srgb," + color + " 22%,var(--paper))" : soft
  );
  const current = themeList[data.themeId];
  if (current.key === "custom") paintCustom(current);
  else {
    s.setProperty("--ui-font", prismFont(current.font));
    s.setProperty("--title-font", prismFont(current.heading));
  }
  document.body.classList.toggle("still", !data.motion);
  document.body.classList.toggle("compact", data.compact);
  if (document.body.dataset.scheme !== "custom") window.dispatchEvent(new Event("universe-appearance"));
}
function mountPage() {
  appearance();
  if ($("#productivity")) mountProductivity($("#productivity"));
  pageRoots = [
    mount("#uni-hub", /* @__PURE__ */ React.createElement(ProjectSpaces, null)),
    mount("#widgets", /* @__PURE__ */ React.createElement(Dashboard, null)),
    mount("#planner", /* @__PURE__ */ React.createElement(Planner, null)),
    mount("#grade-lab", /* @__PURE__ */ React.createElement(GradeLab, null)),
    mount("#detail-view", /* @__PURE__ */ React.createElement(DetailView, null)),
    mount("#account", /* @__PURE__ */ React.createElement(Account, null)),
    mount("#sign-in", /* @__PURE__ */ React.createElement(Entrance, null)),
    mount("#sky-control", /* @__PURE__ */ React.createElement(Sky, null))
  ];
  document.querySelectorAll(".tabs").forEach((t) => {
    const x = t.querySelector(".active");
    if (x)
      x.scrollIntoView?.({
        block: "nearest",
        inline: "nearest",
        behavior: "instant"
      });
  });
  if (page === 1 && study === 0) findCards(courseFilter, true);
  if (page === 3 && opp === 0) findCards(offerFilter, false);
  requestAnimationFrame(window.railSync);
  updateDock();
}
function Range({
  label,
  min,
  max,
  value,
  onChange,
  step = 1,
  disabled = false
}) {
  return /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "range",
      "aria-label": label,
      className: "slider",
      min,
      max,
      step,
      value,
      disabled,
      style: { "--p": 100 * (value - min) / (max - min) + "%" },
      onChange: (e) => onChange(+e.target.value)
    }
  );
}
function InkSticker({ design }) {
  return /* @__PURE__ */ React.createElement(
    "svg",
    {
      className: "ink-sticker",
      viewBox: "0 0 160 132",
      "aria-hidden": "true",
      fill: "none",
      strokeLinecap: "round",
      strokeLinejoin: "round"
    },
    /* @__PURE__ */ React.createElement("g", { stroke: "#061627", strokeWidth: "9" }, /* @__PURE__ */ React.createElement("path", { d: "M17 46 38 19 75 22 118 10 141 52 128 98 83 115 36 105Z", fill: "#061d33" }), /* @__PURE__ */ React.createElement("path", { d: "M26 85 10 93m15-6L6 109m122-85 12-12m-5 19 19-5" })),
    /* @__PURE__ */ React.createElement("path", { stroke: "#f6ebd7", strokeWidth: "3", d: "M26 85 10 93m15-6L6 109m122-85 12-12m-5 19 19-5" }),
    /* @__PURE__ */ React.createElement("g", { key: design, className: "ink-drawing", stroke: "#f6ebd7", strokeWidth: "5" }, design === 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { d: "m37 39 24 26m1-29L36 67m54-25 24 18m0-24L89 65M33 78Q82 124 126 67" }), /* @__PURE__ */ React.createElement("path", { stroke: "#dc517c", d: "M52 84l-5 15m23-7-2 15m20-18 4 15m13-24 7 11M52 16l9-10 8 10 10-11 8 11" })) : design === 1 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { d: "M77 99 37 62Q21 34 48 31q14-3 30 17 18-33 39-15 19 16-4 36Z" }), /* @__PURE__ */ React.createElement("path", { stroke: "#dc517c", d: "m81 40-14 23 22-6-11 33M18 74l26-16m65 22 28-17" })) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { d: "M39 54 32 18l33 20q16-6 32-2l24-22-4 41q23 38-38 48-54-6-40-49Z" }), /* @__PURE__ */ React.createElement("path", { stroke: "#dc517c", d: "m49 57 17 12m0-14L51 69m42-5q9-15 18-2M69 81l9 6 10-8M21 68l22 6m-24 9 22-3m78-8 21-7m-19 15 20 4" }))),
    /* @__PURE__ */ React.createElement("path", { fill: "#dc517c", d: "M134 83l5 11 13 2-11 7 2 14-10-9-12 5 6-12-8-10 13 3Z" }),
    /* @__PURE__ */ React.createElement("g", { fill: "#f6ebd7" }, /* @__PURE__ */ React.createElement("circle", { cx: "13", cy: "47", r: "4" }), /* @__PURE__ */ React.createElement("circle", { cx: "21", cy: "34", r: "2" }), /* @__PURE__ */ React.createElement("circle", { cx: "106", cy: "119", r: "3" }))
  );
}
function ThemeSignal() {
  const [key, scheme] = useState(document.body.dataset.scheme);
  const [ink, changeInk] = useState(data.inkSticker ?? 0);
  const [metric, changeMetric] = useState(data.hudMetric ?? 0);
  useEffect(() => {
    const sync = () => scheme(document.body.dataset.scheme);
    sync();
    window.addEventListener("universe-appearance", sync);
    return () => window.removeEventListener("universe-appearance", sync);
  }, []);
  if (key === "jinx") return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "sticker-switch",
      title: "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0433\u0440\u0430\u0444\u0456\u0442\u0456",
      "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0433\u0440\u0430\u0444\u0456\u0442\u0456",
      onClick: () => {
        data.inkSticker = (ink + 1) % 3;
        changeInk(data.inkSticker);
        save();
      }
    },
    /* @__PURE__ */ React.createElement(InkSticker, { design: ink }),
    /* @__PURE__ */ React.createElement("span", null, "\u21BB")
  );
  const submitted = taskIds.filter(done).length;
  if (key === "gold") return /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "gold-progress",
      onClick: later(() => go(1, 1)),
      title: "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043F\u043B\u0430\u043D\u0435\u0440"
    },
    /* @__PURE__ */ React.createElement("svg", { width: "33", height: "33", viewBox: "0 0 40 40", "aria-hidden": "true", fill: "none", strokeWidth: "3" }, /* @__PURE__ */ React.createElement("circle", { cx: "20", cy: "20", r: "17", stroke: "#ffffff38" }), /* @__PURE__ */ React.createElement("circle", { cx: "20", cy: "20", r: "17", stroke: "#ffcf5b", pathLength: "100", strokeDasharray: 100 * submitted / taskIds.length + " 100", transform: "rotate(-90 20 20)", strokeLinecap: "round" }), /* @__PURE__ */ React.createElement("path", { stroke: "#ffcf5b", d: "M13 20l5 5 9-10", strokeLinecap: "round" })),
    /* @__PURE__ */ React.createElement("span", null, "\u0417\u0434\u0430\u043D\u043E \u0440\u043E\u0431\u0456\u0442", /* @__PURE__ */ React.createElement("b", null, submitted, " \u0437 ", taskIds.length)),
    /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 15 })
  );
  if (key !== "cyber") return null;
  const stats = [
    ["\u0417\u0434\u0430\u043D\u043E", submitted, taskIds.length],
    ["\u0423 \u0440\u043E\u0431\u043E\u0442\u0456", taskIds.filter((t) => planStatus(t) === 1).length, taskIds.length],
    ["\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B", Math.round(grades.reduce((a, b) => a + b, 0) / grades.length * 10) / 10, 20]
  ];
  const [label, value, total] = stats[metric];
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "cyber-hud",
      title: "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u043F\u043E\u043A\u0430\u0437\u043D\u0438\u043A",
      "aria-label": label + " " + value + " \u0437 " + total + ". \u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u043F\u043E\u043A\u0430\u0437\u043D\u0438\u043A",
      onClick: () => {
        data.hudMetric = (metric + 1) % stats.length;
        changeMetric(data.hudMetric);
        save();
      }
    },
    /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 64 64", width: "52", height: "52", "aria-hidden": "true", fill: "none" }, /* @__PURE__ */ React.createElement("circle", { cx: "32", cy: "32", r: "29", stroke: "#61e2f5", strokeWidth: "3", strokeDasharray: "1 5" }), /* @__PURE__ */ React.createElement("circle", { className: "hud-sweep", cx: "32", cy: "32", r: "23", stroke: "#ffe630", strokeWidth: "2", strokeDasharray: "32 14 5 21" }), /* @__PURE__ */ React.createElement("path", { stroke: "#64e9f4", d: "M22 32h20m-10-10v20" }), /* @__PURE__ */ React.createElement("circle", { cx: "32", cy: "32", r: "5", stroke: "#ffe630" })),
    /* @__PURE__ */ React.createElement("span", { key: metric, "aria-live": "polite" }, label, /* @__PURE__ */ React.createElement("b", null, value, " / ", total), /* @__PURE__ */ React.createElement("span", { className: "hud-level" }, Array.from({ length: 12 }, (_, n) => /* @__PURE__ */ React.createElement("i", { key: n, className: n < Math.round(12 * value / total) ? "lit" : "" })))),
    /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 15 })
  );
}
function Sky() {
  function localHour() {
    let t = /* @__PURE__ */ new Date();
    return t.getHours() + t.getMinutes() / 60;
  }
  const [hour, set] = useState(localHour);
  useEffect(() => {
    let id = setInterval(() => set(localHour()), 3e4);
    return () => clearInterval(id);
  }, []);
  useLayoutEffect(() => {
    const hero = $(".scenery"), night = Math.max(
      0,
      Math.min(1, Math.max((hour - 17) / 4, (8 - hour) / 3))
    ), warm = Math.max(
      0,
      1 - Math.min(Math.abs(hour - 18), Math.abs(hour - 7)) / 3
    );
    hero.style.setProperty("--dusk", (night * 0.38).toFixed(3));
    hero.style.setProperty("--amber", (warm * 0.16).toFixed(3));
  }, [hour]);
  return /* @__PURE__ */ React.createElement(ThemeSignal, null);
}
function Week() {
  let d = day - Math.floor(day / 7) * 7, first = day - d;
  function move(n) {
    day += n;
    setTimeout(render, 0);
  }
  return /* @__PURE__ */ React.createElement("div", { className: "bar weekday" }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0442\u0438\u0436\u0434\u0435\u043D\u044C", onClick: () => move(-7) }, /* @__PURE__ */ React.createElement(Icon, { k: "left", size: 16 })), /* @__PURE__ */ React.createElement("small", null, fmt(first), " \u2014 ", fmt(first + 6)), /* @__PURE__ */ React.createElement("button", { "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u0442\u0438\u0436\u0434\u0435\u043D\u044C", onClick: () => move(7) }, /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 16 }))), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => move(-day) }, "\u0421\u044C\u043E\u0433\u043E\u0434\u043D\u0456"));
}
function Graph({ off = [] }) {
  const [idx, set] = useState(
    off.includes(1) ? ids.find((i) => !off.includes(i)) : 1
  );
  return /* @__PURE__ */ React.createElement("div", { className: "gradesChart" }, /* @__PURE__ */ React.createElement("div", { className: "bars" }, grades.map(
    (g, i) => !off.includes(i) && /* @__PURE__ */ React.createElement(
      "button",
      {
        key: i,
        "aria-label": courses[i] + " " + g + " \u0437 20",
        "aria-pressed": idx === i,
        onFocus: () => set(i),
        onPointerEnter: () => set(i),
        onClick: () => set(i),
        style: {
          "--h": g / 20 * 82 + "%",
          "--delay": i * 45 + "ms",
          "--tint": colors[i].split(" ")[0]
        }
      },
      /* @__PURE__ */ React.createElement("b", null, g),
      /* @__PURE__ */ React.createElement("span", null, ["\u0410\u0421\u0414", "\u0411\u0414", "\u0406\u041C", "\u0410\u041A", "\u041F\u041E", "\u0424\u0412"][i])
    )
  )), /* @__PURE__ */ React.createElement("button", { className: "line", onClick: () => gradeInfo(idx) }, /* @__PURE__ */ React.createElement(Icon, { k: symbols[idx] }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, courses[idx], /* @__PURE__ */ React.createElement("small", null, topics[idx])), /* @__PURE__ */ React.createElement("span", { className: "score" }, grades[idx], "/20"), /* @__PURE__ */ React.createElement(Icon, { k: "right" })));
}
function listenFavorites(refresh) {
  window.addEventListener("favorites-change", refresh);
  return () => window.removeEventListener("favorites-change", refresh);
}
function useFavorites() {
  return React.useSyncExternalStore(listenFavorites, () => data.fav);
}
function Tickets() {
  const [i, set] = useState(0), saved = useFavorites(), touch = useRef(0);
  function shift(n) {
    set((old) => (old + n + offers.length) % offers.length);
  }
  function bookmark() {
    let arr = saved.includes(i) ? saved.filter((x) => x !== i) : [...saved, i];
    data.fav = arr;
    save();
    window.dispatchEvent(new Event("favorites-change"));
    toast(arr.includes(i) ? "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E \u0432 \u043E\u0431\u0440\u0430\u043D\u043E\u043C\u0443" : "\u0412\u0438\u043B\u0443\u0447\u0435\u043D\u043E \u0437 \u043E\u0431\u0440\u0430\u043D\u043E\u0433\u043E");
  }
  return /* @__PURE__ */ React.createElement("div", { className: "tickets" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      key: i,
      className: "ticket",
      style: { background: colors[i].split(" ")[0] },
      onTouchStart: (e) => touch.current = e.touches[0].clientX,
      onTouchEnd: (e) => {
        let dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 42) shift(dx > 0 ? -1 : 1);
      }
    },
    /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("span", null, offers[i].type), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "round",
        onClick: bookmark,
        "aria-label": "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C",
        "aria-pressed": saved.includes(i)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "save", fill: saved.includes(i) })
    )),
    /* @__PURE__ */ React.createElement("button", { className: "ticket-title", onClick: later(() => offer(i)) }, offers[i].t, " ", /* @__PURE__ */ React.createElement(Icon, { k: "arrow" })),
    /* @__PURE__ */ React.createElement("p", null, offers[i].org),
    /* @__PURE__ */ React.createElement(RibbonArt, { i })
  ), /* @__PURE__ */ React.createElement("div", { className: "bar pager" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "round",
      "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u044F \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C",
      onClick: () => shift(-1)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "left" })
  ), /* @__PURE__ */ React.createElement("div", { className: "row" }, offers.map((o, j) => /* @__PURE__ */ React.createElement(
    "button",
    {
      "aria-label": o.t,
      className: j === i ? "chosen" : "",
      key: j,
      onClick: () => set(j)
    }
  ))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "round",
      "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0430 \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C",
      onClick: () => shift(1)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "right" })
  )));
}
let clockState = {
  duration: data.minutes * 60,
  remaining: data.minutes * 60,
  end: 0,
  active: false,
  task: -1
};
function clockText(n) {
  return [Math.floor(n / 60), n % 60].map((x) => String(x).padStart(2, "0")).join(":");
}
function tick() {
  let c = clockState;
  if (c.end) {
    c.remaining = Math.max(0, Math.ceil((c.end - Date.now()) / 1e3));
    if (!c.remaining) {
      c.end = 0;
      c.active = false;
      data.sessions = (data.sessions || 0) + 1;
      save();
      burst();
      toast("\u0424\u043E\u043A\u0443\u0441 \u0437\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E. \u0427\u0430\u0441 \u043D\u0430 \u043F\u0435\u0440\u0435\u0440\u0432\u0443!");
    }
  }
  updateDock();
}
function updateDock() {
  let c = clockState, el = $("#dock"), text = clockText(c.remaining);
  el.hidden = !c.active || login || dialog.open;
  if (!el.firstChild)
    el.innerHTML = btn(
      "focusBox()",
      I("focus") + "<span></span>",
      "primary",
      "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0442\u0430\u0439\u043C\u0435\u0440"
    );
  el.querySelector("span").textContent = text + (c.end ? "" : " \xB7 \u041F\u0430\u0443\u0437\u0430");
}
setInterval(tick, 500);
dialog.addEventListener("close", updateDock);
function Focus() {
  let c = clockState;
  const [, refresh] = useState(0), sync = () => refresh((n) => n + 1);
  useEffect(() => {
    let id = setInterval(sync, 500);
    return () => clearInterval(id);
  }, []);
  function resize(m) {
    data.minutes = m;
    save();
    c.duration = c.remaining = m * 60;
    sync();
  }
  function toggle() {
    tick();
    if (c.end) c.end = 0;
    else {
      if (!c.remaining) c.remaining = c.duration;
      c.end = Date.now() + c.remaining * 1e3;
    }
    c.active = true;
    sync();
    updateDock();
  }
  function reset() {
    c.end = 0;
    c.active = false;
    c.remaining = c.duration;
    sync();
    updateDock();
  }
  return /* @__PURE__ */ React.createElement("div", { className: "stack focus" }, /* @__PURE__ */ React.createElement(
    "select",
    {
      "aria-label": "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0434\u043B\u044F \u0444\u043E\u043A\u0443\u0441\u0443",
      value: c.task,
      onChange: (e) => {
        c.task = +e.target.value;
        sync();
      }
    },
    /* @__PURE__ */ React.createElement("option", { value: "-1" }, "\u0421\u0430\u043C\u043E\u0441\u0442\u0456\u0439\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430"),
    tasks.map((t, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, t))
  ), /* @__PURE__ */ React.createElement("div", { className: "dial " + (c.end ? "running" : "") }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 220 220" }, /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "110",
      cy: "110",
      r: "99",
      fill: "none",
      stroke: "var(--line)",
      strokeWidth: "9"
    }
  ), /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "110",
      cy: "110",
      r: "99",
      fill: "none",
      stroke: "var(--a)",
      strokeWidth: "9",
      strokeLinecap: "round",
      pathLength: "100",
      strokeDasharray: "100",
      strokeDashoffset: 100 - 100 * c.remaining / c.duration,
      transform: "rotate(-90 110 110)"
    }
  ), Array.from({ length: 60 }, (_, i) => /* @__PURE__ */ React.createElement(
    "path",
    {
      key: i,
      d: i % 5 ? "M110 21v3" : "M110 21v8",
      stroke: "var(--sub)",
      transform: "rotate(" + i * 6 + " 110 110)"
    }
  ))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, clockText(c.remaining)), /* @__PURE__ */ React.createElement("small", null, c.end ? "\u0423 \u0444\u043E\u043A\u0443\u0441\u0456" : c.active ? "\u041F\u0430\u0443\u0437\u0430" : c.remaining ? "\u0413\u043E\u0442\u043E\u0432\u0456 \u043F\u043E\u0447\u0430\u0442\u0438?" : "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E"))), /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("b", null, "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C"), /* @__PURE__ */ React.createElement("span", null, data.minutes, " \u0445\u0432")), /* @__PURE__ */ React.createElement(
    Range,
    {
      min: 5,
      max: 90,
      step: 5,
      disabled: c.active,
      label: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0444\u043E\u043A\u0443\u0441\u0443",
      value: data.minutes,
      onChange: resize
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "row" }, [5, 15, 25, 45, 60].map((m) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: m,
      disabled: c.active,
      className: m === data.minutes ? "primary grow" : "pad grow",
      onClick: () => resize(m)
    },
    m
  ))), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("button", { className: "primary grow", onClick: toggle }, /* @__PURE__ */ React.createElement(Icon, { k: c.end ? "pause" : "play" }), c.end ? "\u041F\u0430\u0443\u0437\u0430" : c.active ? "\u041F\u0440\u043E\u0434\u043E\u0432\u0436\u0438\u0442\u0438" : "\u041F\u043E\u0447\u0430\u0442\u0438"), /* @__PURE__ */ React.createElement("button", { className: "pad", "aria-label": "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 \u0442\u0430\u0439\u043C\u0435\u0440", onClick: reset }, /* @__PURE__ */ React.createElement(Icon, { k: "reset" }))), /* @__PURE__ */ React.createElement("small", null, c.active ? "\u041C\u043E\u0436\u043D\u0430 \u0437\u0430\u043A\u0440\u0438\u0442\u0438 \u0446\u0435 \u0432\u0456\u043A\u043D\u043E. \u0422\u0430\u0439\u043C\u0435\u0440 \u043F\u0440\u0430\u0446\u044E\u0454, \u0434\u043E\u043A\u0438 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0430 \u0441\u0442\u043E\u0440\u0456\u043D\u043A\u0430." : "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E \u0441\u0435\u0441\u0456\u0439 \u043D\u0430 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457 \xB7 " + (data.sessions || 0)));
}
function Preferences() {
  const [, set] = useState(0);
  function change(k, v) {
    data[k] = v;
    save();
    set((x) => x + 1);
    appearance();
    if (k === "dark") setTimeout(render, 0);
  }
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("h3", null, "\u0422\u0435\u043C\u0430"), /* @__PURE__ */ React.createElement(ThemePicker, { onTheme: () => set((x) => x + 1) }), data.themeId >= builtInCount || themeList[data.themeId].key === "gold" ? /* @__PURE__ */ React.createElement("small", null, "\u0410\u043A\u0446\u0435\u043D\u0442\u0438 \u0446\u0456\u0454\u0457 \u0442\u0435\u043C\u0438 \u043C\u043E\u0436\u043D\u0430 \u0437\u043C\u0456\u043D\u0438\u0442\u0438 \u0432 \u043A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440\u0456.") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h3", null, "\u0410\u043A\u0446\u0435\u043D\u0442"), /* @__PURE__ */ React.createElement("div", { className: "row" }, accents.map(([color], i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "swatch",
      key: i,
      "aria-pressed": data.accent === i,
      style: { background: i === 0 && themeArt[themeList[data.themeId].key] ? themeList[data.themeId].accent : color },
      "aria-label": ["\u0410\u043A\u0446\u0435\u043D\u0442 \u0442\u0435\u043C\u0438", "\u041C\u2019\u044F\u0442\u043D\u0438\u0439", "\u0420\u043E\u0436\u0435\u0432\u0438\u0439", "\u0421\u0438\u043D\u0456\u0439"][i],
      onClick: () => change("accent", i)
    },
    data.accent === i ? "\u2713" : ""
  )))), [
    ["motion", "\u0410\u043D\u0456\u043C\u0430\u0446\u0456\u0457"],
    ["compact", "\u041A\u043E\u043C\u043F\u0430\u043A\u0442\u043D\u0456 \u0441\u043F\u0438\u0441\u043A\u0438"]
  ].map(([k, label]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: k,
      className: "bar switch",
      role: "switch",
      "aria-checked": data[k],
      onClick: () => change(k, !data[k])
    },
    label,
    /* @__PURE__ */ React.createElement("span", null)
  )), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: closeBox }, "\u0413\u043E\u0442\u043E\u0432\u043E"));
}
function Palette() {
  const [q, set] = useState(""), [index, pick] = useState(0);
  let rows = [
    [
      "\u041D\u043E\u0432\u0430 \u0437\u0430\u0434\u0430\u0447\u0430",
      "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0438\u0432\u043D\u0456\u0441\u0442\u044C",
      () => openProductivity("new"),
      "cal"
    ],
    ["\u041F\u043B\u0430\u043D\u0435\u0440 \u0437\u0430\u0432\u0434\u0430\u043D\u044C", "\u0421\u043F\u0438\u0441\u043E\u043A, \u043A\u0430\u043D\u0431\u0430\u043D \u0456 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440", () => go(1, 1), "kanban"],
    ["\u041C\u0456\u0439 \u043F\u0440\u043E\u0444\u0456\u043B\u044C", "\u041E\u0431\u043B\u0456\u043A\u043E\u0432\u0438\u0439 \u0437\u0430\u043F\u0438\u0441", profile, "cap"],
    ["\u041E\u0446\u0456\u043D\u043A\u0438", "\u0414\u0438\u043D\u0430\u043C\u0456\u043A\u0430 \u0443\u0441\u043F\u0456\u0448\u043D\u043E\u0441\u0442\u0456", () => courseGrades(-1), "trend"],
    ...nav.map((x, i) => [
      x,
      "\u0420\u043E\u0437\u0434\u0456\u043B",
      () => go(i),
      navIcons[i]
    ]),
    ["Project Spaces", "\u0420\u043E\u0437\u0434\u0456\u043B", () => go(5), "spaces"],
    ["\u0424\u043E\u043A\u0443\u0441-\u0442\u0430\u0439\u043C\u0435\u0440", "\u0406\u043D\u0441\u0442\u0440\u0443\u043C\u0435\u043D\u0442\u0438", focusBox, "focus"],
    ["\u0412\u0438\u0433\u043B\u044F\u0434 \u0456 \u0440\u0443\u0445", "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F", customize, "sliders"],
    ["\u041E\u0431\u0440\u0430\u043D\u0435", "\u041C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456", () => go(3, 1), "save"],
    ...data.linked ? ids.flatMap((i) => [
      [courses[i], "\u041A\u0443\u0440\u0441", () => course(i), symbols[i]],
      ...courseTasks[i].map((t) => [tasks[t], "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \xB7 " + courses[i], () => assignment(t), "file"])
    ]) : [],
    ...publicOffers.map((o, i) => [o.t, o.org, () => offer(i), "compass"])
  ].filter(
    ([t, s]) => portalLanguage.search(t + " " + s).includes(q.toLowerCase().trim())
  );
  function key(e) {
    if (!rows.length) return;
    if (e.key === "Enter") {
      e.preventDefault();
      later(rows[index][2])();
    } else if (["ArrowDown", "ArrowUp"].includes(e.key)) {
      e.preventDefault();
      pick(
        (index + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length
      );
    }
  }
  useEffect(() => {
    $(".results .picked")?.scrollIntoView?.({ block: "nearest" });
  }, [index, q]);
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      autoFocus: true,
      type: "search",
      "aria-label": "\u041F\u043E\u0448\u0443\u043A",
      placeholder: "\u041A\u0443\u0440\u0441, \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0447\u0438 \u0434\u0456\u044F\u2026",
      value: q,
      onChange: (e) => {
        set(e.target.value);
        pick(0);
      },
      onKeyDown: key
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "results" }, rows.length ? rows.map(([t, s, f, k], i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "line " + (i === index ? "picked" : ""),
      key: t,
      onClick: later(f)
    },
    /* @__PURE__ */ React.createElement(Icon, { k }),
    /* @__PURE__ */ React.createElement("span", { className: "grow" }, t, /* @__PURE__ */ React.createElement("small", null, s)),
    /* @__PURE__ */ React.createElement(Icon, { k: "right" })
  )) : "\u041D\u0456\u0447\u043E\u0433\u043E \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E"), /* @__PURE__ */ React.createElement("small", null, "\u2191 \u2193 \u0412\u0438\u0431\u0440\u0430\u0442\u0438 \xB7 Enter \u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \xB7 Esc \u0417\u0430\u043A\u0440\u0438\u0442\u0438"));
}
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k" && !login) {
    e.preventDefault();
    if (!dialog.open) palette();
  }
});
function burst() {
  if (!data.motion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    return;
  const palette2 = {
    gold: ["#ffcf5b", "#fff0c6", "#e5a933"],
    jinx: ["#183952", "#a42a53", "#6b879e"],
    cyber: ["#ffe630", "#44eef4", "#ff5672"]
  }[document.body.dataset.scheme];
  let p = document.createElement("div");
  p.className = "party";
  (dialog.open ? dialog : document.body).append(p);
  for (let i = 0; i < 34; i++) {
    let dot = document.createElement("i");
    dot.style.background = palette2 ? palette2[i % palette2.length] : colors[i % 6].split(" ")[1];
    dot.style.setProperty("--dx", (Math.random() - 0.5) * 420 + "px");
    dot.style.animationDelay = Math.random() * 0.18 + "s";
    p.append(dot);
  }
  setTimeout(() => p.remove(), 1500);
}
function installRail() {
  const rail = $("#rail"), thumb = rail.firstElementChild, root = document.documentElement;
  let limit = 0, travel = 0, offset = 0, drag = false, lastY = 0;
  function sync() {
    limit = Math.max(0, root.scrollHeight - innerHeight);
    rail.hidden = limit < 1 || dialog.open;
    if (rail.hidden) return;
    let len = rail.clientHeight, h = Math.min(len, Math.max(48, len * innerHeight / root.scrollHeight));
    travel = len - h;
    thumb.style.height = h + "px";
    let p = Math.min(1, Math.max(0, scrollY / limit));
    thumb.style.transform = "translateY(" + travel * p + "px)";
    rail.setAttribute("aria-valuenow", Math.round(p * 100));
    rail.dataset.value = Math.round(p * 100) + "%";
  }
  function slide(y) {
    if (travel > 0)
      window.scrollTo(
        0,
        Math.min(
          1,
          Math.max(0, (y - rail.getBoundingClientRect().top - offset) / travel)
        ) * limit
      );
  }
  rail.onpointerdown = (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    rail.focus({ preventScroll: true });
    drag = true;
    rail.classList.add("dragging");
    rail.setPointerCapture(e.pointerId);
    offset = thumb.contains(e.target) ? e.clientY - thumb.getBoundingClientRect().top : thumb.offsetHeight / 2;
    slide(e.clientY);
  };
  rail.onpointermove = (e) => {
    if (drag) slide(e.clientY);
  };
  rail.onlostpointercapture = rail.onpointercancel = rail.onpointerup = () => {
    drag = false;
    rail.classList.remove("dragging");
  };
  rail.onkeydown = (e) => {
    let k = {
      ArrowUp: -55,
      ArrowDown: 55,
      PageDown: innerHeight * 0.8,
      PageUp: -innerHeight * 0.8,
      Home: -limit,
      End: limit
    }[e.key];
    if (k !== void 0) {
      e.preventDefault();
      window.scrollTo(0, scrollY + k);
    }
  };
  window.addEventListener("resize", sync);
  window.addEventListener("scroll", sync, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(sync).observe(document.body);
  new MutationObserver(sync).observe(dialog, {
    attributes: true,
    attributeFilter: ["open"]
  });
  window.railSync = sync;
  root.classList.add("custom-rail");
  sync();
}
installRail();
document.addEventListener("pointermove", (e) => {
  if (!data.motion || e.pointerType === "touch") return;
  let card = e.target.closest(".poster-card");
  if (!card) return;
  let bounds = card.getBoundingClientRect();
  card.style.setProperty(
    "--mx",
    ((e.clientX - bounds.left) / bounds.width - 0.5) * 20 + "px"
  );
  card.style.setProperty(
    "--my",
    ((e.clientY - bounds.top) / bounds.height - 0.5) * 14 + "px"
  );
});
function effectsEnabled() {
  return data.motion && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}
document.addEventListener("click", (e) => {
  const key = document.body.dataset.scheme;
  if (!["jinx", "cyber"].includes(key) || !effectsEnabled() || !e.detail || !e.target.closest("button:not(:disabled)") || e.target.closest("dialog")) return;
  const fx = document.createElement("div");
  fx.className = "tap-art " + key;
  fx.setAttribute("aria-hidden", "true");
  fx.style.left = e.clientX + "px";
  fx.style.top = e.clientY + "px";
  const count = key === "cyber" ? 4 : 9;
  for (let n = 0; n < count; n++) {
    const bit = document.createElement("i");
    bit.style.setProperty("--turn", n * 360 / count + (key === "cyber" ? 45 : 0) + "deg");
    bit.style.setProperty("--reach", 24 + n % 3 * 8 + "px");
    fx.append(bit);
  }
  document.body.append(fx);
  setTimeout(() => fx.remove(), 600);
}, true);
document.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch" || !["cyber", "jinx"].includes(document.body.dataset.scheme)) return;
  const card = e.target.closest(".dash-card,.hero.scenery,.work-item,.poster-card");
  if (!card || !effectsEnabled()) return;
  const rect = card.getBoundingClientRect();
  card.style.setProperty("--glow-x", e.clientX - rect.left + "px");
  card.style.setProperty("--glow-y", e.clientY - rect.top + "px");
});
function Avatar({ face = data.avatarId, tint = data.paletteId, size = 86 }) {
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      className: "portrait",
      style: {
        ...avatarCSS(tint),
        width: size,
        height: size,
        fontSize: size * 0.34
      }
    },
    face ? /* @__PURE__ */ React.createElement(Icon, { k: avatarFaces[face], size: size * 0.53 }) : "\u0404\u0411"
  );
}
function EditPortrait() {
  const [face, setFace] = useState(data.avatarId), [color, setColor] = useState(data.paletteId);
  function commit() {
    data.avatarId = face;
    data.paletteId = color;
    save();
    setTimeout(() => {
      closeBox();
      render();
      toast("\u0410\u0432\u0430\u0442\u0430\u0440 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E");
    }, 0);
  }
  return /* @__PURE__ */ React.createElement("div", { className: "stack editor" }, /* @__PURE__ */ React.createElement("div", { className: "avatar-preview", key: face + "-" + color }, /* @__PURE__ */ React.createElement(Avatar, { face, tint: color, size: 104 })), /* @__PURE__ */ React.createElement("b", null, "\u0421\u0438\u043C\u0432\u043E\u043B"), /* @__PURE__ */ React.createElement("div", { className: "faces" }, avatarFaces.map((k, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: i,
      "aria-label": avatarName[i],
      "aria-pressed": face === i,
      onClick: () => setFace(i)
    },
    k ? /* @__PURE__ */ React.createElement(Icon, { k, size: 23 }) : "\u0404\u0411"
  ))), /* @__PURE__ */ React.createElement("b", null, "\u041A\u043E\u043B\u0456\u0440"), /* @__PURE__ */ React.createElement("div", { className: "picker" }, colors.map((_, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: i,
      className: "tone",
      style: avatarCSS(i),
      "aria-label": [
        "\u0411\u0443\u0437\u043A\u043E\u0432\u0438\u0439",
        "\u041C\u2019\u044F\u0442\u043D\u0438\u0439",
        "\u0410\u0431\u0440\u0438\u043A\u043E\u0441\u043E\u0432\u0438\u0439",
        "\u0411\u043B\u0430\u043A\u0438\u0442\u043D\u0438\u0439",
        "\u0420\u043E\u0436\u0435\u0432\u0438\u0439",
        "\u0416\u043E\u0432\u0442\u0438\u0439"
      ][i],
      "aria-pressed": i === color,
      onClick: () => setColor(i)
    },
    i === color ? "\u2713" : ""
  ))), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: commit }, "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u0430\u0432\u0430\u0442\u0430\u0440"));
}
const editPhoto = () => box("\u041C\u0456\u0439 \u0430\u0432\u0430\u0442\u0430\u0440", /* @__PURE__ */ React.createElement(EditPortrait, null));
function Starglow() {
  return /* @__PURE__ */ React.createElement("div", { className: "starglow", "aria-hidden": "true" }, Array.from({ length: 36 }, (_, i) => /* @__PURE__ */ React.createElement(
    "i",
    {
      key: i,
      style: {
        left: (i * 37 + 9) % 99 + "%",
        top: (i * i * 17 + 2 * i + 7) % 97 + "%",
        animationDelay: -(i * 0.71) + "s",
        fontSize: (i % 5 === 0 ? 22 : 10) + "px"
      }
    },
    i % 5 === 0 ? "\u2726" : "\u2022"
  )));
}
function Entrance() {
  const [busy, setBusy] = useState(false), [note, showNote] = useState(false), [slide, choose] = useState(0);
  const slides = [
    ["\u041D\u0430\u0432\u0447\u0430\u043D\u043D\u044F", "\u041A\u0443\u0440\u0441\u0438, \u043C\u0430\u0442\u0435\u0440\u0456\u0430\u043B\u0438 \u0439 \u043E\u0446\u0456\u043D\u043A\u0438 \u0432 \u043E\u0434\u043D\u043E\u043C\u0443 \u043C\u0456\u0441\u0446\u0456.", "book"],
    ["\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0438\u0432\u043D\u0456\u0441\u0442\u044C", "\u0417\u0430\u0434\u0430\u0447\u0456, \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440, \u0437\u0432\u0438\u0447\u043A\u0438 \u0442\u0430 \u043F\u0440\u043E\u0433\u0440\u0435\u0441 \u0437\u0430 \u0442\u0438\u0436\u0434\u0435\u043D\u044C.", "cal"],
    ["\u041C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456", "\u041E\u0431\u043C\u0456\u043D\u0438, \u0441\u0442\u0430\u0436\u0443\u0432\u0430\u043D\u043D\u044F \u0439 \u0432\u043E\u043B\u043E\u043D\u0442\u0435\u0440\u0441\u0442\u0432\u043E.", "compass"]
  ];
  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(
      () => {
        login = false;
        navigate(0, 0, true);
      },
      data.motion && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ? 540 : 0
    );
    return () => clearTimeout(id);
  }, [busy]);
  return /* @__PURE__ */ React.createElement("div", { className: "entrance" }, /* @__PURE__ */ React.createElement("section", { className: "welcome-art", "aria-label": "\u0417\u043D\u0430\u0439\u043E\u043C\u0441\u0442\u0432\u043E \u0437 \u043F\u043E\u0440\u0442\u0430\u043B\u043E\u043C" }, /* @__PURE__ */ React.createElement(
    "img",
    {
      className: "campus-shot",
      src: campusPhotos.login,
      width: "960",
      height: "800",
      alt: "\u0413\u043E\u043B\u043E\u0432\u043D\u0438\u0439 \u043A\u043E\u0440\u043F\u0443\u0441 \u041A\u0430\u0440\u0430\u0437\u0456\u043D\u0441\u044C\u043A\u043E\u0433\u043E \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0443"
    }
  ), /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "welcome-wordmark",
      dangerouslySetInnerHTML: { __html: logo }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "intro-tabs" }, slides.map(([t, s, k], i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      "aria-label": t,
      title: t,
      key: i,
      "aria-pressed": i === slide,
      onClick: () => choose(i)
    },
    /* @__PURE__ */ React.createElement(Icon, { k, size: 22 })
  ))), /* @__PURE__ */ React.createElement("div", { className: "intro-copy", key: slide }, /* @__PURE__ */ React.createElement("h2", null, slides[slide][0]), /* @__PURE__ */ React.createElement("p", null, slides[slide][1]))), /* @__PURE__ */ React.createElement("section", { className: "access" }, /* @__PURE__ */ React.createElement("div", { className: "language-switch", role: "group", dangerouslySetInnerHTML: { __html: portalLanguage.controls } }), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "round access-mode",
      "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0442\u0435\u043C\u0443",
      disabled: busy,
      onClick: later(theme)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: data.dark ? "sun" : "moon" })
  ), /* @__PURE__ */ React.createElement("div", { className: "access-pane" }, /* @__PURE__ */ React.createElement("div", { className: "seal" }, /* @__PURE__ */ React.createElement(Icon, { k: "cap", size: 33 })), /* @__PURE__ */ React.createElement("h1", null, "\u0412\u0456\u0442\u0430\u0454\u043C\u043E \u0432 UniVerse"), /* @__PURE__ */ React.createElement("p", null, "\u0421\u0442\u0443\u0434\u0435\u043D\u0442\u0441\u044C\u043A\u0438\u0439 \u043F\u043E\u0440\u0442\u0430\u043B \u0425\u0430\u0440\u043A\u0456\u0432\u0441\u044C\u043A\u043E\u0433\u043E \u043D\u0430\u0446\u0456\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u0433\u043E \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0443 \u0456\u043C\u0435\u043D\u0456 \u0412. \u041D. \u041A\u0430\u0440\u0430\u0437\u0456\u043D\u0430"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary sign-button",
      disabled: busy,
      onClick: () => setBusy(true)
    },
    busy ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("i", { className: "spinner" }), "\u0412\u0456\u0434\u043A\u0440\u0438\u0432\u0430\u0454\u043C\u043E \u043F\u043E\u0440\u0442\u0430\u043B\u2026") : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
      "svg",
      {
        viewBox: "0 0 24 24",
        width: "23",
        height: "23",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "12", r: "12", fill: "white" }),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: "M17 7a7 7 0 1 0 1.7 5H12",
          stroke: "#4285f4",
          strokeWidth: "3",
          fill: "none"
        }
      ),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: "M5 12A7 7 0 0 1 17 7",
          stroke: "#ea4335",
          strokeWidth: "3",
          fill: "none"
        }
      ),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: "M5 12a7 7 0 0 0 11 5.7",
          fill: "none",
          stroke: "#34a853",
          strokeWidth: "3"
        }
      ),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: "M6 8.5a7 7 0 0 0 0 7",
          stroke: "#fbbc05",
          strokeWidth: "3",
          fill: "none"
        }
      )
    ), "\u0423\u0432\u0456\u0439\u0442\u0438 \u0447\u0435\u0440\u0435\u0437 Google", /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 17 }))
  ), /* @__PURE__ */ React.createElement("small", null, "\u0414\u0435\u043C\u043E\u0432\u0445\u0456\u0434 \xB7 \u0431\u0435\u0437 \u043F\u0430\u0440\u043E\u043B\u044F \u0442\u0430 \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u044F \u0434\u043E \u043C\u0435\u0440\u0435\u0436\u0456"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "learn-demo",
      "aria-expanded": note,
      onClick: () => showNote(!note)
    },
    "\u042F\u043A \u043F\u0440\u0430\u0446\u044E\u0454 \u0434\u0435\u043C\u043E?",
    /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 15 })
  ), note && /* @__PURE__ */ React.createElement("div", { className: "notice" }, "\u0412\u0456\u0434\u043A\u0440\u0438\u0454\u0442\u044C\u0441\u044F \u043F\u0440\u043E\u0444\u0456\u043B\u044C \u0432\u0438\u0433\u0430\u0434\u0430\u043D\u043E\u0433\u043E \u0441\u0442\u0443\u0434\u0435\u043D\u0442\u0430. \u0417\u043C\u0456\u043D\u0438 \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u044E\u0442\u044C\u0441\u044F \u043B\u0438\u0448\u0435 \u0432 \u0446\u044C\u043E\u043C\u0443 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0456. \u041A\u043D\u043E\u043F\u043A\u0430 \u0432\u0445\u043E\u0434\u0443 \u043D\u0435 \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0430\u0454\u0442\u044C\u0441\u044F \u0434\u043E Google."))));
}
function PersonBackdrop({ cover }) {
  const pos = cover.x + "% " + cover.y + "%";
  const photo = cover.kind === "gradient" ? null : cover.kind === "photo" ? cover.image : campusPhotos[cover.kind];
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "person-bg",
      "aria-hidden": "true",
      style: {
        background: "linear-gradient(122deg," + cover.a + "," + cover.b + ")",
        "--veil": cover.shade / 100
      }
    },
    cover.kind === "media" ? /* @__PURE__ */ React.createElement(
      ProfileClip,
      {
        cover,
        style: {
          objectPosition: pos,
          transformOrigin: pos,
          transform: "scale(" + cover.zoom / 100 + ")"
        }
      }
    ) : photo ? /* @__PURE__ */ React.createElement(
      "img",
      {
        src: photo,
        alt: "",
        draggable: false,
        style: {
          objectPosition: pos,
          transformOrigin: pos,
          transform: "scale(" + cover.zoom / 100 + ")"
        }
      }
    ) : /* @__PURE__ */ React.createElement(
      "span",
      {
        className: "ribbon-layer",
        dangerouslySetInnerHTML: {
          __html: ribbonArt({ pattern: cover.pattern, artSeed: 57 })
        }
      }
    )
  );
}
function changePersonCover(id) {
  box("\u0411\u0430\u043D\u0435\u0440 \u043F\u0440\u043E\u0444\u0456\u043B\u044E", /* @__PURE__ */ React.createElement(PersonEditor, { id }));
}
function PersonEditor({ id }) {
  const current = data.personCovers?.[id];
  const [v, set] = useState(
    current || {
      kind: "home",
      x: 50,
      y: 50,
      zoom: 100,
      shade: 23,
      a: "#39206c",
      b: "#457fdc",
      pattern: 0
    }
  );
  const [busy, wait] = useState(false), [error, warn] = useState(""), [over, hover] = useState(false);
  const drag = useRef(null), seq = useRef(0);
  const patch = (delta) => set((prev) => ({ ...prev, ...delta }));
  function select(kind) {
    seq.current++;
    wait(false);
    warn("");
    patch({ kind, x: 50, y: 50, zoom: 100 });
  }
  async function loadPhoto(file) {
    if (!file) return;
    const token = ++seq.current;
    wait(true);
    warn("");
    try {
      const media = await inspectClip(file);
      if (token !== seq.current) return;
      if (media) {
        patch({
          kind: "media",
          draftBlob: media.blob,
          mediaType: media.type,
          mediaKey: null,
          rate: 1,
          paused: false,
          x: 50,
          y: 50,
          zoom: 100
        });
        return;
      }
      const image = await localBannerPhoto(file);
      if (token === seq.current)
        patch({ image, kind: "photo", x: 50, y: 50, zoom: 100 });
    } catch (err) {
      if (token === seq.current)
        warn(
          err.message?.includes(" ") && !/[a-z]{6,}/i.test(err.message) ? err.message : "\u041D\u0435 \u0432\u0434\u0430\u043B\u043E\u0441\u044F \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0444\u0430\u0439\u043B. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u0444\u043E\u0440\u043C\u0430\u0442 \u0456 \u0440\u043E\u0437\u043C\u0456\u0440."
        );
    } finally {
      if (token === seq.current) wait(false);
    }
  }
  async function commit(reset) {
    if (busy) return;
    let key = v.mediaKey, temporary = false;
    const moving = !reset && v.kind === "media";
    if (moving && v.draftBlob) {
      wait(true);
      key = nextUID();
      try {
        await clipStore("put", key, v.draftBlob);
      } catch {
        sessionClips.set(key, v.draftBlob);
        temporary = true;
      }
      wait(false);
      if (!dialog.open || !document.querySelector(".person-editor")) {
        forgetClip(key);
        return;
      }
    }
    const prev = data.personCovers || {};
    data.personCovers = { ...prev };
    if (reset) delete data.personCovers[id];
    else
      data.personCovers[id] = {
        ...v,
        image: v.kind === "photo" ? v.image : void 0,
        draftBlob: void 0,
        mediaKey: moving ? key : void 0,
        mediaType: moving ? v.mediaType : void 0
      };
    if (temporary) {
      setTimeout(() => {
        closeBox();
        render();
        toast("\u0421\u0445\u043E\u0432\u0438\u0449\u0435 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435. \u0411\u0430\u043D\u0435\u0440 \u0434\u0456\u044F\u0442\u0438\u043C\u0435 \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
      }, 0);
      return;
    }
    if (!save()) {
      try {
        localStorage.getItem("universe-canvas-1");
      } catch {
        setTimeout(() => {
          closeBox();
          render();
          toast("\u0411\u0430\u043D\u0435\u0440 \u0434\u0456\u044F\u0442\u0438\u043C\u0435 \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
        }, 0);
        return;
      }
      if (moving && v.draftBlob) forgetClip(key);
      data.personCovers = prev;
      warn("\u0417\u0430\u043C\u0430\u043B\u043E \u043C\u0456\u0441\u0446\u044F \u0432 \u0431\u0440\u0430\u0443\u0437\u0435\u0440\u0456. \u0421\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u043C\u0435\u043D\u0448\u0438\u0439 \u0444\u0430\u0439\u043B.");
      return;
    }
    if (current?.mediaKey && current.mediaKey !== data.personCovers[id]?.mediaKey)
      forgetClip(current.mediaKey);
    setTimeout(() => {
      closeBox();
      render();
      toast(reset ? "\u0412\u0456\u0434\u043D\u043E\u0432\u043B\u0435\u043D\u043E \u0441\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u0438\u0439 \u0431\u0430\u043D\u0435\u0440" : "\u0411\u0430\u043D\u0435\u0440 \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E");
    }, 0);
  }
  function start(e) {
    if (v.kind === "gradient") return;
    const el = e.currentTarget, img = el.querySelector("img,video,canvas");
    const iw = img?.naturalWidth || img?.videoWidth || img?.width, ih = img?.naturalHeight || img?.videoHeight || img?.height;
    if (!iw || !ih) return;
    const w = el.clientWidth, h = el.clientHeight, z = Math.max(w / iw, h / ih) * v.zoom / 100;
    drag.current = {
      x: v.x,
      y: v.y,
      left: e.clientX,
      top: e.clientY,
      dx: z * iw - w,
      dy: z * ih - h
    };
    el.setPointerCapture?.(e.pointerId);
  }
  function move(e) {
    const d = drag.current;
    if (!d) return;
    const shift = (value, delta, range) => range < 1 ? value : Math.round(Math.max(0, Math.min(100, value - 100 * delta / range)));
    patch({
      x: shift(d.x, e.clientX - d.left, d.dx),
      y: shift(d.y, e.clientY - d.top, d.dy)
    });
  }
  const slider = (k, label, min, max) => /* @__PURE__ */ React.createElement("label", { className: "person-range" }, /* @__PURE__ */ React.createElement("span", null, label, /* @__PURE__ */ React.createElement("b", null, v[k], "%")), /* @__PURE__ */ React.createElement(
    Range,
    {
      label,
      min,
      max,
      value: v[k],
      onChange: (val) => patch({ [k]: val })
    }
  ));
  return /* @__PURE__ */ React.createElement("div", { className: "person-editor" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "person-preview",
      onPointerDown: start,
      onPointerMove: move,
      onLostPointerCapture: () => drag.current = null,
      onPointerUp: () => drag.current = null,
      onPointerCancel: () => drag.current = null
    },
    /* @__PURE__ */ React.createElement(PersonBackdrop, { cover: v }),
    id === 0 ? /* @__PURE__ */ React.createElement(Avatar, { size: 50 }) : /* @__PURE__ */ React.createElement(HFace, { p: hub.people[id] }),
    /* @__PURE__ */ React.createElement("b", null, hub.people[id].name)
  ), /* @__PURE__ */ React.createElement(
    "label",
    {
      className: "person-drop " + (over ? "over" : ""),
      onDragOver: (e) => {
        e.preventDefault();
        hover(true);
      },
      onDragLeave: () => hover(false),
      onDrop: (e) => {
        e.preventDefault();
        hover(false);
        loadPhoto(e.dataTransfer.files[0]);
      }
    },
    /* @__PURE__ */ React.createElement(
      "input",
      {
        className: "person-file",
        type: "file",
        accept: "image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,.gif,.webp,.mp4,.webm",
        onChange: (e) => {
          loadPhoto(e.target.files[0]);
          e.target.value = "";
        }
      }
    ),
    /* @__PURE__ */ React.createElement(Icon, { k: "edit" }),
    /* @__PURE__ */ React.createElement("span", null, busy ? "\u041F\u0456\u0434\u0433\u043E\u0442\u043E\u0432\u043A\u0430\u2026" : "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438 \u0444\u043E\u0442\u043E \u0430\u0431\u043E \u0432\u0456\u0434\u0435\u043E", /* @__PURE__ */ React.createElement("small", null, "GIF, \u0430\u043D\u0456\u043C\u043E\u0432\u0430\u043D\u0438\u0439 WebP, MP4 \u0430\u0431\u043E WebM \u0434\u043E 64 \u041C\u0411 \xB7 \u0444\u043E\u0442\u043E \u0434\u043E 12 \u041C\u0411"))
  ), /* @__PURE__ */ React.createElement("div", { className: "person-choices" }, [
    ["home", "\u041F\u0430\u043D\u043E\u0440\u0430\u043C\u0430"],
    ["login", "\u041A\u0430\u043C\u043F\u0443\u0441"],
    ["gradient", "\u0413\u0440\u0430\u0434\u0456\u0454\u043D\u0442"],
    ...v.image ? [["photo", "\u041C\u043E\u0454 \u0444\u043E\u0442\u043E"]] : [],
    ...v.draftBlob || v.mediaKey ? [["media", "\u041C\u0435\u0434\u0456\u0430"]] : []
  ].map(([k, t]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: k,
      "data-cover": k,
      "aria-pressed": v.kind === k,
      onClick: () => select(k)
    },
    t
  ))), v.kind === "media" && /* @__PURE__ */ React.createElement(PlaybackSettings, { v, patch }), v.kind === "gradient" ? /* @__PURE__ */ React.createElement("div", { className: "person-tones" }, ["a", "b"].map((k, i) => /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "color",
      "aria-label": "\u041A\u043E\u043B\u0456\u0440 " + (i + 1),
      key: k,
      value: v[k],
      onChange: (e) => patch({ [k]: e.target.value })
    }
  )), /* @__PURE__ */ React.createElement(
    "select",
    {
      "aria-label": "\u0412\u0456\u0437\u0435\u0440\u0443\u043D\u043E\u043A",
      value: v.pattern,
      onChange: (e) => patch({ pattern: +e.target.value })
    },
    weaveNames.map((name, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, name))
  )) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("small", null, "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0437\u043E\u0431\u0440\u0430\u0436\u0435\u043D\u043D\u044F \u0443 \u0440\u0430\u043C\u0446\u0456 \u0430\u0431\u043E \u0437\u043C\u0456\u043D\u0456\u0442\u044C \u043C\u0430\u0441\u0448\u0442\u0430\u0431. \u041A\u0440\u0430\u0457 \u0437\u0430\u043B\u0435\u0436\u0430\u0442\u044C \u0432\u0456\u0434 \u0448\u0438\u0440\u0438\u043D\u0438 \u0435\u043A\u0440\u0430\u043D\u0430."), slider("zoom", "\u041C\u0430\u0441\u0448\u0442\u0430\u0431", 100, 250), slider("x", "\u041F\u043E \u0433\u043E\u0440\u0438\u0437\u043E\u043D\u0442\u0430\u043B\u0456", 0, 100), slider("y", "\u041F\u043E \u0432\u0435\u0440\u0442\u0438\u043A\u0430\u043B\u0456", 0, 100)), slider("shade", "\u0417\u0430\u0442\u0435\u043C\u043D\u0435\u043D\u043D\u044F", 0, 85), error && /* @__PURE__ */ React.createElement("small", { role: "alert" }, error), /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, current ? /* @__PURE__ */ React.createElement("button", { className: "link person-reset", onClick: () => commit(true) }, "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u0438\u0439 \u0431\u0430\u043D\u0435\u0440") : /* @__PURE__ */ React.createElement("button", { className: "link", onClick: closeBox }, "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary person-save",
      disabled: busy,
      onClick: () => commit(false)
    },
    "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u0431\u0430\u043D\u0435\u0440"
  )));
}
function Account() {
  const openSpace = (path) => later(() => {
    hub.actor = 0;
    hubGo(path);
  });
  const skills = hubSkills(primaryStudent);
  const n = taskIds.filter(done).length, progress = Math.round(100 * n / taskIds.length), [stat, selectStat] = useState(0);
  const choices = [
    [
      "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F",
      progress,
      n + " \u0456\u0437 " + taskIds.length + " \u0437\u0434\u0430\u043D\u043E",
      "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F",
      () => go(1, 1)
    ],
    [
      "\u041E\u0446\u0456\u043D\u043A\u0438",
      Math.round(grades.reduce((a, b) => a + b) / 120 * 100),
      (grades.reduce((a, b) => a + b) / 6).toFixed(1) + " \u0456\u0437 20 \u0437\u0430 \u043E\u0441\u0442\u0430\u043D\u043D\u0456\u0439 \u0442\u0438\u0436\u0434\u0435\u043D\u044C",
      "\u0423\u0441\u0456 \u043E\u0446\u0456\u043D\u043A\u0438",
      () => go(1, 2)
    ]
  ];
  const [label, pct, detail2, action, target] = choices[stat];
  function shortcut(k, t, v, fn, i) {
    return /* @__PURE__ */ React.createElement("button", { className: "line", onClick: later(fn) }, /* @__PURE__ */ React.createElement("span", { className: "tile", style: avatarCSS(i) }, /* @__PURE__ */ React.createElement(Icon, { k, size: 21 })), /* @__PURE__ */ React.createElement("span", { className: "grow" }, t, /* @__PURE__ */ React.createElement("small", null, v)), /* @__PURE__ */ React.createElement("span", { className: "chev" }, /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 17 })));
  }
  return /* @__PURE__ */ React.createElement("div", { className: "account" }, /* @__PURE__ */ React.createElement("section", { className: "panel account-hero" }, /* @__PURE__ */ React.createElement("div", { className: "identity-banner" + (data.personCovers?.[0] ? " dressed" : "") }, data.personCovers?.[0] ? /* @__PURE__ */ React.createElement(PersonBackdrop, { cover: data.personCovers[0] }) : /* @__PURE__ */ React.createElement("div", { className: "profile-orbit", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 1200 170", preserveAspectRatio: "xMidYMid slice", fill: "none" }, /* @__PURE__ */ React.createElement("g", { transform: "translate(740 86) rotate(-14)" }, /* @__PURE__ */ React.createElement("g", { className: "orbital-waves", stroke: "currentColor", strokeWidth: "1.15" }, Array.from({ length: 17 }, (_, i) => /* @__PURE__ */ React.createElement(
    "ellipse",
    {
      key: i,
      rx: 205 + i * 8,
      ry: 46 + i * 2.6,
      transform: `rotate(${i * 2.5 - 20})`,
      opacity: 0.21 + Math.abs(i - 8) * 0.035
    }
  )), /* @__PURE__ */ React.createElement("ellipse", { rx: "470", ry: "95", opacity: ".26" }), /* @__PURE__ */ React.createElement("ellipse", { rx: "560", ry: "130", opacity: ".17" }), /* @__PURE__ */ React.createElement("g", { fill: "currentColor", stroke: "none" }, /* @__PURE__ */ React.createElement("circle", { cx: "-205", r: "5", transform: "rotate(-20)" }), /* @__PURE__ */ React.createElement("circle", { cx: "301", r: "3.5", transform: "rotate(10)" }), /* @__PURE__ */ React.createElement("circle", { cy: "-95", r: "4" }))), /* @__PURE__ */ React.createElement("path", { d: "M0 -17 Q1 -1 14 0 Q1 1 0 17 Q-1 1 -14 0 Q-1 -1 0 -17", fill: "currentColor" })))), /* @__PURE__ */ React.createElement("button", { className: "person-edit", onClick: () => changePersonCover(0) }, /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 15 }), " \u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0431\u0430\u043D\u0435\u0440")), /* @__PURE__ */ React.createElement("div", { className: "bio" }, /* @__PURE__ */ React.createElement("button", { className: "avatar-edit", "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0430\u0432\u0430\u0442\u0430\u0440", title: "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0430\u0432\u0430\u0442\u0430\u0440", onClick: editPhoto }, /* @__PURE__ */ React.createElement(Avatar, { size: 96 }), /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 15 }))), /* @__PURE__ */ React.createElement("div", { className: "account-name" }, /* @__PURE__ */ React.createElement("h1", null, primaryStudent.name), /* @__PURE__ */ React.createElement("p", null, /* @__PURE__ */ React.createElement("span", null, "\u041A\u0421-31"), " 3 \u043A\u0443\u0440\u0441 \xB7 \u0424\u0430\u043A\u0443\u043B\u044C\u0442\u0435\u0442 \u043A\u043E\u043C\u043F\u2019\u044E\u0442\u0435\u0440\u043D\u0438\u0445 \u043D\u0430\u0443\u043A")), /* @__PURE__ */ React.createElement("div", { className: "account-links" }, /* @__PURE__ */ React.createElement("button", { className: "account-cv", onClick: openSpace("cv") }, /* @__PURE__ */ React.createElement(Icon, { k: "file", size: 16 }), "\u0420\u0435\u0437\u044E\u043C\u0435"), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: openSpace("person/0") }, "Talent Profile \u2197")))), /* @__PURE__ */ React.createElement("div", { className: "account-grid" }, /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel personal-progress" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u0454 \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F"), /* @__PURE__ */ React.createElement("span", { className: "tag" }, "5 \u0441\u0435\u043C\u0435\u0441\u0442\u0440")), data.linked ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "tabs" }, choices.map((c, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: i,
      className: i === stat ? "active" : "",
      "aria-pressed": i === stat,
      onClick: () => selectStat(i)
    },
    c[0],
    " ",
    /* @__PURE__ */ React.createElement("span", { className: "account-pct" }, c[1], "%")
  ))), /* @__PURE__ */ React.createElement("div", { className: "metric", key: stat }, /* @__PURE__ */ React.createElement("div", { className: "gauge" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 110 110" }, /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "55",
      cy: "55",
      r: "48",
      fill: "none",
      stroke: "var(--line)",
      strokeWidth: "9"
    }
  ), /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "55",
      cy: "55",
      r: "48",
      fill: "none",
      pathLength: "100",
      stroke: "var(--a)",
      strokeWidth: "9",
      strokeDasharray: "100",
      strokeDashoffset: 100 - pct,
      transform: "rotate(-90 55 55)",
      strokeLinecap: "round"
    }
  )), /* @__PURE__ */ React.createElement("b", null, pct, "%")), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, detail2), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: later(target) }, action, /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 16 }))))) : /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: moodle }, "\u041F\u0456\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0438 Moodle")), /* @__PURE__ */ React.createElement("section", { className: "panel account-skills" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u0457 \u043D\u0430\u0432\u0438\u0447\u043A\u0438"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: openSpace("edit") }, /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 14 }), "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438")), /* @__PURE__ */ React.createElement("p", null, primaryStudent.title, " \xB7 ", hubStatuses[primaryStudent.status]), skills.length ? /* @__PURE__ */ React.createElement(HChips, { items: skills, limit: 5 }) : /* @__PURE__ */ React.createElement("small", null, "\u0414\u043E\u0434\u0430\u0439\u0442\u0435 \u043D\u0430\u0432\u0438\u0447\u043A\u0438 \u0434\u043E Talent Profile")), /* @__PURE__ */ React.createElement("section", { className: "panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u0457 \u043C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456"), shortcut(
    "save",
    "\u041E\u0431\u0440\u0430\u043D\u0435",
    "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E \xB7 " + data.fav.length,
    () => go(3, 1),
    2
  ), shortcut(
    "file",
    "\u0417\u0430\u044F\u0432\u043A\u0438",
    "\u041F\u043E\u0434\u0430\u043D\u043E \xB7 " + Object.keys(data.apps).length,
    () => go(3, 2),
    1
  ))), /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F"), shortcut(
    "sliders",
    "\u0412\u0438\u0433\u043B\u044F\u0434 \u0456 \u0440\u0443\u0445",
    "\u041A\u043E\u043B\u0456\u0440, \u0449\u0456\u043B\u044C\u043D\u0456\u0441\u0442\u044C \u0456 \u0430\u043D\u0456\u043C\u0430\u0446\u0456\u0457",
    customize,
    0
  ), shortcut(
    "cap",
    "Moodle",
    data.linked ? "\u041F\u0440\u043E\u0444\u0456\u043B\u044C \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043E" : "\u041F\u0456\u0434\u043A\u043B\u044E\u0447\u0438\u0442\u0438 \u043F\u0440\u043E\u0444\u0456\u043B\u044C",
    moodle,
    3
  ), /* @__PURE__ */ React.createElement("div", { className: "theme-account" }, /* @__PURE__ */ React.createElement("h3", null, "\u0422\u0435\u043C\u0430"), /* @__PURE__ */ React.createElement(ThemePicker, null))), /* @__PURE__ */ React.createElement("section", { className: "panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u041E\u0441\u043E\u0431\u0438\u0441\u0442\u0438\u0439 \u043F\u0440\u043E\u0441\u0442\u0456\u0440"), shortcut(
    "focus",
    "\u0424\u043E\u043A\u0443\u0441-\u0442\u0430\u0439\u043C\u0435\u0440",
    "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E \u0441\u0435\u0441\u0456\u0439 \xB7 " + (data.sessions || 0),
    focusBox,
    1
  ), shortcut(
    "bell",
    "\u0421\u043F\u043E\u0432\u0456\u0449\u0435\u043D\u043D\u044F",
    data.read ? "\u0423\u0441\u0435 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043E" : "\u0404 \u043D\u043E\u0432\u0456 \u043F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u043D\u044F",
    notifications,
    4
  )), /* @__PURE__ */ React.createElement("button", { className: "logout", onClick: later(signOut) }, /* @__PURE__ */ React.createElement(Icon, { k: "leave" }), "\u0412\u0438\u0439\u0442\u0438 \u0437 \u043F\u0440\u043E\u0444\u0456\u043B\u044E"))));
}
const themeArt = {
  dusk: /* @__PURE__ */ React.createElement("g", null, /* @__PURE__ */ React.createElement("circle", { cx: "89", cy: "32", r: "23", fill: "#7060bf" }), /* @__PURE__ */ React.createElement("path", { d: "M71 18a23 23 0 0 1 40 20Q82 39 71 18", fill: "#b2a3ff" }), /* @__PURE__ */ React.createElement("ellipse", { cx: "89", cy: "32", rx: "52", ry: "8", transform: "rotate(-19 89 32)", stroke: "#dfd7ff", strokeWidth: "2", fill: "none" }), /* @__PURE__ */ React.createElement("path", { d: "M31 13v10m-5-5h10m94 22v8m-4-4h8", stroke: "#eeeaff" })),
  black: /* @__PURE__ */ React.createElement("g", { fill: "none", stroke: "#fff" }, [0, 1, 2, 3, 4, 5].map((i) => /* @__PURE__ */ React.createElement("circle", { key: i, cx: "81", cy: "37", r: 24 + i * 6, opacity: 0.58 / (i + 1) })), /* @__PURE__ */ React.createElement("path", { d: "M58 44a24 24 0 1 1 47-7A25 25 0 0 0 58 44", fill: "white" })),
  snow: /* @__PURE__ */ React.createElement("g", null, /* @__PURE__ */ React.createElement("path", { d: "M0 51 55 14 93 48 125 22 160 47V64H0Z", fill: "#e2e4e8" }), /* @__PURE__ */ React.createElement("path", { d: "M0 64 102 8 160 64Z", fill: "#b8bec7" }), /* @__PURE__ */ React.createElement("path", { d: "M102 8 80 64H160Z", fill: "#f4f5f7" }), /* @__PURE__ */ React.createElement("path", { d: "M0 64 43 38 105 64", fill: "#d1d6de" })),
  gold: /* @__PURE__ */ React.createElement("g", null, /* @__PURE__ */ React.createElement("rect", { width: "160", height: "64", fill: "var(--gold-sky,#131824)" }), /* @__PURE__ */ React.createElement("circle", { cx: "111", cy: "29", r: "24", fill: "#ffcf5b" }), /* @__PURE__ */ React.createElement("path", { fill: "var(--gold-back,#293344)", d: "M0 49h40V39h20v-6h10v-5h5v-6h30v6h5v5h10v6h24v8h16v17H0Z" }), /* @__PURE__ */ React.createElement("path", { fill: "var(--gold-front,#191f2b)", d: "M0 45h55v-7h18v-7h34v7h19v8h34v18H0Z" }), Array.from({ length: 17 }, (_, k) => /* @__PURE__ */ React.createElement("path", { key: k, stroke: "#bec6d5", strokeWidth: "1.5", opacity: ".55", d: "M" + (58 + k * 4) + " " + (k < 4 || k > 12 ? 42 : 35) + "V55" })), /* @__PURE__ */ React.createElement("path", { fill: "var(--gold-type,#fff)", d: "M14 15h24v3H14zm0 6h38v2H14z" }), /* @__PURE__ */ React.createElement("rect", { x: "14", y: "29", width: "19", height: "7", rx: "3.5", fill: "#ffcf5b" })),
  vice: /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { fill: "#ffb577", d: "M57 29a24 24 0 0 1 48 0Z" }), [30, 35, 40, 45].map((y, i) => /* @__PURE__ */ React.createElement("path", { key: y, stroke: "#ff72ae", strokeWidth: "3", d: "M" + (57 + i * i) + " " + y + "h" + (48 - 2 * i * i) })), /* @__PURE__ */ React.createElement("path", { fill: "#180e32", d: "M0 45h18v-8h6v7h19v-8h6v11h19v-4h7v6h26v-9h6V28h5v-7h2v7h4v15h5V33h9v7h18v-5h10v30H0Z" }), /* @__PURE__ */ React.createElement("path", { fill: "#140b2a", d: "M23 65Q38 42 38 23L19 34Q21 23 34 20L14 21Q24 11 36 17L29 4Q39 8 40 17Q51 6 62 14L44 20Q57 18 59 32L41 23Q43 44 31 65Z" }), /* @__PURE__ */ React.createElement("path", { stroke: "#55f5ef", d: "M68 52h36m-50 4h31m-8 4h37" })),
  jinx: /* @__PURE__ */ React.createElement("g", null, /* @__PURE__ */ React.createElement("text", { x: "10", y: "47", fill: "#172f48", fontFamily: "Canvas Noir,Georgia", fontSize: "40" }, "Jinx"), /* @__PURE__ */ React.createElement("path", { d: "M5 54 70 40 29 51Z", fill: "#ae214f" })),
  cyber: /* @__PURE__ */ React.createElement("g", { fill: "none" }, /* @__PURE__ */ React.createElement("path", { d: "M0 13h57l10 10h31l8-8h54M0 53h77l8-8h75", stroke: "#4cdbec", strokeWidth: "1" }), /* @__PURE__ */ React.createElement("path", { fill: "#ffe630", d: "M31 44l23-26h18L49 44zm25 0 23-26h9L65 44zm16 0 23-26h36l-6 7h-21L87 44Z" }), /* @__PURE__ */ React.createElement("path", { d: "M0 0h32L22 9H0zm160 64h-56l10-9h46Z", fill: "#ffe630" })),
  notion: /* @__PURE__ */ React.createElement("g", { fill: "#d3d3d3" }, /* @__PURE__ */ React.createElement("rect", { x: "42", y: "10", width: "22", height: "4" }), /* @__PURE__ */ React.createElement("rect", { x: "42", y: "20", width: "76", height: "1", opacity: ".4" }), [28, 39, 50].map((y, k) => /* @__PURE__ */ React.createElement("g", { key: y }, /* @__PURE__ */ React.createElement("rect", { x: "43", y, width: "6", height: "6", rx: "1", fill: k ? "#666" : "#5398d3" }), /* @__PURE__ */ React.createElement("rect", { x: "55", y: y + 2, width: 55 - k * 8, height: "2" }))))
};
const presetHeadings = {
  gold: 7,
  dusk: 0,
  notion: 5,
  black: 7,
  vice: 10,
  jinx: 12,
  snow: 1,
  cyber: 11
};
const themeList = [
  ["gold", "Karazin Gold", "#0e1118", "#191d26", "#ffcf5b", true],
  ["dusk", "Dark", "#131421", "#27283e", "#aa98ff", true],
  ["notion", "Notion Dark", "#191919", "#333333", "#9db7cc", true],
  ["black", "Pure Black", "#000000", "#171717", "#efefef", true],
  ["vice", "Vice City", "#160f29", "#29193f", "#ff91cb", true],
  ["jinx", "Jinx Theme", "#f2ebe1", "#fffaf3", "#19334c", false],
  ["snow", "Pure White", "#ffffff", "#f5f5f5", "#28282c", false],
  ["cyber", "Cyberpunk", "#0c0d11", "#17191e", "#ffe630", true]
].map(([key, name, bg, paper, accent, night]) => ({
  key,
  name,
  font: 0,
  heading: presetHeadings[key],
  bg,
  paper,
  accent,
  night
}));
function setGoldTone(night) {
  data.goldNight = night;
  Object.assign(themeList[0], night ? { night, bg: "#0e1118", paper: "#191d26", accent: "#ffcf5b" } : { night, bg: "#f3f5f8", paper: "#ffffff", accent: "#825600" });
}
setGoldTone(data.goldNight ?? true);
const jinxIndex = themeList.findIndex((t) => t.key === "jinx");
function setJinxTone(night) {
  data.jinxNight = night;
  Object.assign(themeList[jinxIndex], night ? { night, bg: "#10121f", paper: "#1a2031", accent: "#85dafa" } : { night, bg: "#f2ebe1", paper: "#fffaf3", accent: "#19334c" });
}
setJinxTone(data.jinxNight ?? document.documentElement.hasAttribute("data-night-start"));
const builtInCount = themeList.length;
data.myThemes ?? (data.myThemes = []);
themeList.push(...data.myThemes);
if (data.catalogVersion !== 2) {
  if (data.themeId >= 9) data.themeId = builtInCount + data.themeId - 9;
  else if (![1, 2, 3, 6].includes(data.themeId)) data.themeId = 3;
  data.catalogVersion = 2;
}
if (!themeList[data.themeId]) {
  data.themeId = 3;
  data.dark = true;
}
data.dark = themeList[data.themeId].night;
const themeFields = [
  ["bg", "\u0424\u043E\u043D \u0441\u0442\u043E\u0440\u0456\u043D\u043A\u0438"],
  ["paper", "\u041A\u0430\u0440\u0442\u043A\u0438"],
  ["ink", "\u0422\u0435\u043A\u0441\u0442"],
  ["accent", "\u041F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F \u0439 \u0430\u043A\u0446\u0435\u043D\u0442\u0438"],
  ["brand", "\u041A\u043D\u043E\u043F\u043A\u0438"]
];
const validHue = (s) => /^#[0-9a-f]{6}$/i.test(s);
function rgbHex(value, fallback) {
  const raw = value.trim();
  if (validHue(raw)) return raw;
  if (/^#[0-9a-f]{3}$/i.test(raw))
    return "#" + raw.slice(1).split("").map((c) => c + c).join("");
  return raw === "white" ? "#ffffff" : raw === "black" ? "#000000" : fallback;
}
function themeLightness(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function themeRatio(a, b) {
  const x = themeLightness(a), y = themeLightness(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
const contrastInk = (bg) => themeLightness(bg) > 0.179 ? "#000000" : "#ffffff";
const prismFonts = [
  ["\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u0438\u0439", '"Segoe UI Variable Text","Segoe UI",system-ui,sans-serif'],
  ["Arial", "Arial,Helvetica,sans-serif"],
  ["Verdana", "Verdana,Geneva,sans-serif"],
  ["Trebuchet", '"Trebuchet MS",Arial,sans-serif'],
  ["Georgia", 'Georgia,"Times New Roman",serif'],
  ["Cambria", "Cambria,Georgia,serif"],
  ["Consolas", 'Consolas,"Courier New",monospace'],
  ["Segoe UI Display", '"Segoe UI Variable Display","Segoe UI",system-ui,sans-serif'],
  ["Bahnschrift", 'Bahnschrift,"DIN Alternate","Segoe UI",system-ui,sans-serif'],
  ["Segoe UI Black", '"Segoe UI Black","Arial Black","Segoe UI",system-ui,sans-serif'],
  ["Century Gothic", '"Century Gothic","Avenir Next","Trebuchet MS","Segoe UI",sans-serif'],
  ["Bahnschrift SemiCondensed", '"Bahnschrift SemiCondensed",Bahnschrift,"DIN Alternate","Segoe UI",sans-serif'],
  ["Canvas Noir", '"Canvas Noir","Bodoni MT",Cambria,Georgia,serif']
];
const prismModes = [
  ["solid", "\u041E\u0434\u043D\u043E\u0442\u043E\u043D\u043D\u0438\u0439"],
  ["linear", "\u0413\u0440\u0430\u0434\u0456\u0454\u043D\u0442"],
  ["radial", "\u0421\u044F\u0439\u0432\u043E"],
  ["flow", "\u041F\u0435\u0440\u0435\u043B\u0438\u0432"],
  ["aurora", "\u0410\u0432\u0440\u043E\u0440\u0430"]
];
const prismMoving = (t) => ["flow", "aurora"].includes(t.wall);
const prismFont = (i) => prismFonts[i]?.[1] || prismFonts[0][1];
function prismDefaults(t) {
  const dark = t.night;
  return {
    font: 0,
    heading: -1,
    radius: 21,
    buttonRadius: 10,
    glass: 0,
    blur: 0,
    wall: "solid",
    angle: 130,
    speed: 22,
    mid: dark ? "#312657" : "#e1dcff",
    end: dark ? "#073d4b" : "#c4edf4"
  };
}
function prismPaint(t) {
  const gradient = t.wall === "solid" ? t.bg : t.wall === "aurora" || t.wall === "radial" ? "radial-gradient(ellipse 70% 83% at 16% 15%," + t.mid + ",transparent 90%),radial-gradient(ellipse 68% 90% at 89% 81%," + t.end + ",transparent 92%)," + t.bg : "linear-gradient(" + t.angle + "deg," + t.bg + "," + t.mid + " 48%," + t.end + (t.wall === "flow" ? "," + t.mid + "," + t.bg : "") + ")";
  return {
    "--ui-font": prismFont(t.font),
    "--title-font": prismFont(t.heading === -1 ? t.font : t.heading),
    "--corner": t.radius + "px",
    "--control-corner": t.buttonRadius + "px",
    "--card-paint": "color-mix(in srgb," + t.paper + " " + (100 - t.glass) + "%,transparent)",
    "--frost": t.glass && t.blur ? "blur(" + t.blur + "px)" : "none",
    "--wall-paint": gradient,
    "--cycle": t.speed + "s"
  };
}
function prismContrast(t, ink) {
  const bases = t.wall === "solid" ? [t.bg] : [t.bg, t.mid, t.end];
  const mixes = bases.map(
    (c) => "#" + [1, 3, 5].map(
      (i) => Math.round(
        (parseInt(c.slice(i, i + 2), 16) * t.glass + parseInt(t.paper.slice(i, i + 2), 16) * (100 - t.glass)) / 100
      ).toString(16).padStart(2, "0")
    ).join("")
  );
  return Math.min(...[...bases, ...mixes].map((c) => themeRatio(ink, c)));
}
function PrismRange({ k, label, max, min = 0, unit, draft, patch }) {
  return /* @__PURE__ */ React.createElement("label", { className: "prism-range" }, /* @__PURE__ */ React.createElement("span", null, label, /* @__PURE__ */ React.createElement("output", null, draft[k], unit)), /* @__PURE__ */ React.createElement(
    Range,
    {
      min,
      max,
      label,
      value: draft[k],
      onChange: (v) => patch({ [k]: v })
    }
  ));
}
function PrismStyle({ draft, patch }) {
  return /* @__PURE__ */ React.createElement("div", { className: "prism-options" }, ["font", "heading"].map((k) => /* @__PURE__ */ React.createElement("label", { key: k }, k === "font" ? "\u041E\u0441\u043D\u043E\u0432\u043D\u0438\u0439 \u0448\u0440\u0438\u0444\u0442" : "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0438", /* @__PURE__ */ React.createElement(
    "select",
    {
      name: k,
      value: draft[k],
      style: {
        fontFamily: prismFont(
          k === "heading" && draft[k] === -1 ? draft.font : draft[k]
        )
      },
      onChange: (e) => patch({ [k]: +e.target.value })
    },
    k === "heading" && /* @__PURE__ */ React.createElement("option", { value: -1 }, "\u042F\u043A \u043E\u0441\u043D\u043E\u0432\u043D\u0438\u0439"),
    prismFonts.map(([label, font], i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i, style: { fontFamily: font } }, label))
  ))), /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "radius",
      label: "\u041A\u0443\u0442\u0438 \u043A\u0430\u0440\u0442\u043E\u043A",
      max: 34,
      unit: " px",
      ...{ draft, patch }
    }
  ), /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "buttonRadius",
      label: "\u041A\u0443\u0442\u0438 \u043A\u043D\u043E\u043F\u043E\u043A \u0456 \u043F\u043E\u043B\u0456\u0432",
      max: 28,
      unit: " px",
      ...{ draft, patch }
    }
  ), /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "glass",
      label: "\u041F\u0440\u043E\u0437\u043E\u0440\u0456\u0441\u0442\u044C \u043A\u0430\u0440\u0442\u043E\u043A",
      max: 100,
      unit: "%",
      ...{ draft, patch }
    }
  ), draft.glass > 0 && /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "blur",
      label: "\u0420\u043E\u0437\u043C\u0438\u0442\u0442\u044F \u043F\u0456\u0434 \u043A\u0430\u0440\u0442\u043A\u0430\u043C\u0438",
      max: 24,
      unit: " px",
      ...{ draft, patch }
    }
  ));
}
function PrismWall({ draft, codes, patch }) {
  const moving = prismMoving(draft);
  return /* @__PURE__ */ React.createElement("div", { className: "prism-options" }, /* @__PURE__ */ React.createElement("div", { className: "wall-choices" }, prismModes.map(([key, label]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key,
      "data-wall-choice": key,
      "aria-pressed": draft.wall === key,
      onClick: () => patch({ wall: key })
    },
    /* @__PURE__ */ React.createElement(
      "span",
      {
        style: {
          background: prismPaint({ ...draft, wall: key })["--wall-paint"]
        }
      }
    ),
    label
  ))), /* @__PURE__ */ React.createElement("div", null, (draft.wall === "solid" ? ["bg"] : ["bg", "mid", "end"]).map(
    (k, i) => /* @__PURE__ */ React.createElement(
      ColorLine,
      {
        key: k,
        name: k,
        label: ["\u041E\u0441\u043D\u043E\u0432\u0430", "\u0414\u0440\u0443\u0433\u0438\u0439 \u043A\u043E\u043B\u0456\u0440", "\u0422\u0440\u0435\u0442\u0456\u0439 \u043A\u043E\u043B\u0456\u0440"][i],
        value: draft[k],
        text: codes[k],
        update: (v) => patch({ [k]: v })
      }
    )
  )), ["linear", "flow"].includes(draft.wall) && /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "angle",
      label: "\u041D\u0430\u043F\u0440\u044F\u043C \u0433\u0440\u0430\u0434\u0456\u0454\u043D\u0442\u0430",
      max: 360,
      unit: "\xB0",
      ...{ draft, patch }
    }
  ), moving && /* @__PURE__ */ React.createElement(
    PrismRange,
    {
      k: "speed",
      label: "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0446\u0438\u043A\u043B\u0443",
      min: 6,
      max: 60,
      unit: " \u0441",
      ...{ draft, patch }
    }
  ), moving && (!data.motion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) && /* @__PURE__ */ React.createElement("small", null, "\u0420\u0443\u0445 \u0432\u0438\u043C\u043A\u043D\u0435\u043D\u043E \u0432 \u043D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F\u0445 \u0441\u0430\u0439\u0442\u0443 \u0430\u0431\u043E \u0441\u0438\u0441\u0442\u0435\u043C\u0438. \u0424\u043E\u043D \u0437\u0430\u043B\u0438\u0448\u0438\u0442\u044C\u0441\u044F \u0441\u0442\u0430\u0442\u0438\u0447\u043D\u0438\u043C."));
}
function readPalette() {
  const t = themeList[data.themeId], css = getComputedStyle(document.body);
  const read = (name, fallback) => rgbHex(css.getPropertyValue("--" + name), fallback);
  const extras = prismDefaults(t);
  for (const k of Object.keys(extras)) extras[k] = t[k] ?? extras[k];
  return {
    ...extras,
    bg: read("bg", t.bg),
    paper: read("paper", t.paper),
    ink: read("ink", t.night ? "#f8f8f8" : "#181824"),
    accent: read("a", t.accent),
    brand: read("brand", t.accent)
  };
}
function paintCustom(t) {
  const body = document.body;
  body.removeAttribute("data-neon");
  body.dataset.scheme = "custom";
  body.dataset.wall = t.wall;
  for (const [name, value] of Object.entries(prismPaint(t)))
    body.style.setProperty(name, value);
  body.classList.toggle("dark", themeLightness(t.bg) < 0.18);
  body.classList.remove("notion");
  for (const [key, val] of Object.entries({
    bg: t.bg,
    paper: t.paper,
    ink: t.ink,
    a: t.accent,
    brand: t.brand,
    "on-brand": contrastInk(t.brand),
    "on-accent": contrastInk(t.accent),
    sub: "color-mix(in srgb,var(--ink) 74%,var(--paper))",
    line: "color-mix(in srgb,var(--ink) 17%,var(--paper))",
    soft: "color-mix(in srgb,var(--a) 15%,var(--paper))"
  }))
    body.style.setProperty("--" + key, val);
  window.dispatchEvent(new Event("universe-appearance"));
}
function ColorLine({ name, label, value, text, update }) {
  return /* @__PURE__ */ React.createElement("div", { className: "color-line" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      id: "picker-" + name,
      "aria-label": label,
      name,
      type: "color",
      value,
      onChange: (e) => update(e.target.value)
    }
  ), /* @__PURE__ */ React.createElement("label", { htmlFor: "picker-" + name }, label), /* @__PURE__ */ React.createElement(
    "input",
    {
      "aria-label": label + " HEX",
      className: "hex-code",
      maxLength: 7,
      spellCheck: false,
      value: text,
      "aria-invalid": !validHue(text),
      onChange: (e) => {
        const raw = e.target.value.trim();
        update(raw && !raw.startsWith("#") ? "#" + raw : raw);
      }
    }
  ));
}
function ThemeStudio({ start, index, finish }) {
  const [peek, preview] = useState(false);
  const [pane, switchPane] = useState(0);
  const editing = index >= builtInCount;
  const [name, rename] = useState(editing ? themeList[index].name : ""), [draft, change] = useState(start), [codes, type] = useState(start), [confirm, ask] = useState(false);
  const patch = (delta) => {
    type((old) => ({ ...old, ...delta }));
    if (Object.entries(delta).every(
      ([k, v]) => !["bg", "paper", "ink", "brand", "accent", "mid", "end"].includes(
        k
      ) || validHue(v)
    ))
      change((old) => ({ ...old, ...delta }));
  };
  useLayoutEffect(() => {
    paintCustom(draft);
  }, [draft]);
  useLayoutEffect(() => () => appearance(), []);
  const colorsOK = themeFields.every(([key]) => validHue(codes[key])), wallOK = draft.wall === "solid" || validHue(codes.mid) && validHue(codes.end);
  const valid = colorsOK && wallOK;
  const conflict = themeList.some(
    (t, i) => i !== index && t.name.toLowerCase() === name.trim().toLowerCase()
  );
  const ratio = prismContrast(draft, draft.ink);
  function submit(e) {
    e.preventDefault();
    if (!valid || !name.trim() || conflict) return;
    const t = {
      ...draft,
      key: "custom",
      name: name.trim(),
      night: themeLightness(draft.bg) < 0.18
    };
    const j = editing ? index : themeList.length;
    themeList[j] = t;
    data.myThemes = themeList.slice(builtInCount);
    finish(j);
  }
  function remove() {
    themeList.splice(index, 1);
    data.myThemes = themeList.slice(builtInCount);
    finish(3);
  }
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "theme-studio" + (peek ? " preview-only" : ""),
      onSubmit: submit
    },
    /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "pad studio-peek",
        "aria-pressed": peek,
        onClick: () => preview(!peek)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: peek ? "sliders" : "home", size: 16 }),
      peek ? "\u041F\u0440\u043E\u0434\u043E\u0432\u0436\u0438\u0442\u0438 \u0440\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u043D\u043D\u044F" : "\u041F\u0435\u0440\u0435\u0433\u043B\u044F\u043D\u0443\u0442\u0438 \u0441\u0442\u043E\u0440\u0456\u043D\u043A\u0443"
    ),
    /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link studio-cancel",
        onClick: () => finish(null)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "left", size: 16 }),
      "\u0414\u043E \u0442\u0435\u043C"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link",
        onClick: () => {
          change(start);
          type(start);
        }
      },
      "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 \u0437\u043C\u0456\u043D\u0438"
    )),
    /* @__PURE__ */ React.createElement("label", { className: "studio-title" }, editing ? "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u043D\u043D\u044F \u0442\u0435\u043C\u0438" : "\u041D\u043E\u0432\u0430 \u0442\u0435\u043C\u0430", /* @__PURE__ */ React.createElement(
      "input",
      {
        name: "theme-name",
        placeholder: "\u041D\u0430\u0437\u0432\u0430 \u0442\u0435\u043C\u0438",
        value: name,
        maxLength: 32,
        required: true,
        onChange: (e) => rename(e.target.value)
      }
    )),
    conflict && /* @__PURE__ */ React.createElement("small", { role: "alert" }, "\u0426\u044F \u043D\u0430\u0437\u0432\u0430 \u0432\u0436\u0435 \u0437\u0430\u0439\u043D\u044F\u0442\u0430"),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "studio-demo",
        "data-wall": draft.wall,
        style: { ...prismPaint(draft), color: draft.ink }
      },
      /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("b", null, "UniVerse"), /* @__PURE__ */ React.createElement("span", { style: { color: draft.accent } }, "\u0423\u0441\u0456 \u043A\u0443\u0440\u0441\u0438 \u2197"), /* @__PURE__ */ React.createElement(
        "strong",
        {
          style: { background: draft.brand, color: contrastInk(draft.brand) }
        },
        "\u0414\u043E\u0434\u0430\u0442\u0438"
      ))
    ),
    /* @__PURE__ */ React.createElement("div", { className: "prism-tabs" }, ["\u041A\u043E\u043B\u044C\u043E\u0440\u0438", "\u0421\u0442\u0438\u043B\u044C", "\u0424\u043E\u043D"].map((s, i) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: s,
        type: "button",
        "aria-pressed": i === pane,
        onClick: () => switchPane(i)
      },
      s
    ))),
    pane === 1 ? /* @__PURE__ */ React.createElement(PrismStyle, { ...{ draft, patch } }) : pane === 2 ? /* @__PURE__ */ React.createElement(PrismWall, { ...{ draft, patch, codes } }) : /* @__PURE__ */ React.createElement("div", null, themeFields.map(([k, label]) => /* @__PURE__ */ React.createElement(
      ColorLine,
      {
        key: k,
        name: k,
        label,
        value: draft[k],
        text: codes[k],
        update: (v) => patch({ [k]: v })
      }
    ))),
    /* @__PURE__ */ React.createElement("div", { className: "bar contrast-row" }, /* @__PURE__ */ React.createElement("small", { role: "status" }, !valid ? !colorsOK ? "\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 HEX \u0443 \xAB\u041A\u043E\u043B\u044C\u043E\u0440\u0438\xBB" : "\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 HEX \u0443 \xAB\u0424\u043E\u043D\xBB" : (ratio < 4.5 ? "\u041D\u0438\u0437\u044C\u043A\u0438\u0439 \u043A\u043E\u043D\u0442\u0440\u0430\u0441\u0442" : "\u041A\u043E\u043D\u0442\u0440\u0430\u0441\u0442 \u0442\u0435\u043A\u0441\u0442\u0443") + " \xB7 " + ratio.toFixed(1) + " \u2236 1"), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link",
        onClick: () => {
          const score = (c) => prismContrast(draft, c);
          patch({
            ink: score("#ffffff") > score("#000000") ? "#ffffff" : "#000000"
          });
        }
      },
      "\u0410\u0432\u0442\u043E\u0442\u0435\u043A\u0441\u0442"
    )),
    themeRatio(draft.accent, draft.paper) < 3 && /* @__PURE__ */ React.createElement("small", null, "\u0410\u043A\u0446\u0435\u043D\u0442 \u043C\u043E\u0436\u0435 \u0431\u0443\u0442\u0438 \u043B\u0435\u0434\u044C \u043F\u043E\u043C\u0456\u0442\u043D\u0438\u043C \u043D\u0430 \u043A\u0430\u0440\u0442\u043A\u0430\u0445."),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "primary save-scheme",
        disabled: !valid || !name.trim() || conflict
      },
      editing ? "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u0437\u043C\u0456\u043D\u0438" : "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u0439 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u0432\u0430\u0442\u0438"
    ),
    editing && (confirm ? /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "link", onClick: () => ask(false) }, "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438"), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link remove-scheme",
        onClick: remove
      },
      "\u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0438\u0442\u0438 \u0432\u0438\u0434\u0430\u043B\u0435\u043D\u043D\u044F"
    )) : /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link delete-scheme",
        onClick: () => ask(true)
      },
      "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0442\u0435\u043C\u0443"
    ))
  );
}
function paintArtwork(value) {
  document.body.style.setProperty("--art-factor", String(value / 100));
}
function JinxPrintPicker() {
  const [art, setArt] = useState(data.jinxArt || "alpha");
  const prints = [["alpha", "\u041F\u043E\u0440\u0442\u0440\u0435\u0442", "Alpha Coders \xB7 1193344"], ["fan", "\u041A\u043E\u043D\u0442\u0443\u0440", "Yuthapol S. \xB7 Arcane Jinx Fanart"], ["classic", "Classic", "Riot Games"], ["enemy", "Enemy", "Riot Games"], ["fractured", "Fractured", "Riot Games"]];
  return /* @__PURE__ */ React.createElement("section", { className: "print-choice" }, /* @__PURE__ */ React.createElement("strong", null, "\u041F\u043E\u0440\u0442\u0440\u0435\u0442 \u0414\u0436\u0438\u043D\u043A\u0441"), /* @__PURE__ */ React.createElement("div", null, prints.map(([key, label]) => /* @__PURE__ */ React.createElement("button", { key, type: "button", "data-print": key, "aria-pressed": key === art, onClick: () => {
    data.jinxArt = key;
    document.body.dataset.jinxArt = key;
    setArt(key);
    save();
  } }, /* @__PURE__ */ React.createElement("span", null), label))), /* @__PURE__ */ React.createElement("small", null, prints.find((p) => p[0] === art)?.[2], " \xB7 \u041E\u0431\u0440\u043E\u0431\u043A\u0430 ImageGen"));
}
function ArtworkStrength({ scheme }) {
  const [level, setLevel] = useState(data.artStrength?.[scheme] ?? 100);
  function adjust(value) {
    setLevel(value);
    paintArtwork(value);
    data.artStrength ?? (data.artStrength = {});
    data.artStrength[scheme] = value;
    save();
  }
  return /* @__PURE__ */ React.createElement("div", { className: "art-strength" }, /* @__PURE__ */ React.createElement("span", null, "\u0412\u0438\u0440\u0430\u0437\u043D\u0456\u0441\u0442\u044C \u043C\u0430\u043B\u044E\u043D\u043A\u0430"), /* @__PURE__ */ React.createElement("output", null, level, "%"), /* @__PURE__ */ React.createElement("button", { className: "link", disabled: level === 100, onClick: () => adjust(100) }, "\u0421\u043A\u0438\u043D\u0443\u0442\u0438"), /* @__PURE__ */ React.createElement(Range, { label: "\u0412\u0438\u0440\u0430\u0437\u043D\u0456\u0441\u0442\u044C \u043C\u0430\u043B\u044E\u043D\u043A\u0430", min: 0, max: 150, step: 5, value: level, onChange: adjust }));
}
function ThemePicker({ compare = false, initial = null, onTheme }) {
  const [mini, setMini] = useState(false);
  const [id, set] = useState(data.themeId), original = useRef(themeList[data.themeId]), initialGold = useRef(data.goldNight), initialInk = useRef(data.jinxNight), [inkNight, setInkNight] = useState(data.jinxNight), [night, setNight] = useState(data.goldNight), [editor, edit] = useState(initial);
  function apply(j) {
    set(j);
    chooseTheme(j);
    onTheme?.();
  }
  function changeInkTone(value) {
    setJinxTone(value);
    setInkNight(value);
    apply(jinxIndex);
  }
  function changeGold(value) {
    setGoldTone(value);
    setNight(value);
    apply(0);
  }
  function begin(index) {
    const opts = { index, start: readPalette() };
    if (!compare) {
      setTimeout(() => openThemePanel(opts), 0);
      return;
    }
    edit(opts);
    dialog.scrollTop = 0;
  }
  function finish(j) {
    edit(null);
    if (j != null) apply(j);
    dialog.scrollTop = 0;
  }
  if (editor)
    return /* @__PURE__ */ React.createElement("div", { className: "compare-schemes" }, /* @__PURE__ */ React.createElement(ThemeStudio, { ...editor, finish }));
  function card(t, j) {
    const { name, bg, paper, accent } = t;
    const swatches = {
      gold: [bg, night ? "#424d65" : "#fff", "#ffcf5b"],
      vice: [paper, "#51f1ec", accent],
      jinx: [paper, "#9d214d", accent],
      cyber: [paper, "#57e3ea", accent],
      notion: [bg, "#626262", "#abcaff"],
      black: [bg, "#444", "#fafafa"],
      snow: [bg, "#c3c8d1", "#171719"],
      dusk: [bg, "#6655ab", "#baaaff"]
    }[t.key] || [bg, paper, accent];
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: j,
        title: name,
        "data-preset": t.key,
        "data-daylight": t.key === "gold" && !night ? "true" : void 0,
        onKeyDown: (e) => {
          const columns = e.currentTarget.closest(".preset-list") ? 2 : 3;
          const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[e.key];
          if (!step || !compare || e.altKey || e.metaKey || e.ctrlKey) return;
          e.preventDefault();
          const group = e.currentTarget.parentElement;
          const items = Array.from(group.children);
          const pos = items.indexOf(e.currentTarget) + step;
          if (items[pos]) {
            items[pos].focus();
            items[pos].click();
          }
        },
        type: "button",
        "aria-pressed": j === id,
        onClick: () => apply(j)
      },
      /* @__PURE__ */ React.createElement(
        "span",
        {
          className: "sample",
          style: {
            background: t.wall ? prismPaint(t)["--wall-paint"] : bg,
            "--mini-paper": paper,
            "--mini-accent": accent
          }
        },
        themeArt[t.key] ? /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 160 64", preserveAspectRatio: "xMidYMid slice", "aria-hidden": "true" }, themeArt[t.key]) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("i", null), /* @__PURE__ */ React.createElement("i", null), /* @__PURE__ */ React.createElement("i", null))
      ),
      /* @__PURE__ */ React.createElement("span", { className: "theme-caption" }, /* @__PURE__ */ React.createElement("span", { className: "sample-name" }, name), /* @__PURE__ */ React.createElement("span", { className: "palette-dots", "aria-hidden": "true" }, swatches.map((color, k) => /* @__PURE__ */ React.createElement("span", { key: k, style: { background: color } }))))
    );
  }
  const back = themeList.indexOf(original.current);
  function cycle(step) {
    apply((id + step + themeList.length) % themeList.length);
  }
  if (compare && mini) return /* @__PURE__ */ React.createElement("div", { className: "compare-schemes theme-mini", onKeyDown: (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      cycle(e.key === "ArrowLeft" ? -1 : 1);
    }
  } }, /* @__PURE__ */ React.createElement("button", { autoFocus: true, className: "round", "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u044F \u0442\u0435\u043C\u0430", onClick: () => cycle(-1) }, "\u2190"), /* @__PURE__ */ React.createElement("button", { className: "mini-name", "aria-live": "polite", onClick: () => setMini(false) }, /* @__PURE__ */ React.createElement("strong", null, themeList[id].name), /* @__PURE__ */ React.createElement("small", null, "\u0423\u0441\u0456 \u0442\u0435\u043C\u0438 \xB7 ", id + 1, "/", themeList.length)), /* @__PURE__ */ React.createElement("button", { className: "round", "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0430 \u0442\u0435\u043C\u0430", onClick: () => cycle(1) }, "\u2192"), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => closeBox() }, "\u0413\u043E\u0442\u043E\u0432\u043E"));
  return /* @__PURE__ */ React.createElement("div", { className: compare ? "compare-schemes" : "scheme-inline" }, /* @__PURE__ */ React.createElement("div", { className: "theme-controls" }, compare && /* @__PURE__ */ React.createElement("button", { className: "pad show-mini", onClick: () => setMini(true) }, "\u041D\u0430 \u0441\u0442\u043E\u0440\u0456\u043D\u0446\u0456 \u2198"), /* @__PURE__ */ React.createElement("button", { className: "pad new-scheme", onClick: () => begin(-1) }, id >= builtInCount ? "\uFF0B \u041A\u043E\u043F\u0456\u044F" : "\uFF0B \u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438 \u0442\u0435\u043C\u0443"), id >= builtInCount && /* @__PURE__ */ React.createElement("button", { className: "pad edit-scheme", onClick: () => begin(id) }, /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 15 }), "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438")), data.myThemes.length > 0 && /* @__PURE__ */ React.createElement("div", { className: "my-schemes" }, /* @__PURE__ */ React.createElement("h3", null, "\u041C\u043E\u0457 \u0442\u0435\u043C\u0438"), /* @__PURE__ */ React.createElement("div", { className: "theme-options" }, data.myThemes.map((t, j) => card(t, builtInCount + j)))), /* @__PURE__ */ React.createElement("div", { className: "theme-options preset-list" }, themeList.slice(0, builtInCount).map(card)), ["gold", "jinx", "vice", "cyber"].includes(themeList[id].key) && /* @__PURE__ */ React.createElement(ArtworkStrength, { key: themeList[id].key, scheme: themeList[id].key }), id === jinxIndex && /* @__PURE__ */ React.createElement(React.Fragment, null, document.documentElement.dataset.edition === "banner" && /* @__PURE__ */ React.createElement("div", { className: "gold-tones", role: "group", "aria-label": "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u043D\u044F Jinx" }, /* @__PURE__ */ React.createElement("span", null, "Jinx"), /* @__PURE__ */ React.createElement("button", { type: "button", "data-ink-tone": "light", "aria-pressed": !inkNight, onClick: () => changeInkTone(false) }, /* @__PURE__ */ React.createElement(Icon, { k: "sun", size: 15 }), " \u0421\u0432\u0456\u0442\u043B\u0430"), /* @__PURE__ */ React.createElement("button", { type: "button", "data-ink-tone": "dark", "aria-pressed": inkNight, onClick: () => changeInkTone(true) }, /* @__PURE__ */ React.createElement(Icon, { k: "moon", size: 15 }), " \u0422\u0435\u043C\u043D\u0430")), /* @__PURE__ */ React.createElement(JinxPrintPicker, null)), themeList[id].key === "gold" && /* @__PURE__ */ React.createElement("div", { className: "gold-tones", role: "group", "aria-label": "Karazin Gold" }, /* @__PURE__ */ React.createElement("span", null, "Karazin Gold"), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-pressed": night, onClick: () => changeGold(true) }, /* @__PURE__ */ React.createElement(Icon, { k: "moon", size: 15 }), " \u0421\u0438\u043D\u044F \u043D\u0456\u0447"), /* @__PURE__ */ React.createElement("button", { type: "button", "aria-pressed": !night, onClick: () => changeGold(false) }, /* @__PURE__ */ React.createElement(Icon, { k: "sun", size: 15 }), " \u0421\u0432\u0456\u0442\u043B\u0430")), compare && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "bar scheme-now" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, themeList[id].name), /* @__PURE__ */ React.createElement("small", null, "\u0424\u043E\u043D \xB7 ", themeList[id].bg.toUpperCase()), /* @__PURE__ */ React.createElement("small", null, "\u0417\u0430\u0433\u043E\u043B\u043E\u0432\u043A\u0438 \xB7 ", prismFonts[themeList[id].heading === -1 ? themeList[id].font : themeList[id].heading]?.[0] || "\u0421\u0438\u0441\u0442\u0435\u043C\u043D\u0438\u0439")), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link",
      disabled: back < 0 || back === id && (id === jinxIndex ? initialInk.current === inkNight : id !== 0 || initialGold.current === night),
      onClick: () => back === 0 ? changeGold(initialGold.current) : back === jinxIndex ? changeInkTone(initialInk.current) : apply(back)
    },
    "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438"
  )), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => closeBox() }, "\u0413\u043E\u0442\u043E\u0432\u043E")));
}
function openThemePanel(initial = null) {
  box("\u0422\u0435\u043C\u0438 \u043E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u043D\u044F", /* @__PURE__ */ React.createElement(ThemePicker, { compare: true, initial }));
}
const chapters = [
  [
    [
      "\u0421\u043A\u043B\u0430\u0434\u043D\u0456\u0441\u0442\u044C \u0430\u043B\u0433\u043E\u0440\u0438\u0442\u043C\u0456\u0432",
      "\u041B\u0456\u043D\u0456\u0439\u043D\u0438\u0439 \u043F\u043E\u0448\u0443\u043A \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u044F\u0454 \u0434\u043E n \u0435\u043B\u0435\u043C\u0435\u043D\u0442\u0456\u0432. \u0423 \u0432\u0456\u0434\u0441\u043E\u0440\u0442\u043E\u0432\u0430\u043D\u043E\u043C\u0443 \u043C\u0430\u0441\u0438\u0432\u0456 \u0434\u0432\u0456\u0439\u043A\u043E\u0432\u0438\u0439 \u043F\u043E\u0448\u0443\u043A \u043D\u0430 \u043A\u043E\u0436\u043D\u043E\u043C\u0443 \u043A\u0440\u043E\u0446\u0456 \u0432\u0456\u0434\u043A\u0438\u0434\u0430\u0454 \u043F\u043E\u043B\u043E\u0432\u0438\u043D\u0443 \u0434\u0456\u0430\u043F\u0430\u0437\u043E\u043D\u0443."
    ],
    [
      "\u0421\u043E\u0440\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0437\u043B\u0438\u0442\u0442\u044F\u043C",
      "\u0420\u043E\u0437\u0434\u0456\u043B\u0456\u0442\u044C \u043C\u0430\u0441\u0438\u0432 \u043D\u0430\u0432\u043F\u0456\u043B, \u0432\u0456\u0434\u0441\u043E\u0440\u0442\u0443\u0439\u0442\u0435 \u0447\u0430\u0441\u0442\u0438\u043D\u0438 \u0439 \u043E\u0431\u2019\u0454\u0434\u043D\u0430\u0439\u0442\u0435 \u0457\u0445 \u0434\u0432\u043E\u043C\u0430 \u0432\u043A\u0430\u0437\u0456\u0432\u043D\u0438\u043A\u0430\u043C\u0438. \u041F\u043E\u0440\u0456\u0432\u043D\u044F\u0439\u0442\u0435 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u043E\u043F\u0435\u0440\u0430\u0446\u0456\u0439 \u0434\u043B\u044F \u0440\u0456\u0437\u043D\u0438\u0445 \u0440\u043E\u0437\u043C\u0456\u0440\u0456\u0432 \u0432\u0445\u043E\u0434\u0443."
    ]
  ],
  [
    [
      "\u041A\u043B\u044E\u0447\u0456 \u0442\u0430 \u0437\u0432\u2019\u044F\u0437\u043A\u0438",
      "\u041F\u0435\u0440\u0432\u0438\u043D\u043D\u0438\u0439 \u043A\u043B\u044E\u0447 \u0432\u0438\u0437\u043D\u0430\u0447\u0430\u0454 \u0440\u044F\u0434\u043E\u043A. \u0417\u043E\u0432\u043D\u0456\u0448\u043D\u0456\u0439 \u043A\u043B\u044E\u0447 \u043F\u043E\u0432\u2019\u044F\u0437\u0443\u0454 \u0439\u043E\u0433\u043E \u0456\u0437 \u0437\u0430\u043F\u0438\u0441\u043E\u043C \u0456\u043D\u0448\u043E\u0457 \u0442\u0430\u0431\u043B\u0438\u0446\u0456."
    ],
    [
      "\u0417\u0430\u043F\u0438\u0442\u0438 SQL",
      "\u041E\u043F\u0435\u0440\u0430\u0442\u043E\u0440 JOIN \u043E\u0431\u2019\u0454\u0434\u043D\u0443\u0454 \u0437\u0430\u043F\u0438\u0441\u0438 \u0437\u0430 \u0443\u043C\u043E\u0432\u043E\u044E. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435, \u0447\u0438 \u043F\u043E\u0432\u0435\u0440\u0442\u0430\u0454 \u0432\u0430\u0448 \u0437\u0430\u043F\u0438\u0442 \u0440\u044F\u0434\u043A\u0438 \u0431\u0435\u0437 \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u043D\u0438\u043A\u0456\u0432."
    ]
  ],
  [
    [
      "Academic vocabulary",
      "Replace vague words with precise terms. Define key concepts once and use the same terms throughout your paper."
    ],
    [
      "Writing an abstract",
      "Describe the problem, method, main finding and implication in four short paragraphs."
    ]
  ],
  [
    [
      "\u0420\u0435\u0433\u0456\u0441\u0442\u0440\u0438 \u043F\u0440\u043E\u0446\u0435\u0441\u043E\u0440\u0430",
      "\u0420\u0435\u0433\u0456\u0441\u0442\u0440\u0438 \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u044E\u0442\u044C \u043E\u043F\u0435\u0440\u0430\u043D\u0434\u0438 \u0439 \u0440\u0435\u0437\u0443\u043B\u044C\u0442\u0430\u0442\u0438 \u043E\u0431\u0447\u0438\u0441\u043B\u0435\u043D\u044C \u0431\u0435\u0437\u043F\u043E\u0441\u0435\u0440\u0435\u0434\u043D\u044C\u043E \u0432 \u043F\u0440\u043E\u0446\u0435\u0441\u043E\u0440\u0456."
    ],
    [
      "\u041B\u043E\u043A\u0430\u043B\u044C\u043D\u0456\u0441\u0442\u044C \u0434\u0430\u043D\u0438\u0445",
      "\u041F\u043E\u0441\u043B\u0456\u0434\u043E\u0432\u043D\u0435 \u0437\u0432\u0435\u0440\u043D\u0435\u043D\u043D\u044F \u0434\u043E \u0441\u0443\u0441\u0456\u0434\u043D\u0456\u0445 \u0435\u043B\u0435\u043C\u0435\u043D\u0442\u0456\u0432 \u043C\u0430\u0441\u0438\u0432\u0443 \u0434\u043E\u043F\u043E\u043C\u0430\u0433\u0430\u0454 \u043A\u0440\u0430\u0449\u0435 \u0432\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u043E\u0432\u0443\u0432\u0430\u0442\u0438 \u043A\u0435\u0448."
    ]
  ],
  [
    [
      "\u041F\u0430\u0440\u0430\u043B\u0435\u043B\u0456\u0437\u043C",
      "\u0417\u0430\u043B\u0435\u0436\u043D\u043E\u0441\u0442\u0456 \u043C\u0456\u0436 \u043A\u0440\u043E\u043A\u0430\u043C\u0438 \u0432\u0438\u0437\u043D\u0430\u0447\u0430\u044E\u0442\u044C, \u044F\u043A\u0456 \u0447\u0430\u0441\u0442\u0438\u043D\u0438 \u043E\u0431\u0447\u0438\u0441\u043B\u0435\u043D\u043D\u044F \u043C\u043E\u0436\u043D\u0430 \u0432\u0438\u043A\u043E\u043D\u0443\u0432\u0430\u0442\u0438 \u043E\u0434\u043D\u043E\u0447\u0430\u0441\u043D\u043E."
    ],
    [
      "\u0420\u043E\u0437\u043F\u043E\u0434\u0456\u043B \u0440\u043E\u0431\u043E\u0442\u0438",
      "\u041F\u043E\u0440\u0456\u0432\u043D\u044F\u0439\u0442\u0435 \u0441\u0442\u0430\u0442\u0438\u0447\u043D\u0438\u0439 \u043F\u043E\u0434\u0456\u043B \u043C\u0430\u0441\u0438\u0432\u0443 \u043D\u0430 \u0431\u043B\u043E\u043A\u0438 \u0437 \u0434\u0438\u043D\u0430\u043C\u0456\u0447\u043D\u0438\u043C \u0440\u043E\u0437\u043F\u043E\u0434\u0456\u043B\u043E\u043C \u0447\u0435\u0440\u0435\u0437 \u0447\u0435\u0440\u0433\u0443 \u0437\u0430\u0432\u0434\u0430\u043D\u044C."
    ]
  ],
  [
    [
      "\u041F\u043B\u0430\u043D\u0443\u0432\u0430\u043D\u043D\u044F \u0437\u0430\u043D\u044F\u0442\u0442\u044F",
      "\u0412\u0438\u0437\u043D\u0430\u0447\u0442\u0435 \u043C\u0435\u0442\u0443, \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0456 \u043F\u043E\u0441\u043B\u0456\u0434\u043E\u0432\u043D\u0456\u0441\u0442\u044C \u0432\u043F\u0440\u0430\u0432. \u0417\u0430\u043F\u0438\u0448\u0456\u0442\u044C \u0457\u0445 \u0443 \u0449\u043E\u0434\u0435\u043D\u043D\u0438\u043A."
    ],
    [
      "\u0429\u043E\u0434\u0435\u043D\u043D\u0438\u043A \u0437\u0430\u043D\u044F\u0442\u044C",
      "\u041F\u043E\u0440\u0456\u0432\u043D\u044F\u0439\u0442\u0435 \u0437\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u0443 \u0439 \u0444\u0430\u043A\u0442\u0438\u0447\u043D\u0443 \u0442\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u043A\u043E\u0436\u043D\u043E\u0433\u043E \u0437\u0430\u043D\u044F\u0442\u0442\u044F \u0442\u0430 \u0437\u0430\u043D\u043E\u0442\u0443\u0439\u0442\u0435 \u0441\u043F\u043E\u0441\u0442\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F."
    ]
  ]
];
const prompts = assignments.map((a) => a.steps);
function PageLink({ icon, title, sub, act }) {
  return /* @__PURE__ */ React.createElement("button", { className: "line", onClick: later(act) }, /* @__PURE__ */ React.createElement("span", { className: "tile soft-icon" }, /* @__PURE__ */ React.createElement(Icon, { k: icon })), /* @__PURE__ */ React.createElement("span", { className: "grow" }, title, /* @__PURE__ */ React.createElement("small", null, sub)), /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 16 }));
}
function RibbonArt({ i }) {
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "ribbon-echo",
      "aria-hidden": "true",
      dangerouslySetInnerHTML: { __html: ribbonArt(all()[i]) }
    }
  );
}
function PageHead({ kind, i, title, info, eyebrow }) {
  const op = kind === "opportunity", icon = op ? ["globe", "code", "cap", "db", "compass", "book"][i % 6] : kind === "course" ? symbols[i] : "file";
  const [tint, pigment] = colors[(i + (op ? 3 : kind === "course" ? 0 : 1)) % 6].split(" ");
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "bar trail" }, /* @__PURE__ */ React.createElement("button", { className: "link return", onClick: later(backToList) }, /* @__PURE__ */ React.createElement(Icon, { k: "left", size: 17 }), "\u041D\u0430\u0437\u0430\u0434"), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("button", { onClick: later(() => go(op ? 3 : 1)) }, op ? "\u041C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456" : "\u041D\u0430\u0432\u0447\u0430\u043D\u043D\u044F"), /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 14 }), kind === "assignment" ? /* @__PURE__ */ React.createElement("button", { onClick: later(() => course(subjectOf(i))) }, courses[subjectOf(i)]) : /* @__PURE__ */ React.createElement("span", null, op ? "\u0414\u0435\u0442\u0430\u043B\u0456" : "\u041A\u0443\u0440\u0441\u0438"))), op && all()[i].surface ? /* @__PURE__ */ React.createElement(
    "section",
    {
      className: "folio own-banner",
      dangerouslySetInnerHTML: { __html: weaveCover(all()[i], true) }
    }
  ) : /* @__PURE__ */ React.createElement(
    "section",
    {
      className: "folio",
      style: { "--tint": tint, "--pigment": pigment }
    },
    /* @__PURE__ */ React.createElement("div", { className: "folio-copy" }, /* @__PURE__ */ React.createElement("span", { className: "eyebrow" }, eyebrow), /* @__PURE__ */ React.createElement("h1", { tabIndex: -1 }, title), /* @__PURE__ */ React.createElement("p", null, info)),
    /* @__PURE__ */ React.createElement("div", { className: "folio-picture" }, op && /* @__PURE__ */ React.createElement(RibbonArt, { i }), /* @__PURE__ */ React.createElement("div", { className: "aura" }, /* @__PURE__ */ React.createElement("i", null), /* @__PURE__ */ React.createElement("i", null), /* @__PURE__ */ React.createElement("i", null)), !op && /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Icon, { k: icon, size: 60 })))
  ));
}
function Progress({ value, max }) {
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "completion",
      role: "progressbar",
      "aria-label": "\u041F\u0440\u043E\u0433\u0440\u0435\u0441",
      "aria-valuemin": 0,
      "aria-valuenow": value,
      "aria-valuemax": max
    },
    /* @__PURE__ */ React.createElement("div", { style: { width: 100 * value / max + "%" } })
  );
}
function CoursePage({ i, beside, side }) {
  const lessons = [[topics[i], notes[i]], ...chapters[i]], [read, setRead] = useState(data.readings[i] || []), [active, expand] = useState(0), [memo, edit] = useState(data.memo[i] || ""), [pin, update] = useState(data.pinned.includes(i));
  function flip(j) {
    let next = read.includes(j) ? read.filter((x) => x !== j) : [...read, j];
    data.readings[i] = next;
    save();
    setRead(next);
    if (next.length === 3) burst();
  }
  function togglePin() {
    data.pinned = pin ? data.pinned.filter((x) => x !== i) : [...data.pinned, i];
    update(!pin);
    save();
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    PageHead,
    {
      kind: "course",
      i,
      title: courses[i],
      eyebrow: "\u041A\u0443\u0440\u0441 \xB7 5 \u0441\u0435\u043C\u0435\u0441\u0442\u0440",
      info: teacher[i] + "  \xB7  " + (i === 5 ? "2 \u043A\u0440\u0435\u0434\u0438\u0442\u0438" : "5 \u043A\u0440\u0435\u0434\u0438\u0442\u0456\u0432")
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "details-layout" }, /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel chapter-list" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u0430\u0442\u0435\u0440\u0456\u0430\u043B\u0438 \u043A\u0443\u0440\u0441\u0443"), /* @__PURE__ */ React.createElement("span", { className: "tag" }, read.length, " \u0456\u0437 3 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043E")), /* @__PURE__ */ React.createElement(Progress, { value: read.length, max: 3 }), lessons.map(([title, body], j) => /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "chapter " + (j === active ? "revealed" : ""),
      key: j
    },
    /* @__PURE__ */ React.createElement(
      "button",
      {
        "aria-expanded": active === j,
        onClick: () => expand(active === j ? -1 : j)
      },
      /* @__PURE__ */ React.createElement(
        "span",
        {
          className: "unit " + (read.includes(j) ? "complete" : "")
        },
        read.includes(j) ? "\u2713" : "0" + (j + 1)
      ),
      /* @__PURE__ */ React.createElement("span", { className: "grow" }, title),
      /* @__PURE__ */ React.createElement(Icon, { k: "right" })
    ),
    active === j && /* @__PURE__ */ React.createElement("div", { className: "inset" }, /* @__PURE__ */ React.createElement("p", null, body), /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "pad",
        "aria-pressed": read.includes(j),
        onClick: () => flip(j)
      },
      read.includes(j) ? "\u2713 \u041F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u043E" : "\u041F\u043E\u0437\u043D\u0430\u0447\u0438\u0442\u0438 \u043F\u0440\u043E\u0447\u0438\u0442\u0430\u043D\u0438\u043C"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "link",
        onClick: () => downloadFile(
          "topic-" + (j + 1) + ".txt",
          title + "\n" + body
        )
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "file", size: 17 }),
      "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438"
    )))
  ))), /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u0457 \u043D\u043E\u0442\u0430\u0442\u043A\u0438"), /* @__PURE__ */ React.createElement("small", null, memo.length, " / 3000")), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      "aria-label": "\u041D\u043E\u0442\u0430\u0442\u043A\u0438 \u0434\u043E \u043A\u0443\u0440\u0441\u0443",
      value: memo,
      maxLength: 3e3,
      onChange: (e) => {
        data.memo[i] = e.target.value;
        edit(e.target.value);
        save();
      },
      placeholder: "\u0417\u0430\u043F\u0438\u0448\u0456\u0442\u044C \u0433\u043E\u043B\u043E\u0432\u043D\u0435 \u0437 \u0442\u0435\u043C\u0438 \u0430\u0431\u043E \u043F\u0438\u0442\u0430\u043D\u043D\u044F \u0434\u043E \u0432\u0438\u043A\u043B\u0430\u0434\u0430\u0447\u0430\u2026"
    }
  ), /* @__PURE__ */ React.createElement("small", null, "\u0410\u0432\u0442\u043E\u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F \u043D\u0430 \u0446\u044C\u043E\u043C\u0443 \u043F\u0440\u0438\u0441\u0442\u0440\u043E\u0457"))), /* @__PURE__ */ React.createElement("aside", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel course-work" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("h2", null, "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u043A\u0443\u0440\u0441\u0443"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: later(() => go(1, 1)) }, /* @__PURE__ */ React.createElement(Icon, { k: "kanban", size: 16 }), " \u041F\u043B\u0430\u043D\u0435\u0440")), /* @__PURE__ */ React.createElement("small", null, "\u0417\u0434\u0430\u043D\u043E ", courseTasks[i].filter(done).length, " \u0456\u0437 ", courseTasks[i].length), courseTasks[i].map((t) => /* @__PURE__ */ React.createElement("div", { className: "course-job", key: t, "data-job": t }, /* @__PURE__ */ React.createElement("button", { className: "line", onClick: later(() => assignment(t)) }, /* @__PURE__ */ React.createElement("span", { className: "grow" }, tasks[t], /* @__PURE__ */ React.createElement("small", null, /* @__PURE__ */ React.createElement(StateMark, { index: planStatus(t) }), done(t) ? "\u0417\u0434\u0430\u043D\u043E" : lanes[planStatus(t)], " \xB7 ", fmt(due[t], { day: "numeric", month: "short" }), ", 23:59")), /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 15 })), /* @__PURE__ */ React.createElement("div", { className: "course-actions" }, /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: later(() => assignment(t)) }, /* @__PURE__ */ React.createElement(Icon, { k: "file", size: 15 }), " \u0423 \u0432\u043A\u043B\u0430\u0434\u0446\u0456"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad course-split",
      "aria-pressed": side === t,
      onClick: () => beside(side === t ? null : t)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "split", size: 16 }),
    " ",
    side === t ? "\u0417\u0433\u043E\u0440\u043D\u0443\u0442\u0438" : "\u041F\u043E\u0440\u0443\u0447"
  ))))), /* @__PURE__ */ React.createElement("section", { className: "panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u041E\u0446\u0456\u043D\u043A\u0430"), /* @__PURE__ */ React.createElement(
    PageLink,
    {
      icon: "star",
      title: grades[i] + " / 20",
      sub: "\u041E\u0446\u0456\u043D\u043A\u0430 \xB7 " + topics[i],
      act: () => gradeInfo(i)
    }
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link to-chart",
      onClick: later(() => courseGrades(i))
    },
    "\u0414\u0438\u043D\u0430\u043C\u0456\u043A\u0430 \u043E\u0446\u0456\u043D\u043E\u043A ",
    /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 16 })
  )), /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary pin-course",
      onClick: togglePin,
      "aria-pressed": pin
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "star", fill: pin }),
    pin ? "\u0412\u0456\u0434\u043A\u0440\u0456\u043F\u0438\u0442\u0438 \u043A\u0443\u0440\u0441" : "\u0417\u0430\u043A\u0440\u0456\u043F\u0438\u0442\u0438 \u043A\u0443\u0440\u0441"
  ), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => startFocus(i) }, /* @__PURE__ */ React.createElement(Icon, { k: "focus" }), "\u0424\u043E\u043A\u0443\u0441-\u0442\u0430\u0439\u043C\u0435\u0440")))));
}
function startFocus(i) {
  if (!clockState.active) clockState.task = i;
  focusBox();
}
function TaskPage({ i, onSent }) {
  const [revision, bump] = useState(0), [value, set] = useState(data.drafts[i] || ""), [file, attach] = useState(data.attachments[i] || ""), [checked, mark] = useState(data.checks[i] || []), [submitted, send] = useState(data.sent[i]), [drag, highlight] = useState(false), [preview, show] = useState(false);
  function update(name) {
    data.attachments[i] = name;
    attach(name);
    save();
  }
  function check(j) {
    let list = checked.includes(j) ? checked.filter((k) => k !== j) : [...checked, j];
    mark(list);
    data.checks[i] = list;
    save();
  }
  function submit(e) {
    e.preventDefault();
    if (!value.trim() && !file) return;
    const pane = e.currentTarget.closest(".work-pane");
    const work = { text: value.trim(), file };
    data.sent[i] = work;
    data.planning.status[i] = 2;
    delete data.attachments[i];
    delete data.drafts[i];
    save();
    send(work);
    onSent();
    burst();
    setTimeout(
      () => pane?.querySelector(".sent-work")?.scrollIntoView?.({ block: "nearest" }),
      60
    );
  }
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    PageHead,
    {
      kind: "assignment",
      i,
      eyebrow: submitted ? "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \xB7 \u0437\u0434\u0430\u043D\u043E" : "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \xB7 " + deadline(i),
      title: tasks[i],
      info: courses[subjectOf(i)]
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "details-layout" }, /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u0423\u043C\u043E\u0432\u0430"), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link",
      onClick: () => downloadFile("task.txt", desc[i])
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "file" }),
    "\u0417\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0438\u0442\u0438"
  )), /* @__PURE__ */ React.createElement("p", null, desc[i])), submitted ? /* @__PURE__ */ React.createElement("section", { className: "panel stack sent-work" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u0417\u0434\u0430\u043D\u043E"), /* @__PURE__ */ React.createElement("span", { className: "tag good" }, "\u041E\u0447\u0456\u043A\u0443\u0454 \u043E\u0446\u0456\u043D\u043A\u0438")), /* @__PURE__ */ React.createElement("p", { className: "break" }, submitted.text), submitted.file && /* @__PURE__ */ React.createElement("span", { className: "break" }, "\u0424\u0430\u0439\u043B \xB7 ", submitted.file), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: later(() => course(subjectOf(i))) }, "\u0414\u043E \u043A\u0443\u0440\u0441\u0443")) : /* @__PURE__ */ React.createElement("form", { onSubmit: submit, className: "stack panel response" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u044F \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u044C"), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "link",
      onClick: () => show(!preview)
    },
    preview ? "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438" : "\u041F\u0435\u0440\u0435\u0433\u043B\u044F\u043D\u0443\u0442\u0438"
  )), preview ? /* @__PURE__ */ React.createElement("p", { className: "preview break" }, value || "\u0422\u0435\u043A\u0441\u0442\u0443 \u0449\u0435 \u043D\u0435\u043C\u0430\u0454") : /* @__PURE__ */ React.createElement(
    "textarea",
    {
      "aria-label": "\u0412\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u044C",
      rows: 6,
      maxLength: 4e3,
      placeholder: "\u041D\u0430\u043F\u0438\u0448\u0456\u0442\u044C \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u044C\u2026",
      value,
      onChange: (e) => {
        data.drafts[i] = e.target.value;
        set(e.target.value);
        save();
      }
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("small", null, value ? "\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0443 \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E" : "\u0410\u0432\u0442\u043E\u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F"), /* @__PURE__ */ React.createElement("small", null, value.length, " / 4000")), file ? /* @__PURE__ */ React.createElement("div", { className: "file-row row" }, /* @__PURE__ */ React.createElement(Icon, { k: "file" }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, file), /* @__PURE__ */ React.createElement(
    "button",
    {
      "aria-label": "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \u0444\u0430\u0439\u043B",
      type: "button",
      onClick: () => update("")
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "close" })
  )) : /* @__PURE__ */ React.createElement(
    "label",
    {
      className: "drop " + (drag ? "drag" : ""),
      onDragOver: (e) => {
        e.preventDefault();
        highlight(true);
      },
      onDragLeave: () => highlight(false),
      onDrop: (e) => {
        e.preventDefault();
        highlight(false);
        if (e.dataTransfer.files[0])
          update(e.dataTransfer.files[0].name);
      }
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "file" }),
    "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0444\u0430\u0439\u043B \u0430\u0431\u043E \u0432\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u0439\u043E\u0433\u043E",
    /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "file",
        onChange: (e) => {
          if (e.target.files[0]) update(e.target.files[0].name);
        }
      }
    )
  ), /* @__PURE__ */ React.createElement("small", null, "\u0414\u0435\u043C\u043E \xB7 \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u0454\u0442\u044C\u0441\u044F \u0442\u0435\u043A\u0441\u0442 \u0456 \u043B\u0438\u0448\u0435 \u043D\u0430\u0437\u0432\u0430 \u0444\u0430\u0439\u043B\u0443."), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "submit",
      className: "primary",
      disabled: !value.trim() && !file
    },
    "\u0417\u0434\u0430\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0443 ",
    /* @__PURE__ */ React.createElement(Icon, { k: "arrow" })
  ))), /* @__PURE__ */ React.createElement("aside", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", { className: "tile soft-icon" }, /* @__PURE__ */ React.createElement(Icon, { k: "clock" })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "\u041A\u0456\u043D\u0446\u0435\u0432\u0438\u0439 \u0442\u0435\u0440\u043C\u0456\u043D"), /* @__PURE__ */ React.createElement("b", null, fmt(due[i]), ", 23:59"))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "plan-inline",
      onClick: () => box(
        "\u0417\u0430\u043F\u043B\u0430\u043D\u0443\u0432\u0430\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0443",
        /* @__PURE__ */ React.createElement(
          PlanEditor,
          {
            i,
            commit: (index, v) => {
              data.planning.status[index] = v.status;
              data.planning.days[index] = v.day;
              save();
              onSent();
              bump((x) => x + 1);
            }
          }
        )
      )
    },
    /* @__PURE__ */ React.createElement(StateMark, { index: planStatus(i) }),
    /* @__PURE__ */ React.createElement("span", { className: "grow" }, done(i) ? "\u0417\u0434\u0430\u043D\u043E" : lanes[planStatus(i)], /* @__PURE__ */ React.createElement("small", null, "\u041F\u043B\u0430\u043D \xB7 ", fmt(data.planning.days[i]))),
    /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 17 })
  ), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => startFocus(i) }, /* @__PURE__ */ React.createElement(Icon, { k: "focus" }), "\u0424\u043E\u043A\u0443\u0441-\u0442\u0430\u0439\u043C\u0435\u0440")), /* @__PURE__ */ React.createElement("section", { className: "panel checklist" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u043B\u0430\u043D \u0440\u043E\u0431\u043E\u0442\u0438"), /* @__PURE__ */ React.createElement("b", null, checked.length, "/3")), /* @__PURE__ */ React.createElement(Progress, { value: checked.length, max: 3 }), prompts[i].map((p, j) => /* @__PURE__ */ React.createElement("label", { key: j }, /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "check",
      type: "checkbox",
      checked: checked.includes(j),
      onChange: () => check(j)
    }
  ), /* @__PURE__ */ React.createElement("span", null, p)))))));
}
const program = [
  [
    "\u0412\u0430\u0440\u0448\u0430\u0432\u0430",
    "1 \u0441\u0435\u043C\u0435\u0441\u0442\u0440",
    "\u0410\u043D\u0433\u043B\u0456\u0439\u0441\u044C\u043A\u0430 B2",
    "\u041D\u0430\u0432\u0447\u0430\u043D\u043D\u044F \u0437\u0430 \u043E\u0431\u043C\u0456\u043D\u043E\u043C",
    "\u041F\u0456\u0434\u0433\u043E\u0442\u0443\u0439\u0442\u0435 \u043F\u0435\u0440\u0435\u043B\u0456\u043A \u0434\u0438\u0441\u0446\u0438\u043F\u043B\u0456\u043D, \u044F\u043A\u0456 \u0445\u043E\u0447\u0435\u0442\u0435 \u0432\u0438\u0432\u0447\u0438\u0442\u0438, \u0442\u0430 \u043E\u043F\u0438\u0448\u0456\u0442\u044C, \u044F\u043A \u0432\u043E\u043D\u0438 \u0434\u043E\u043F\u043E\u0432\u043D\u044F\u0442\u044C \u0432\u0430\u0448\u0443 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0443."
  ],
  [
    "\u041E\u043D\u043B\u0430\u0439\u043D",
    "8 \u0442\u0438\u0436\u043D\u0456\u0432",
    "\u041E\u0441\u043D\u043E\u0432\u0438 React",
    "\u041F\u0440\u043E\u0454\u043A\u0442 \u0443 \u043A\u043E\u043C\u0430\u043D\u0434\u0456",
    "\u0420\u043E\u0437\u043A\u0430\u0436\u0456\u0442\u044C \u043F\u0440\u043E \u0441\u0432\u0456\u0439 \u043D\u0430\u0432\u0447\u0430\u043B\u044C\u043D\u0438\u0439 \u043F\u0440\u043E\u0454\u043A\u0442 \u0456 \u043F\u0440\u043E \u0442\u0435, \u0449\u043E \u0445\u043E\u0447\u0435\u0442\u0435 \u043E\u043F\u0430\u043D\u0443\u0432\u0430\u0442\u0438 \u0440\u0430\u0437\u043E\u043C \u0456\u0437 \u043C\u0435\u043D\u0442\u043E\u0440\u043E\u043C."
  ],
  [
    "\u0425\u0430\u0440\u043A\u0456\u0432",
    "4 \u0437\u0443\u0441\u0442\u0440\u0456\u0447\u0456",
    "\u0420\u043E\u0431\u043E\u0442\u0430 \u0437 \u043B\u044E\u0434\u044C\u043C\u0438",
    "\u0415\u043A\u0441\u043A\u0443\u0440\u0441\u0456\u0457 \u043A\u0430\u043C\u043F\u0443\u0441\u043E\u043C",
    "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u0434\u0432\u0430 \u043C\u0456\u0441\u0446\u044F \u0432 \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0456, \u044F\u043A\u0456 \u0432\u0438 \u043F\u043E\u043A\u0430\u0437\u0430\u043B\u0438 \u0431 \u043F\u0435\u0440\u0448\u043E\u043A\u0443\u0440\u0441\u043D\u0438\u043A\u0430\u043C."
  ],
  [
    "\u041E\u043D\u043B\u0430\u0439\u043D",
    "2 \u0440\u0430\u0437\u0438 \u043D\u0430 \u0442\u0438\u0436\u0434\u0435\u043D\u044C",
    "\u041E\u0441\u043D\u043E\u0432\u0438 Python",
    "\u0410\u043D\u0430\u043B\u0456\u0437 \u043C\u0456\u0441\u044C\u043A\u0438\u0445 \u0434\u0430\u043D\u0438\u0445",
    "\u0417\u0430\u043F\u0440\u043E\u043F\u043E\u043D\u0443\u0439\u0442\u0435 \u0437\u0430\u043F\u0438\u0442\u0430\u043D\u043D\u044F, \u043D\u0430 \u044F\u043A\u0435 \u043C\u043E\u0436\u043D\u0430 \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0441\u0442\u0438 \u0437\u0430 \u0434\u043E\u043F\u043E\u043C\u043E\u0433\u043E\u044E \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0438\u0445 \u0434\u0430\u043D\u0438\u0445."
  ],
  [
    "\u041F\u0440\u0430\u0433\u0430",
    "2 \u0442\u0438\u0436\u043D\u0456",
    "\u0414\u043B\u044F \u0431\u0430\u043A\u0430\u043B\u0430\u0432\u0440\u0456\u0432",
    "\u0426\u0438\u0444\u0440\u043E\u0432\u0430 \u043A\u0443\u043B\u044C\u0442\u0443\u0440\u0430",
    "\u041E\u043F\u0438\u0448\u0456\u0442\u044C \u0442\u0435\u043C\u0443, \u044F\u043A\u0443 \u0445\u043E\u0442\u0456\u043B\u0438 \u0431 \u0434\u043E\u0441\u043B\u0456\u0434\u0438\u0442\u0438 \u0440\u0430\u0437\u043E\u043C \u0437\u0456 \u0441\u0442\u0443\u0434\u0435\u043D\u0442\u0430\u043C\u0438 \u0437 \u0456\u043D\u0448\u0438\u0445 \u043A\u0440\u0430\u0457\u043D."
  ],
  [
    "\u0425\u0430\u0440\u043A\u0456\u0432",
    "\u0413\u043D\u0443\u0447\u043A\u0438\u0439 \u0433\u0440\u0430\u0444\u0456\u043A",
    "\u0423\u0432\u0430\u0436\u043D\u0456\u0441\u0442\u044C \u0434\u043E \u0434\u0435\u0442\u0430\u043B\u0435\u0439",
    "\u0410\u0440\u0445\u0456\u0432 \u0431\u0456\u0431\u043B\u0456\u043E\u0442\u0435\u043A\u0438",
    "\u0420\u043E\u0437\u043A\u0430\u0436\u0456\u0442\u044C, \u044F\u043A\u0456 \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0441\u044C\u043A\u0456 \u0432\u0438\u0434\u0430\u043D\u043D\u044F \u0432\u0430\u043C \u0431\u0443\u043B\u043E \u0431 \u0446\u0456\u043A\u0430\u0432\u043E \u043E\u0446\u0438\u0444\u0440\u0443\u0432\u0430\u0442\u0438."
  ]
];
function OpportunityPage({ i }) {
  const o = all()[i], own = isOwnOffer(i), canModerate = opp === 4 && o.status === "\u041D\u0430 \u0440\u043E\u0437\u0433\u043B\u044F\u0434\u0456" && (demoOtherMod || !own), unavail = !own && !canModerate ? oppUnavailableReason(o) : "", info = program[i] || o.facts, existingApp = normalizeApp(data.apps[i]), hasActiveApp = !!existingApp && existingApp.status !== "withdrawn", [saved, setSaved] = useState(data.fav.includes(i)), [state, stage] = useState(hasActiveApp ? 2 : 0), draft = typeof data.letters[i] === "object" && data.letters[i] ? data.letters[i] : { motivation: data.letters[i] || "", brief: "", contact: "" }, [letter, write] = useState(draft.motivation || ""), [brief, writeBrief] = useState(draft.brief || ""), [contact, writeContact] = useState(draft.contact || ""), [formError, setFormError] = useState(""), [tab, pick] = useState(0);
  function saveDraft(next) {
    data.letters[i] = {
      motivation: next.motivation ?? letter,
      brief: next.brief ?? brief,
      contact: next.contact ?? contact
    };
    save();
  }
  function favorite() {
    if (own) return;
    data.fav = saved ? data.fav.filter((k) => k !== i) : [...data.fav, i];
    save();
    setSaved(!saved);
    toast(saved ? "\u0412\u0438\u043B\u0443\u0447\u0435\u043D\u043E \u0437 \u043E\u0431\u0440\u0430\u043D\u043E\u0433\u043E" : "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E \u0432 \u043E\u0431\u0440\u0430\u043D\u043E\u043C\u0443");
  }
  function submit(e) {
    e.preventDefault();
    setFormError("");
    if (!canAcceptApps(o) || own) return;
    if ((existingApp?.withdrawCount || 0) >= 3) {
      setFormError("\u0414\u043E\u0441\u044F\u0433\u043D\u0443\u0442\u043E \u043B\u0456\u043C\u0456\u0442\u0443 \u0432\u0456\u0434\u043A\u043B\u0438\u043A\u0430\u043D\u044C \u0434\u043B\u044F \u0446\u0456\u0454\u0457 \u043C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456 (3 \u0440\u0430\u0437\u0438).");
      return;
    }
    if (!isValidContact(contact)) {
      const msg = "\u041D\u0435\u0432\u0456\u0440\u043D\u0438\u0439 \u0444\u043E\u0440\u043C\u0430\u0442 \u043A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u0438\u0445 \u0434\u0430\u043D\u0438\u0445 (\u0432\u0432\u0435\u0434\u0456\u0442\u044C @telegram, +380... \u0430\u0431\u043E email)";
      setFormError(msg);
      toast(msg);
      return;
    }
    if (!brief.trim() || !letter.trim()) {
      const msg = "\u0417\u0430\u043F\u043E\u0432\u043D\u0456\u0442\u044C \u043A\u043E\u0440\u043E\u0442\u043A\u0438\u0439 \u043E\u043F\u0438\u0441 \u043F\u0440\u043E \u0441\u0435\u0431\u0435 \u0442\u0430 \u043C\u043E\u0442\u0438\u0432\u0430\u0446\u0456\u044E.";
      setFormError(msg);
      toast(msg);
      return;
    }
    data.apps[i] = {
      motivation: letter.trim(),
      brief: brief.trim(),
      contact: contact.trim() || currentUser.email,
      email: currentUser.email,
      name: currentUser.name,
      sentAt: nowStamp(),
      status: "sent",
      ownerComment: "",
      withdrawCount: existingApp?.withdrawCount || 0
    };
    delete data.letters[i];
    save();
    pushNotification("\u0417\u0430\u044F\u0432\u043A\u0443 \u043D\u0430\u0434\u0456\u0441\u043B\u0430\u043D\u043E", o.t, i);
    stage(2);
    burst();
    toast("\u0417\u0430\u044F\u0432\u043A\u0443 \u043D\u0430\u0434\u0456\u0441\u043B\u0430\u043D\u043E!");
  }
  function apply() {
    stage(1);
    setTimeout(() => {
      let field = $(".application textarea");
      field?.focus({ preventScroll: true });
      field?.scrollIntoView?.({ block: "center" });
    }, 80);
  }
  if (unavail) {
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
      PageHead,
      {
        kind: "opportunity",
        title: o.t,
        info: unavail,
        eyebrow: o.type,
        i
      }
    ), /* @__PURE__ */ React.createElement("div", { className: "details-layout opportunities" }, /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement("h2", null, unavail), /* @__PURE__ */ React.createElement("p", null, o.status === "\u0412\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E" ? "\u0426\u044F \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C \u0431\u0456\u043B\u044C\u0448\u0435 \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0433\u043B\u044F\u0434\u0443." : "\u0426\u044F \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C \u0442\u0438\u043C\u0447\u0430\u0441\u043E\u0432\u043E \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u0434\u043B\u044F \u043F\u0435\u0440\u0435\u0433\u043B\u044F\u0434\u0443, \u043E\u0441\u043A\u0456\u043B\u044C\u043A\u0438 \u043F\u0435\u0440\u0435\u0431\u0443\u0432\u0430\u0454 \u043D\u0430 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u0446\u0456 \u0430\u0431\u043E \u0434\u043E\u043E\u043F\u0440\u0430\u0446\u044E\u0432\u0430\u043D\u043D\u0456."), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: later(() => go(3)) }, "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438\u0441\u044F \u0434\u043E \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0443"))), /* @__PURE__ */ React.createElement("aside", { className: "stack application" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, saved && /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "pad fav-program",
        "aria-pressed": saved,
        onClick: favorite
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "save", fill: saved }),
      "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438 \u0437 \u043E\u0431\u0440\u0430\u043D\u043E\u0433\u043E"
    )))));
  }
  const recruiting = canAcceptApps(o);
  const canEdit = own && ["\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0430", "\u041F\u043E\u0442\u0440\u0435\u0431\u0443\u0454 \u043F\u0440\u0430\u0432\u043E\u043A", "\u041E\u043F\u0443\u0431\u043B\u0456\u043A\u043E\u0432\u0430\u043D\u043E"].includes(o.status);
  const canSubmitReview = own && (o.status === "\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0430" || o.status === "\u041F\u043E\u0442\u0440\u0435\u0431\u0443\u0454 \u043F\u0440\u0430\u0432\u043E\u043A" && !!o.editedAfterChanges);
  const canDelete = own && o.status === "\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0430";
  const activeApplicantsCount = own ? (o.applicants || []).filter((a) => a.status !== "withdrawn").length : 0;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    PageHead,
    {
      kind: "opportunity",
      title: o.t,
      info: o.org,
      eyebrow: o.type,
      i
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "details-layout opportunities" }, /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u0440\u043E \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C"), /* @__PURE__ */ React.createElement("div", { className: "ot-meta" }, o.status && /* @__PURE__ */ React.createElement("span", { className: oppStatusTone(o.status) }, o.status), /* @__PURE__ */ React.createElement("span", null, "\u0424\u0430\u0437\u0430 \xB7 ", phaseLabel(o.phase)), recruiting ? /* @__PURE__ */ React.createElement("span", { className: "ot-status-ok" }, "\u041D\u0430\u0431\u0456\u0440 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u043E") : /* @__PURE__ */ React.createElement("b", null, "\u041D\u0430\u0431\u0456\u0440 \u0437\u0430\u043A\u0440\u0438\u0442\u043E"), /* @__PURE__ */ React.createElement("em", null, paymentLabel(o))), /* @__PURE__ */ React.createElement("div", { className: "ot-tags" }, (o.tags || []).map((id) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: id,
      className: "ot-chip ot" + id[0],
      onClick: later(() => browseFacet(id))
    },
    facetLabel(id)
  ))), /* @__PURE__ */ React.createElement("p", { className: "break" }, o.info), info && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "program-facts" }, ["globe", "clock", "cap"].map((k, j) => /* @__PURE__ */ React.createElement("div", { key: j }, /* @__PURE__ */ React.createElement(Icon, { k }), /* @__PURE__ */ React.createElement("small", null, ["\u041B\u043E\u043A\u0430\u0446\u0456\u044F", "\u0422\u0440\u0438\u0432\u0430\u043B\u0456\u0441\u0442\u044C \u0430\u0431\u043E \u0433\u0440\u0430\u0444\u0456\u043A", "\u0423\u0447\u0430\u0441\u0442\u044C"][j]), /* @__PURE__ */ React.createElement("strong", null, info[j])))), /* @__PURE__ */ React.createElement("div", { className: "tabs" }, ["\u042F\u043A \u043F\u0456\u0434\u0433\u043E\u0442\u0443\u0432\u0430\u0442\u0438\u0441\u044F", "\u0415\u0442\u0430\u043F\u0438 \u0432\u0456\u0434\u0431\u043E\u0440\u0443"].map((label, j) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: j,
      className: tab === j ? "active" : "",
      onClick: () => pick(j)
    },
    label
  ))), tab === 0 ? /* @__PURE__ */ React.createElement("div", { key: "info", className: "program-copy" }, /* @__PURE__ */ React.createElement("h3", null, info[3]), /* @__PURE__ */ React.createElement("p", null, info[4])) : /* @__PURE__ */ React.createElement("ol", { key: "stages", className: "steps" }, [
    "\u041A\u043E\u0440\u043E\u0442\u043A\u0430 \u0437\u0430\u044F\u0432\u043A\u0430",
    "\u0420\u043E\u0437\u0433\u043B\u044F\u0434 \u043E\u0440\u0433\u0430\u043D\u0456\u0437\u0430\u0442\u043E\u0440\u043E\u043C",
    "\u0412\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u044C \u0443 \xAB\u041C\u043E\u0457 \u0437\u0430\u044F\u0432\u043A\u0438\xBB"
  ].map((s, j) => /* @__PURE__ */ React.createElement(
    "li",
    {
      className: j === 0 && state === 2 ? "passed" : "",
      key: j
    },
    s
  ))))), info && !own && !canModerate && /* @__PURE__ */ React.createElement("section", { className: "panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u0429\u0435 \u043C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456"), [1, 2].map((offset) => {
    let j = (i + offset) % publicOffers.length;
    return /* @__PURE__ */ React.createElement(
      PageLink,
      {
        key: j,
        icon: offset === 1 ? "globe" : "compass",
        title: publicOffers[j].t,
        sub: publicOffers[j].type,
        act: () => offer(j)
      }
    );
  }))), /* @__PURE__ */ React.createElement("aside", { className: "stack application" }, /* @__PURE__ */ React.createElement("section", { className: "panel stack" }, canModerate ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u044F"), /* @__PURE__ */ React.createElement("strong", null, o.status), /* @__PURE__ */ React.createElement("small", null, "\u041F\u043E\u0434\u0430\u043D\u043E: ", fmtStamp(o.submittedAt || o.updatedAt), " \xB7 ", o.ownerName || o.org, " \xB7 ", o.contact || o.ownerEmail || ""), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary approve",
      onClick: later(() => review(i, "approve"))
    },
    "\u0421\u0445\u0432\u0430\u043B\u0438\u0442\u0438"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad request-changes",
      onClick: () => requestChanges(i)
    },
    "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u043D\u0430 \u0434\u043E\u043E\u043F\u0440\u0430\u0446\u044E\u0432\u0430\u043D\u043D\u044F"
  ), /* @__PURE__ */ React.createElement("button", { className: "pad reject-opp", onClick: () => reject(i) }, "\u0412\u0456\u0434\u0445\u0438\u043B\u0438\u0442\u0438")) : own ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u0423\u043F\u0440\u0430\u0432\u043B\u0456\u043D\u043D\u044F \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044E"), /* @__PURE__ */ React.createElement("div", { className: "ot-meta" }, /* @__PURE__ */ React.createElement("span", { className: oppStatusTone(o.status) }, o.status)), o.reason && /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "ot-callout " + (o.status === "\u0412\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E" ? "is-bad" : "is-warn")
    },
    /* @__PURE__ */ React.createElement("small", null, "\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440 \u043C\u043E\u0434\u0435\u0440\u0430\u0442\u043E\u0440\u0430"),
    /* @__PURE__ */ React.createElement("span", { className: "break" }, o.reason)
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad edit-opp",
      disabled: !canEdit,
      onClick: () => editOpportunity(i)
    },
    "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438"
  ), (o.status === "\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0430" || o.status === "\u041F\u043E\u0442\u0440\u0435\u0431\u0443\u0454 \u043F\u0440\u0430\u0432\u043E\u043A") && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary submit-review",
      disabled: !canSubmitReview,
      onClick: () => submitForReview(i)
    },
    "\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u0442\u0438 \u043D\u0430 \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u044E"
  ), o.status === "\u041F\u043E\u0442\u0440\u0435\u0431\u0443\u0454 \u043F\u0440\u0430\u0432\u043E\u043A" && !o.editedAfterChanges && /* @__PURE__ */ React.createElement("small", null, "\u0412\u043D\u0435\u0441\u0456\u0442\u044C \u0437\u043C\u0456\u043D\u0438 \u043F\u0435\u0440\u0435\u0434 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u0438\u043C \u043D\u0430\u0434\u0441\u0438\u043B\u0430\u043D\u043D\u044F\u043C.")), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad delete-draft",
      disabled: !canDelete,
      onClick: () => deleteDraft(i)
    },
    "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438"
  ), o.status === "\u041E\u043F\u0443\u0431\u043B\u0456\u043A\u043E\u0432\u0430\u043D\u043E" && /* @__PURE__ */ React.createElement("label", { className: "tile-check" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      className: "hide-opp",
      checked: !!o.hidden,
      onChange: () => toggleHiddenOffer(i)
    }
  ), /* @__PURE__ */ React.createElement("span", null, "\u0421\u0445\u043E\u0432\u0430\u0442\u0438 \u0437 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0443")), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => people(i) }, "\u0412\u0456\u0434\u0433\u0443\u043A\u0438 \xB7 ", activeApplicantsCount), canEdit && /* @__PURE__ */ React.createElement("details", { className: "opt-cover" }, /* @__PURE__ */ React.createElement("summary", null, "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u043D\u044F"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => editBanner(i) }, "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u0442\u0438 \u043E\u0431\u043A\u043B\u0430\u0434\u0438\u043D\u043A\u0443"))) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad fav-program",
      "aria-pressed": saved,
      onClick: favorite
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "save", fill: saved }),
    saved ? "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E" : "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438"
  ), hasActiveApp ? /* @__PURE__ */ React.createElement("div", { className: "stack confirmed" }, /* @__PURE__ */ React.createElement(
    "span",
    {
      className: "tag " + (existingApp.status === "accepted" ? "good" : existingApp.status === "rejected" ? "urgent" : "")
    },
    appStatuses[existingApp.status] || "\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u043D\u043E"
  ), /* @__PURE__ */ React.createElement("h2", null, "\u0417\u0430\u044F\u0432\u043A\u0443 \u043F\u043E\u0434\u0430\u043D\u043E"), /* @__PURE__ */ React.createElement("small", null, fmtStamp(existingApp.sentAt), " \xB7 \u041A\u043E\u043D\u0442\u0430\u043A\u0442: ", existingApp.contact), existingApp.brief && /* @__PURE__ */ React.createElement("p", { className: "break" }, existingApp.brief), /* @__PURE__ */ React.createElement("p", { className: "break" }, existingApp.motivation), existingApp.ownerComment && /* @__PURE__ */ React.createElement("div", { className: "ot-callout" }, /* @__PURE__ */ React.createElement("small", null, "\u041A\u043E\u043C\u0435\u043D\u0442\u0430\u0440 \u043E\u0440\u0433\u0430\u043D\u0456\u0437\u0430\u0442\u043E\u0440\u0430"), /* @__PURE__ */ React.createElement("span", { className: "break" }, existingApp.ownerComment)), ["sent", "under_review"].includes(existingApp.status) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad withdraw-btn",
      onClick: () => confirmWithdrawApp(i)
    },
    "\u0412\u0456\u0434\u043A\u043B\u0438\u043A\u0430\u0442\u0438 \u0437\u0430\u044F\u0432\u043A\u0443"
  ), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: later(() => go(3, 2)) }, "\u041C\u043E\u0457 \u0437\u0430\u044F\u0432\u043A\u0438")) : !recruiting ? /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("h2", null, "\u041D\u0430\u0431\u0456\u0440 \u0437\u0430\u043A\u0440\u0438\u0442\u043E"), /* @__PURE__ */ React.createElement("p", null, "\u041E\u0440\u0433\u0430\u043D\u0456\u0437\u0430\u0442\u043E\u0440 \u043D\u0430\u0440\u0430\u0437\u0456 \u043D\u0435 \u043F\u0440\u0438\u0439\u043C\u0430\u0454 \u043D\u043E\u0432\u0456 \u0437\u0430\u044F\u0432\u043A\u0438."), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: later(() => go(3)) }, "\u0406\u043D\u0448\u0456 \u043C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456")) : (existingApp?.withdrawCount || 0) >= 3 ? /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u043E\u0432\u0442\u043E\u0440\u043D\u0435 \u043F\u043E\u0434\u0430\u043D\u043D\u044F \u043D\u0435\u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0435"), /* @__PURE__ */ React.createElement("p", null, "\u0412\u0438 \u0432\u0456\u0434\u043A\u043B\u0438\u043A\u0430\u043B\u0438 \u0437\u0430\u044F\u0432\u043A\u0443 \u043D\u0430 \u0446\u044E \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C \u043C\u0430\u043A\u0441\u0438\u043C\u0430\u043B\u044C\u043D\u0443 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0440\u0430\u0437\u0456\u0432 (3).")) : state === 0 ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u0425\u043E\u0447\u0435\u0442\u0435 \u0434\u043E\u043B\u0443\u0447\u0438\u0442\u0438\u0441\u044F?"), /* @__PURE__ */ React.createElement("p", null, "\u041A\u043E\u0440\u043E\u0442\u043A\u043E \u0440\u043E\u0437\u043A\u0430\u0436\u0456\u0442\u044C \u043F\u0440\u043E \u0441\u0435\u0431\u0435 \u0442\u0430 \u0447\u043E\u043C\u0443 \u043E\u0431\u0440\u0430\u043B\u0438 \u0446\u044E \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C."), /* @__PURE__ */ React.createElement("button", { className: "primary apply", onClick: apply }, "\u0412\u0456\u0434\u0433\u0443\u043A\u043D\u0443\u0442\u0438\u0441\u044F \u043D\u0430 \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C ", /* @__PURE__ */ React.createElement(Icon, { k: "arrow" }))) : /* @__PURE__ */ React.createElement("form", { className: "stack", noValidate: true, onSubmit: submit }, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u043E\u044F \u0437\u0430\u044F\u0432\u043A\u0430"), /* @__PURE__ */ React.createElement("small", null, currentUser.name, " \xB7 ", currentUser.email), /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("span", null, "\u041A\u043E\u043D\u0442\u0430\u043A\u0442\u043D\u0456 \u0434\u0430\u043D\u0456"), /* @__PURE__ */ React.createElement(
    "input",
    {
      name: "contact",
      value: contact,
      placeholder: currentUser.email,
      onChange: (e) => {
        writeContact(e.target.value);
        saveDraft({ contact: e.target.value });
      }
    }
  )), /* @__PURE__ */ React.createElement("small", null, "Telegram (@username), +380... \u0430\u0431\u043E email (\u0437\u0430 \u0437\u0430\u043C\u043E\u0432\u0447\u0443\u0432\u0430\u043D\u043D\u044F\u043C \u2014 \u043A\u043E\u0440\u043F\u043E\u0440\u0430\u0442\u0438\u0432\u043D\u0430 \u043F\u043E\u0448\u0442\u0430)"), /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("span", null, "\u041A\u043E\u0440\u043E\u0442\u043A\u043E \u043F\u0440\u043E \u0441\u0435\u0431\u0435"), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      name: "brief",
      rows: 3,
      maxLength: 600,
      value: brief,
      placeholder: "\u041A\u0443\u0440\u0441, \u043D\u0430\u0432\u0438\u0447\u043A\u0438 \u0430\u0431\u043E \u0434\u043E\u0441\u0432\u0456\u0434",
      onChange: (e) => {
        writeBrief(e.target.value);
        saveDraft({ brief: e.target.value });
      }
    }
  )), /* @__PURE__ */ React.createElement("label", null, /* @__PURE__ */ React.createElement("span", null, "\u041C\u043E\u0442\u0438\u0432\u0430\u0446\u0456\u044F"), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      name: "motivation",
      rows: 5,
      maxLength: 1200,
      value: letter,
      placeholder: "\u0427\u043E\u043C\u0443 \u0446\u0435 \u0446\u0456\u043A\u0430\u0432\u043E \u0441\u0430\u043C\u0435 \u0432\u0430\u043C?",
      onChange: (e) => {
        write(e.target.value);
        saveDraft({ motivation: e.target.value });
      }
    }
  )), formError && /* @__PURE__ */ React.createElement("small", { role: "alert", className: "banner-error" }, formError), /* @__PURE__ */ React.createElement("small", null, letter.length, "/1200"), /* @__PURE__ */ React.createElement("button", { type: "submit", className: "primary" }, "\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u0442\u0438 \u0432\u0456\u0434\u0433\u0443\u043A"), /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "link",
      onClick: () => stage(0)
    },
    "\u0417\u0433\u043E\u0440\u043D\u0443\u0442\u0438 \u0447\u0435\u0440\u043D\u0435\u0442\u043A\u0443"
  )))), /* @__PURE__ */ React.createElement("section", { className: "panel stack ot-info-panel" }, /* @__PURE__ */ React.createElement("h3", null, "\u041E\u0440\u0433\u0430\u043D\u0456\u0437\u0430\u0442\u043E\u0440 \u0456 \u0434\u0435\u0442\u0430\u043B\u0456"), /* @__PURE__ */ React.createElement("div", { className: "ot-owner-card" }, /* @__PURE__ */ React.createElement("span", { className: "ot-owner-avatar", "aria-hidden": "true" }, (o.ownerName || o.org).trim().slice(0, 1)), /* @__PURE__ */ React.createElement("div", { className: "ot-owner-copy" }, /* @__PURE__ */ React.createElement("b", null, o.ownerName || o.org), /* @__PURE__ */ React.createElement("small", null, o.contact || o.ownerEmail || currentUser.email))), /* @__PURE__ */ React.createElement("div", { className: "ot-date-grid" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Icon, { k: "cal", size: 14 }), /* @__PURE__ */ React.createElement("span", null, "\u0421\u0442\u0432\u043E\u0440\u0435\u043D\u043E")), /* @__PURE__ */ React.createElement("b", null, fmtStamp(o.createdAt))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement(Icon, { k: "clock", size: 14 }), /* @__PURE__ */ React.createElement("span", null, "\u041E\u043D\u043E\u0432\u043B\u0435\u043D\u043E")), /* @__PURE__ */ React.createElement("b", null, fmtStamp(o.updatedAt))))))));
}
function SplitGrip() {
  const [stacked, stack] = useState(innerWidth <= 900);
  const [ratio, setRatio] = useState(data.splitRatio ?? 50);
  const pointer = useRef(null), grip = useRef(null);
  useEffect(() => {
    const resize2 = () => stack(innerWidth <= 900);
    window.addEventListener("resize", resize2);
    return () => window.removeEventListener("resize", resize2);
  }, []);
  function apply(value, persist) {
    const next = Math.max(32, Math.min(68, Math.round(value)));
    grip.current.parentElement.style.setProperty("--split", next + "%");
    setRatio(next);
    if (persist) {
      data.splitRatio = next;
      save();
    }
  }
  function resize(e, finish) {
    if (e.pointerId !== pointer.current) return;
    const rect = grip.current.parentElement.getBoundingClientRect();
    const distance = stacked ? e.clientY - rect.top : e.clientX - rect.left;
    const length = stacked ? rect.height : rect.width;
    if (length) apply(distance * 100 / length, finish);
    if (finish) pointer.current = null;
  }
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      role: "separator",
      ref: grip,
      tabIndex: 0,
      className: "split-grip",
      "aria-label": "\u0420\u043E\u0437\u043C\u0456\u0440 \u043F\u0430\u043D\u0435\u043B\u0435\u0439",
      "aria-valuemin": 32,
      "aria-valuemax": 68,
      "aria-valuenow": ratio,
      "aria-orientation": stacked ? "horizontal" : "vertical",
      title: "\u041F\u043E\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0434\u043B\u044F \u0437\u043C\u0456\u043D\u0438 \u0440\u043E\u0437\u043C\u0456\u0440\u0443 \xB7 \u041F\u043E\u0434\u0432\u0456\u0439\u043D\u0438\u0439 \u043A\u043B\u0456\u043A \u2014 \u043F\u043E\u0440\u0456\u0432\u043D\u0443",
      onPointerDown: (e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        pointer.current = e.pointerId;
        e.currentTarget.setPointerCapture(e.pointerId);
      },
      onPointerMove: (e) => resize(e, false),
      onPointerUp: (e) => resize(e, true),
      onLostPointerCapture: () => {
        if (pointer.current !== null) apply(data.splitRatio ?? 50, false);
        pointer.current = null;
      },
      onDoubleClick: () => apply(50, true),
      onKeyDown: (e) => {
        const keys = { ArrowLeft: ratio - 2, ArrowUp: ratio - 2, ArrowRight: ratio + 2, ArrowDown: ratio + 2, Home: 32, End: 68, Enter: 50 };
        if (!Object.hasOwn(keys, e.key)) return;
        e.preventDefault();
        apply(keys[e.key], true);
      }
    },
    /* @__PURE__ */ React.createElement("span", null, ratio, "%")
  );
}
function OpenWork({ i, courseId }) {
  const [tabs, update] = useState(data.openTasks), [side, setSide] = useState(detail?.side ?? null);
  const inCourse = courseId !== void 0;
  const currentCourse = courseId ?? (i !== void 0 ? subjectOf(i) : null);
  const [, refreshStatus] = useState(0);
  function beside(n) {
    if (n !== null && !tabs.includes(n)) {
      data.openTasks = [...tabs, n];
      update(data.openTasks);
      save();
    }
    if (inCourse && n !== null) {
      requestAnimationFrame(() => document.querySelector(".work-strip")?.scrollIntoView?.({ block: "nearest" }));
    }
    detail.side = n;
    remember();
    setSide(n);
  }
  const rail = useRef(null);
  useLayoutEffect(() => {
    const node = rail.current?.querySelector(".current") || rail.current?.querySelector(".secondary");
    if (node) rail.current.scrollLeft = Math.max(0, node.offsetLeft - 15);
  }, [i, side]);
  function select(n) {
    if (i === void 0) {
      if (inCourse && side !== null && n !== side) return beside(n);
      return assignment(n);
    }
    if (i === n) return;
    const partner = side === n ? i : side;
    detail = { kind: "assignment", i: n, side: data.openTasks.includes(partner) ? partner : null };
    visit("assignment/" + (n + 1), !!history.state?.up, true);
  }
  const moving = useRef(null);
  const [dragging, dragTab] = useState(null);
  const [over, highlightTab] = useState(null);
  function beginTab(n) {
    moving.current = n;
    dragTab(n);
  }
  function endTab() {
    moving.current = null;
    dragTab(null);
    highlightTab(null);
  }
  function moveTab(n, target) {
    if (n === target || !tabs.includes(target)) return;
    const next = tabs.filter((t) => t !== n);
    next.splice(tabs.indexOf(target), 0, n);
    data.openTasks = next;
    update(next);
    save();
    requestAnimationFrame(() => rail.current?.querySelector('[data-tab="' + n + '"]')?.scrollIntoView?.({ block: "nearest", inline: "nearest" }));
  }
  function dropTab(target) {
    const n = moving.current;
    endTab();
    if (n === null || target == null) return;
    if (target === "right") {
      if (n === i && side !== null) select(side);
      else if (n !== i) beside(n);
    } else if (target === "left") {
      if (inCourse) showDetail("assignment", n, side !== n ? side : null);
      else select(n);
    } else moveTab(n, target);
  }
  function tabTarget(e) {
    const el = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-tab],[data-pane]");
    if (!el) return null;
    if (el.dataset.tab !== void 0) {
      const rect = rail.current.getBoundingClientRect();
      if (e.clientX > rect.right - 28) rail.current.scrollLeft += 24;
      if (e.clientX < rect.left + 28) rail.current.scrollLeft -= 24;
      return Number(el.dataset.tab);
    }
    if (side === null && e.clientX > el.getBoundingClientRect().left + el.clientWidth / 2) return "right";
    return el.dataset.pane;
  }
  function targetEvents() {
    return {
      onDragOverCapture(e) {
        if (moving.current === null) return;
        e.preventDefault();
        e.stopPropagation();
        highlightTab(tabTarget(e));
      },
      onDropCapture(e) {
        if (moving.current === null) return;
        e.preventDefault();
        e.stopPropagation();
        dropTab(tabTarget(e));
      }
    };
  }
  function dismiss(n) {
    const rest = tabs.filter((t) => n !== t);
    data.openTasks = rest;
    save();
    if (n === i) {
      if (side !== null) {
        setTimeout(() => select(side), 0);
        return;
      }
      setTimeout(
        () => rest.length ? select(rest[Math.max(0, tabs.indexOf(n) - 1)]) : go(1, 1),
        0
      );
      return;
    }
    if (n === side) beside(null);
    update(rest);
  }
  function chooser(split) {
    box(
      split ? "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043F\u043E\u0440\u0443\u0447" : "\u041D\u043E\u0432\u0430 \u0432\u043A\u043B\u0430\u0434\u043A\u0430",
      /* @__PURE__ */ React.createElement("div", { className: "task-picker" }, split && !inCourse && /* @__PURE__ */ React.createElement("button", { className: "line pair-course", onClick: later(() => showDetail("course", subjectOf(i), i)) }, /* @__PURE__ */ React.createElement(Icon, { k: "book" }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, "\u041C\u0430\u0442\u0435\u0440\u0456\u0430\u043B\u0438 \u043A\u0443\u0440\u0441\u0443", /* @__PURE__ */ React.createElement("small", null, courses[subjectOf(i)])), /* @__PURE__ */ React.createElement(Icon, { k: "split" })), taskIds.filter((n) => n !== i && (split || !tabs.includes(n))).sort((a, b) => Number(subjectOf(b) === currentCourse) - Number(subjectOf(a) === currentCourse)).map((n) => /* @__PURE__ */ React.createElement(
        "button",
        {
          key: n,
          className: "line",
          "data-pick": n,
          onClick: later(() => {
            if (!split) return inCourse ? assignment(n) : select(n);
            beside(n);
          })
        },
        /* @__PURE__ */ React.createElement(Icon, { k: symbols[subjectOf(n)] }),
        /* @__PURE__ */ React.createElement("span", { className: "grow" }, tasks[n], /* @__PURE__ */ React.createElement("small", null, courses[subjectOf(n)], " \xB7", " ", done(n) ? "\u0417\u0434\u0430\u043D\u043E" : data.drafts[n] ? "\u0427\u0435\u0440\u043D\u0435\u0442\u043A\u0430" : deadline(n))),
        /* @__PURE__ */ React.createElement(Icon, { k: "arrow" })
      )))
    );
  }
  if (!inCourse && i === void 0 && !tabs.length) return null;
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "work-strip" }, (inCourse || i !== void 0) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "material-tab",
      "aria-pressed": inCourse,
      title: courses[currentCourse],
      onClick: later(() => inCourse ? beside(null) : course(currentCourse))
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "book", size: 17 }),
    " \u041A\u0443\u0440\u0441"
  ), /* @__PURE__ */ React.createElement("div", { className: "desk-options", ref: rail, ...targetEvents() }, tabs.map((n) => /* @__PURE__ */ React.createElement(
    "div",
    {
      key: n,
      "data-tab": n,
      draggable: true,
      onDragStart: (e) => {
        if (e.target.closest(".tab-handle")) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("application/x-universe-tab", String(n));
        beginTab(n);
      },
      onDragEnd: endTab,
      className: "work-tab " + (dragging === n ? "drag-tab " : "") + (over === n ? "over-tab " : "") + (n === i ? "current" : n === side ? "secondary" : "")
    },
    /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "tab-handle",
        title: "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0443\u0442\u0438 \u0432\u043A\u043B\u0430\u0434\u043A\u0443 \xB7 \u0421\u0442\u0440\u0456\u043B\u043A\u0438 \u0434\u043B\u044F \u0437\u043C\u0456\u043D\u0438 \u043F\u043E\u0440\u044F\u0434\u043A\u0443",
        "aria-label": "\u041F\u0435\u0440\u0435\u043C\u0456\u0441\u0442\u0438\u0442\u0438 \u0432\u043A\u043B\u0430\u0434\u043A\u0443 \xB7 " + tasks[n],
        draggable: false,
        onPointerDown: (e) => {
          if (e.button !== 0) return;
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          beginTab(n);
        },
        onPointerMove: (e) => {
          if (moving.current === n && e.currentTarget.hasPointerCapture(e.pointerId))
            highlightTab(tabTarget(e));
        },
        onPointerUp: (e) => {
          if (moving.current === n) dropTab(tabTarget(e));
        },
        onPointerCancel: endTab,
        onKeyDown: (e) => {
          if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
          e.preventDefault();
          moveTab(n, tabs[tabs.indexOf(n) + (e.key === "ArrowRight" ? 1 : -1)]);
        }
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "grip", size: 15 })
    ),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "select-task",
        "aria-pressed": n === i || n === side,
        title: tasks[n],
        onClick: later(() => select(n))
      },
      /* @__PURE__ */ React.createElement(Icon, { k: symbols[subjectOf(n)], size: 16 }),
      /* @__PURE__ */ React.createElement("span", null, tasks[n])
    ),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        "aria-label": "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \xB7 " + tasks[n],
        className: "close-task",
        onClick: () => dismiss(n)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 15 })
    )
  ))), inCourse && side === null && !tabs.includes(nextWork(courseId)) && /* @__PURE__ */ React.createElement("button", { className: "quick-work", onClick: later(() => assignment(nextWork(courseId))) }, /* @__PURE__ */ React.createElement(Icon, { k: "file", size: 16 }), " \u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F"), tabs.length < taskIds.length && /* @__PURE__ */ React.createElement("button", { className: "new-task-tab", onClick: () => chooser(false) }, "\uFF0B \u0412\u043A\u043B\u0430\u0434\u043A\u0430"), (inCourse || i !== void 0) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "split-task",
      "aria-pressed": side !== null,
      onClick: () => side !== null ? beside(null) : chooser(true)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "split", size: 17 }),
    side !== null ? "\u0417\u0433\u043E\u0440\u043D\u0443\u0442\u0438" : "Split \xB7 \u041F\u043E\u0440\u0443\u0447"
  )), (inCourse || i !== void 0) && /* @__PURE__ */ React.createElement(
    "div",
    {
      className: side !== null ? "work-panes dual" : "work-panes",
      style: { "--split": (data.splitRatio ?? 50) + "%" },
      ...targetEvents(),
      "data-drop": over === "left" || over === "right" ? over : void 0
    },
    inCourse && /* @__PURE__ */ React.createElement("article", { className: "work-pane course-pane", key: "course", "data-pane": "left" }, /* @__PURE__ */ React.createElement(CoursePage, { i: courseId, side, beside })),
    [i ?? null, side].filter((n) => n !== null).map((n) => /* @__PURE__ */ React.createElement("article", { key: n, className: "work-pane", "data-pane": n === side ? "right" : "left" }, /* @__PURE__ */ React.createElement(TaskPage, { i: n, onSent: () => refreshStatus((v) => v + 1) }))),
    side !== null && /* @__PURE__ */ React.createElement(SplitGrip, null)
  ));
}
function DetailView() {
  const { kind, i } = detail;
  useLayoutEffect(() => {
    document.querySelector(".folio h1")?.focus({ preventScroll: true });
  }, []);
  return /* @__PURE__ */ React.createElement("div", { className: "detail-screen" }, kind === "course" ? /* @__PURE__ */ React.createElement(OpenWork, { courseId: i }) : kind === "assignment" ? /* @__PURE__ */ React.createElement(OpenWork, { i }) : /* @__PURE__ */ React.createElement(OpportunityPage, { i }));
}
const series = [
  [12, 14, 13, 15, 16, 14, 17, 16, 15, 17, 19, 16, 17, 19],
  [14, 16, 15, 17, 15, 18, 16, 17, 18, 19, 17, 18, 19, 18],
  [15, 13, 16, 14, 14, 17, 16, 15, 16, 18, 16, 15, 18, 16],
  [13, 15, 14, 16, 18, 16, 17, 15, 17, 18, 16, 18, 17, 18],
  [11, 13, 14, 12, 14, 16, 14, 13, 15, 16, 17, 15, 14, 17],
  [17, 16, 18, 18, 17, 19, 18, 20, 18, 19, 20, 18, 20, 19]
].map((a, i) => a.concat(grades[i]));
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;
const trendAll = series[0].map((_, w) => avg(series.map((row) => row[w])));
const digit = (n) => n.toFixed(1).replace(".", ",");
const scoreDate = (w) => fmt((w - 14) * 7, { day: "numeric", month: "short" }).replace(/\.$/, "");
const scoreFull = (w) => fmt((w - 14) * 7);
const labels = [
  "\u0417\u043D\u0430\u0439\u043E\u043C\u0441\u0442\u0432\u043E \u0437 \u043A\u0443\u0440\u0441\u043E\u043C",
  "\u0411\u0430\u0437\u043E\u0432\u0456 \u043F\u043E\u043D\u044F\u0442\u0442\u044F",
  "\u0406\u043D\u0434\u0438\u0432\u0456\u0434\u0443\u0430\u043B\u044C\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430",
  "\u041A\u043E\u043D\u0442\u0440\u043E\u043B\u044C \u0437\u043D\u0430\u043D\u044C",
  "\u041F\u0440\u0430\u043A\u0442\u0438\u0447\u043D\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F",
  "\u0421\u0430\u043C\u043E\u0441\u0442\u0456\u0439\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430",
  "\u041F\u0440\u043E\u043C\u0456\u0436\u043D\u0438\u0439 \u0442\u0435\u0441\u0442",
  "\u0420\u043E\u0431\u043E\u0442\u0430 \u0432 \u043A\u043E\u043C\u0430\u043D\u0434\u0456",
  "\u0410\u043D\u0430\u043B\u0456\u0437 \u043F\u0440\u0438\u043A\u043B\u0430\u0434\u0443",
  "\u041F\u0440\u0430\u043A\u0442\u0438\u043A\u0443\u043C",
  "\u041F\u0456\u0434\u0441\u0443\u043C\u043E\u043A \u043C\u043E\u0434\u0443\u043B\u044F",
  "\u0417\u0430\u0445\u0438\u0441\u0442 \u0440\u043E\u0431\u043E\u0442\u0438",
  "\u0422\u0435\u043C\u0430\u0442\u0438\u0447\u043D\u0438\u0439 \u0442\u0435\u0441\u0442",
  "\u041F\u0456\u0434\u0441\u0443\u043C\u043A\u043E\u0432\u0430 \u0432\u043F\u0440\u0430\u0432\u0430"
];
const tracks = [
  "#7758ed",
  "#00a68a",
  "#ec8443",
  "#4489ec",
  "#d85f97",
  "#c4911f"
];
const bands = [
  [18, 20, "18\u201320"],
  [16, 17, "16\u201317"],
  [14, 15, "14\u201315"],
  [0, 13, "0\u201313"]
];
const swatchBand = ["#7661ec", "#21b098", "#edab4c", "#e67687"];
const studyRecords = series.flatMap(
  (marks, i) => marks.map((score, w) => ({
    i,
    w,
    score,
    title: w === 14 ? topics[i] : labels[w]
  }))
).sort((a, b) => b.w - a.w || a.i - b.i);
function Delta({ amount }) {
  let d = Math.round(amount * 10) / 10;
  return /* @__PURE__ */ React.createElement("span", { className: "delta " + (d > 0 ? "up" : d < 0 ? "down" : "flat") }, d > 0 ? "\u2197 +" : d < 0 ? "\u2198 \u2212" : "\u2192 ", digit(Math.abs(d)));
}
function trace(values, width, height, lo, hi, margin = 0) {
  const step = (width - 2 * margin) / (values.length - 1);
  const p = values.map((v, i) => [
    margin + i * step,
    margin + (height - 2 * margin) * (hi - v) / (hi - lo)
  ]);
  const dif = p.slice(1).map((v, i) => v[1] - p[i][1]);
  const slopes = p.map((_, i) => {
    if (!i) return dif[0];
    if (i === dif.length) return dif[i - 1];
    const a = dif[i - 1], b = dif[i];
    return a * b <= 0 ? 0 : 2 * a * b / (a + b);
  });
  let d = "M" + p[0].join(",");
  for (let i = 1; i < p.length; i++) {
    const [x, y] = p[i - 1], [x2, y2] = p[i];
    d += " C" + [
      x + step / 3,
      y + slopes[i - 1] / 3,
      x2 - step / 3,
      y2 - slopes[i] / 3,
      x2,
      y2
    ].join(" ");
  }
  return d;
}
function Spark({ values }) {
  return /* @__PURE__ */ React.createElement("svg", { className: "spark", viewBox: "0 0 84 32", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
    "path",
    {
      d: trace(values, 84, 32, 10, 20, 3),
      stroke: "currentColor",
      strokeWidth: "2.3",
      fill: "none",
      pathLength: "1",
      strokeLinecap: "round"
    }
  ), /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "81",
      cy: 3 + 26 * (20 - values.at(-1)) / 10,
      r: "2.9",
      fill: "currentColor"
    }
  ));
}
function Trend({
  courseId,
  period,
  weekIndex,
  selectWeek,
  compare,
  resetWeek
}) {
  const start = 15 - period, values = (courseId < 0 ? trendAll : series[courseId]).slice(start), base = trendAll.slice(start);
  const [hover, point] = useState(null);
  const idx = hover ?? (weekIndex === null ? period - 1 : weekIndex - start);
  const x = (i) => 100 * i / (period - 1), y = (v) => 10 * (20 - v);
  const path = trace(values, 700, 240, 10, 20);
  function inspect(e) {
    let rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    point(
      Math.min(
        period - 1,
        Math.max(
          0,
          Math.round((e.clientX - rect.left) * (period - 1) / rect.width)
        )
      )
    );
  }
  function jump(e, j) {
    const n = { ArrowRight: j + 1, ArrowLeft: j - 1, Home: 0, End: period - 1 }[e.key];
    if (n === void 0) return;
    e.preventDefault();
    e.currentTarget.parentNode.querySelectorAll("button")[Math.max(0, Math.min(period - 1, n))].focus();
  }
  const tickCount = period === 15 ? [0, 3, 6, 9, 12, 14] : period === 8 ? [0, 2, 4, 6, 7] : [0, 1, 2, 3];
  return /* @__PURE__ */ React.createElement("div", { className: "plot-space" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "plot",
      onPointerMove: inspect,
      onClick: (e) => {
        if (e.target.closest("button")) return;
        const box2 = e.currentTarget.getBoundingClientRect();
        if (!box2.width) return;
        point(null);
        selectWeek(
          start + Math.min(
            period - 1,
            Math.max(
              0,
              Math.round(
                (e.clientX - box2.left) * (period - 1) / box2.width
              )
            )
          )
        );
      },
      onPointerLeave: () => point(null),
      onBlur: (e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) point(null);
      }
    },
    [20, 18, 16, 14, 12, 10].map((v) => /* @__PURE__ */ React.createElement("div", { key: v, className: "grid-rule", style: { top: y(v) + "%" } }, /* @__PURE__ */ React.createElement("span", null, v))),
    /* @__PURE__ */ React.createElement(
      "svg",
      {
        className: "graph-path",
        viewBox: "0 0 700 240",
        preserveAspectRatio: "none",
        "aria-hidden": "true"
      },
      /* @__PURE__ */ React.createElement("defs", null, /* @__PURE__ */ React.createElement("linearGradient", { id: "gradeWash", gradientTransform: "rotate(90 .5 .5)" }, /* @__PURE__ */ React.createElement("stop", { stopColor: "currentColor", stopOpacity: ".26" }), /* @__PURE__ */ React.createElement("stop", { offset: "1", stopColor: "currentColor", stopOpacity: ".01" }))),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          d: path + " L700 240 L0 240Z",
          fill: "url(#gradeWash)",
          className: "wash"
        }
      ),
      compare && courseId >= 0 && /* @__PURE__ */ React.createElement(
        "path",
        {
          d: trace(base, 700, 240, 10, 20),
          stroke: "var(--sub)",
          fill: "none",
          strokeWidth: "2",
          strokeDasharray: "5 6",
          vectorEffect: "non-scaling-stroke"
        }
      ),
      /* @__PURE__ */ React.createElement(
        "path",
        {
          className: "graph-stroke",
          d: path,
          pathLength: "1",
          stroke: "currentColor",
          fill: "none",
          vectorEffect: "non-scaling-stroke",
          strokeLinecap: "round",
          strokeWidth: "3.5"
        }
      )
    ),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        "aria-hidden": "true",
        className: "cursor-rule",
        style: { left: x(idx) + "%", top: y(values[idx]) + "%" }
      }
    ),
    values.map((v, j) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: j,
        className: "grade-dot " + (idx === j ? "lit" : ""),
        style: { left: x(j) + "%", top: y(v) + "%", "--d": j * 24 + "ms" },
        onFocus: () => point(j),
        onClick: () => {
          point(null);
          selectWeek(start + j);
        },
        onKeyDown: (e) => jump(e, j),
        "aria-label": scoreFull(start + j) + ", " + digit(v) + " \u0437 20",
        "aria-pressed": weekIndex === j + start
      }
    )),
    /* @__PURE__ */ React.createElement(
      "div",
      {
        className: "marker " + (idx === 0 ? "first" : idx === period - 1 ? "last" : ""),
        style: {
          left: x(idx) + "%",
          top: y(values[idx]) + "%",
          "--align": x(idx) < 24 ? "0%" : x(idx) > 76 ? "-100%" : "-50%"
        }
      },
      /* @__PURE__ */ React.createElement("strong", null, digit(values[idx])),
      /* @__PURE__ */ React.createElement("span", null, scoreDate(start + idx)),
      compare && courseId >= 0 && /* @__PURE__ */ React.createElement("span", null, "\u0423\u0441\u0456 \xB7 ", digit(base[idx]))
    ),
    tickCount.map((t) => /* @__PURE__ */ React.createElement(
      "span",
      {
        key: t,
        className: "graph-date " + (t === 0 ? "first" : t === period - 1 ? "last" : ""),
        style: { left: x(t) + "%" }
      },
      scoreDate(start + t)
    ))
  ), /* @__PURE__ */ React.createElement("div", { className: "chart-hint" }, weekIndex !== null ? /* @__PURE__ */ React.createElement("button", { className: "link", onClick: resetWeek }, "\u0416\u0443\u0440\u043D\u0430\u043B \u0437\u0430 ", scoreFull(weekIndex), " ", /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 14 })) : /* @__PURE__ */ React.createElement("span", null, "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u0442\u043E\u0447\u043A\u0443, \u0449\u043E\u0431 \u043F\u043E\u0431\u0430\u0447\u0438\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0438 \u0437\u0430 \u0446\u0435\u0439 \u0442\u0438\u0436\u0434\u0435\u043D\u044C.")));
}
function Distribution({ records, band, setBand }) {
  const counts = bands.map(
    ([low, high]) => records.filter((r) => r.score >= low && r.score <= high).length
  );
  const [hot, highlight] = useState(null), index = hot ?? band;
  return /* @__PURE__ */ React.createElement("section", { className: "panel spread-panel" }, /* @__PURE__ */ React.createElement("h2", null, "\u0420\u043E\u0437\u043F\u043E\u0434\u0456\u043B \u043E\u0446\u0456\u043D\u043E\u043A"), /* @__PURE__ */ React.createElement("div", { className: "wheel" }, /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 140 140", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement(
    "circle",
    {
      cx: "70",
      cy: "70",
      r: "57",
      fill: "none",
      stroke: "var(--line)",
      strokeWidth: "15"
    }
  ), counts.map((c, i) => {
    if (!c) return null;
    let length = c / records.length * 100, offset = counts.slice(0, i).reduce((a, b) => a + b, 0) / records.length * 100;
    return /* @__PURE__ */ React.createElement(
      "circle",
      {
        className: "slice",
        key: i,
        cx: "70",
        cy: "70",
        r: "57",
        fill: "none",
        stroke: swatchBand[i],
        strokeWidth: i === index ? 20 : 15,
        opacity: index < 0 || i === index ? 1 : 0.25,
        pathLength: "100",
        strokeDasharray: Math.max(0.2, length - (c === records.length ? 0 : 0.65)) + " " + (100 - Math.max(0.2, length - (c === records.length ? 0 : 0.65))),
        strokeDashoffset: -offset,
        transform: "rotate(-90 70 70)",
        onPointerEnter: () => highlight(i),
        onPointerLeave: () => highlight(null),
        onClick: () => setBand(i === band ? -1 : i)
      }
    );
  })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, index < 0 ? records.length : Math.round(100 * counts[index] / records.length) + "%"), /* @__PURE__ */ React.createElement("small", null, index < 0 ? "\u0423\u0441\u044C\u043E\u0433\u043E \u0440\u043E\u0431\u0456\u0442" : bands[index][2] + " \u0431\u0430\u043B\u0456\u0432"))), /* @__PURE__ */ React.createElement("div", { className: "band-list" }, bands.map(([lo, hi, name], i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: name,
      disabled: !counts[i],
      onPointerEnter: () => highlight(i),
      onPointerLeave: () => highlight(null),
      "aria-pressed": band === i,
      onClick: () => setBand(band === i ? -1 : i)
    },
    /* @__PURE__ */ React.createElement("i", { style: { background: swatchBand[i] } }),
    /* @__PURE__ */ React.createElement("span", null, name, " \u0431\u0430\u043B\u0456\u0432"),
    /* @__PURE__ */ React.createElement("strong", null, counts[i])
  ))));
}
function ScoreJournal({
  records,
  band,
  setBand,
  weekIndex,
  resetWeek,
  courseId
}) {
  const [order, sortBy] = useState("recent"), [limit, more] = useState(5), [open, expand] = useState(null);
  let filtered = records.filter(
    ({ score }) => band === -1 || score >= bands[band][0] && score <= bands[band][1]
  );
  if (order !== "recent")
    filtered.sort(
      (a, b) => order === "best" ? b.score - a.score : a.score - b.score
    );
  return /* @__PURE__ */ React.createElement("section", { className: "panel journal" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("h2", null, "\u0416\u0443\u0440\u043D\u0430\u043B \u043E\u0446\u0456\u043D\u043E\u043A ", /* @__PURE__ */ React.createElement("small", null, filtered.length)), /* @__PURE__ */ React.createElement(
    "select",
    {
      "aria-label": "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u043E\u0446\u0456\u043D\u043E\u043A",
      value: order,
      onChange: (e) => sortBy(e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "recent" }, "\u0421\u043F\u043E\u0447\u0430\u0442\u043A\u0443 \u043D\u043E\u0432\u0456"),
    /* @__PURE__ */ React.createElement("option", { value: "best" }, "\u041D\u0430\u0439\u0432\u0438\u0449\u0456 \u0431\u0430\u043B\u0438"),
    /* @__PURE__ */ React.createElement("option", { value: "low" }, "\u041D\u0430\u0439\u043D\u0438\u0436\u0447\u0456 \u0431\u0430\u043B\u0438")
  )), (band !== -1 || weekIndex !== null) && /* @__PURE__ */ React.createElement("div", { className: "flex chips" }, weekIndex !== null && /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: resetWeek }, scoreFull(weekIndex), /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 15 })), band !== -1 && /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => setBand(-1) }, bands[band][2], " \u0431\u0430\u043B\u0456\u0432 ", /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 15 }))), filtered.slice(0, limit).map((r) => {
    const key = r.i + "-" + r.w, isOpen = open === key;
    return /* @__PURE__ */ React.createElement("div", { className: "assessment " + (isOpen ? "expanded" : ""), key }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "line",
        "aria-expanded": isOpen,
        onClick: () => expand(isOpen ? null : key)
      },
      /* @__PURE__ */ React.createElement("span", { className: "date-stamp" }, scoreDate(r.w)),
      /* @__PURE__ */ React.createElement("span", { className: "grow" }, r.title, /* @__PURE__ */ React.createElement("small", null, courseId < 0 ? courses[r.i] : teacher[r.i])),
      /* @__PURE__ */ React.createElement("span", { className: "grade-num" }, r.score, /* @__PURE__ */ React.createElement("span", null, " / 20")),
      /* @__PURE__ */ React.createElement(Icon, { k: "right", size: 16 })
    ), isOpen && /* @__PURE__ */ React.createElement("div", { className: "assessment-note" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("b", null, teacher[r.i]), /* @__PURE__ */ React.createElement("span", { className: "muted" }, r.score * 5, "%")), /* @__PURE__ */ React.createElement("div", { className: "completion" }, /* @__PURE__ */ React.createElement("div", { style: { width: r.score * 5 + "%" } })), /* @__PURE__ */ React.createElement("p", null, r.score === 20 ? "\u0412\u0456\u0434\u043C\u0456\u043D\u043D\u043E, \u0443\u0441\u0456 \u0432\u0438\u043C\u043E\u0433\u0438 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u043E." : r.score >= 16 ? "\u0414\u043E\u0431\u0440\u0430 \u0440\u043E\u0431\u043E\u0442\u0430. \u0414\u043E\u0434\u0430\u0439\u0442\u0435 \u0431\u0456\u043B\u044C\u0448\u0435 \u043F\u0440\u0438\u043A\u043B\u0430\u0434\u0456\u0432 \u0434\u043E \u0432\u0438\u0441\u043D\u043E\u0432\u043A\u0456\u0432." : "\u041F\u043E\u0432\u0442\u043E\u0440\u0456\u0442\u044C \u043A\u043B\u044E\u0447\u043E\u0432\u0456 \u043F\u043E\u043D\u044F\u0442\u0442\u044F \u0439 \u043F\u043E\u044F\u0441\u043D\u0456\u0442\u044C \u043A\u043E\u0436\u0435\u043D \u043A\u0440\u043E\u043A \u0440\u043E\u0437\u0432\u2019\u044F\u0437\u0430\u043D\u043D\u044F."), /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("button", { className: "link", onClick: later(() => course(r.i)) }, "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u043A\u0443\u0440\u0441 ", /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 16 })))));
  }), limit < filtered.length && /* @__PURE__ */ React.createElement("button", { className: "pad show-more", onClick: () => more(limit + 8) }, "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0449\u0435 \xB7 ", filtered.length - limit));
}
function GradeLab() {
  const [courseId, select] = useState(chartCourse), [period, periodChange] = useState(chartPeriod), [selected, pin] = useState(null), [band, filterBy] = useState(-1), [compare, overlay] = useState(true);
  const start = 15 - period, values = (courseId < 0 ? trendAll : series[courseId]).slice(start);
  const records = studyRecords.filter(
    (r) => r.w >= start && (courseId < 0 || r.i === courseId)
  ), shown = records.filter((r) => selected === null || r.w === selected);
  const accent = courseId === -1 ? "var(--a)" : tracks[courseId];
  function weekAt(w) {
    pin(w === selected ? null : w);
    filterBy(-1);
  }
  function changeSubject(i) {
    chartCourse = i;
    select(i);
    weekAt(null);
  }
  function changePeriod(n) {
    chartPeriod = n;
    periodChange(n);
    weekAt(null);
  }
  const context = courseId + "-" + period;
  const name = courseId === -1 ? "\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438" : courses[courseId];
  return /* @__PURE__ */ React.createElement("div", { className: "grades-hub", style: { "--chart": accent } }, /* @__PURE__ */ React.createElement("div", { className: "bar grade-toolbar wrapline" }, /* @__PURE__ */ React.createElement("div", { className: "period-label" }, /* @__PURE__ */ React.createElement(Icon, { k: "cal", size: 18 }), scoreFull(start), " \u2013 ", scoreFull(14), " 2026", " ", /* @__PURE__ */ React.createElement("span", { className: "tag" }, "\u0414\u0435\u043C\u043E\u0434\u0430\u043D\u0456")), /* @__PURE__ */ React.createElement("div", { className: "tabs periods", "aria-label": "\u041F\u0435\u0440\u0456\u043E\u0434" }, [
    [4, "4 \u0442\u0438\u0436\u043D\u0456"],
    [8, "8 \u0442\u0438\u0436\u043D\u0456\u0432"],
    [15, "\u0421\u0435\u043C\u0435\u0441\u0442\u0440"]
  ].map(([n, s]) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: n,
      "aria-pressed": period === n,
      className: period === n ? "active" : "",
      onClick: () => changePeriod(n)
    },
    s
  )))), /* @__PURE__ */ React.createElement("div", { className: "grade-layout" }, /* @__PURE__ */ React.createElement("section", { className: "panel trend-panel" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("h2", null, "\u0414\u0438\u043D\u0430\u043C\u0456\u043A\u0430 \u0443\u0441\u043F\u0456\u0448\u043D\u043E\u0441\u0442\u0456"), /* @__PURE__ */ React.createElement(
    "select",
    {
      value: courseId,
      "aria-label": "\u041F\u0440\u0435\u0434\u043C\u0435\u0442 \u0434\u043B\u044F \u0433\u0440\u0430\u0444\u0456\u043A\u0430",
      onChange: (e) => changeSubject(+e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: -1 }, "\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438"),
    courses.map((s, i) => /* @__PURE__ */ React.createElement("option", { value: i, key: i }, s))
  )), /* @__PURE__ */ React.createElement("div", { className: "readout", key: "metric-" + context }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B \u0437\u0430 \u043F\u0435\u0440\u0456\u043E\u0434"), /* @__PURE__ */ React.createElement("strong", null, digit(avg(values)), /* @__PURE__ */ React.createElement("em", null, " / 20"))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "\u041E\u0441\u0442\u0430\u043D\u043D\u0456\u0439 \u0442\u0438\u0436\u0434\u0435\u043D\u044C"), /* @__PURE__ */ React.createElement("strong", null, digit(values.at(-1)))), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("small", null, "\u0412\u0456\u0434 \u043F\u0435\u0440\u0448\u043E\u0433\u043E \u0442\u0438\u0436\u043D\u044F"), /* @__PURE__ */ React.createElement(Delta, { amount: values.at(-1) - values[0] }))), /* @__PURE__ */ React.createElement("div", { className: "legend-row" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("i", null), courseId < 0 ? "\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B \u0437\u0430 \u0442\u0438\u0436\u0434\u0435\u043D\u044C" : name), courseId >= 0 && /* @__PURE__ */ React.createElement("button", { "aria-pressed": compare, onClick: () => overlay(!compare) }, /* @__PURE__ */ React.createElement("i", null), "\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438")), /* @__PURE__ */ React.createElement(
    Trend,
    {
      key: context,
      courseId,
      period,
      compare,
      weekIndex: selected,
      selectWeek: weekAt,
      resetWeek: () => weekAt(null)
    }
  )), /* @__PURE__ */ React.createElement("section", { className: "panel subject-list" }, /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u0440\u0435\u0434\u043C\u0435\u0442\u0438"), /* @__PURE__ */ React.createElement(
    "button",
    {
      onClick: () => changeSubject(-1),
      className: "link",
      disabled: courseId === -1
    },
    "\u0423\u0441\u0456 \u0440\u0430\u0437\u043E\u043C"
  )), /* @__PURE__ */ React.createElement("small", null, "\u0417\u0430 \u043F\u0435\u0440\u0456\u043E\u0434 \xB7 \u0441\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B"), /* @__PURE__ */ React.createElement("div", { className: "spark-list" }, courses.map((label, i) => {
    const line = series[i].slice(start);
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: i,
        className: "subject",
        "aria-pressed": courseId === i,
        style: { "--tone": tracks[i] },
        onClick: () => changeSubject(courseId === i ? -1 : i)
      },
      /* @__PURE__ */ React.createElement("span", { className: "subject-name" }, label),
      /* @__PURE__ */ React.createElement(Spark, { key: period, values: line }),
      /* @__PURE__ */ React.createElement("strong", null, digit(avg(line)))
    );
  })))), /* @__PURE__ */ React.createElement("div", { className: "journal-layout" }, /* @__PURE__ */ React.createElement(
    Distribution,
    {
      key: context + "-" + selected,
      records: shown,
      band,
      setBand: filterBy
    }
  ), /* @__PURE__ */ React.createElement(
    ScoreJournal,
    {
      key: context + "-" + selected + "-" + band,
      records: shown,
      weekIndex: selected,
      resetWeek: () => weekAt(null),
      band,
      setBand: filterBy,
      courseId
    }
  )), /* @__PURE__ */ React.createElement("details", { className: "math-note" }, /* @__PURE__ */ React.createElement("summary", null, "\u042F\u043A \u0440\u043E\u0437\u0440\u0430\u0445\u043E\u0432\u0430\u043D\u043E \u043F\u043E\u043A\u0430\u0437\u043D\u0438\u043A\u0438?"), /* @__PURE__ */ React.createElement("p", null, "\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0456\u0439\u043D\u0438\u0439 \u0441\u0435\u043C\u0435\u0441\u0442\u0440 \u043E\u0445\u043E\u043F\u043B\u044E\u0454 15 \u0442\u0438\u0436\u043D\u0456\u0432. \u0429\u043E\u0442\u0438\u0436\u043D\u044F \u0454 \u043E\u0434\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u0437 \u043A\u043E\u0436\u043D\u043E\u0433\u043E \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0430, \u043C\u0430\u043A\u0441\u0438\u043C\u0443\u043C \u2014 20 \u0431\u0430\u043B\u0456\u0432. \u041E\u0441\u0442\u0430\u043D\u043D\u0456 \u043E\u0446\u0456\u043D\u043A\u0438 \u0437\u0431\u0456\u0433\u0430\u044E\u0442\u044C\u0441\u044F \u0437 \u043A\u0430\u0440\u0442\u043A\u0430\u043C\u0438 \u043A\u0443\u0440\u0441\u0456\u0432. \u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456 \u0440\u043E\u0431\u043E\u0442\u0438 \u2014 \u043F\u0440\u0438\u043A\u043B\u0430\u0434\u0438 \u0434\u043B\u044F \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u0443."), /* @__PURE__ */ React.createElement("p", null, "\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B \u2014 \u0441\u0443\u043C\u0430 \u043E\u0446\u0456\u043D\u043E\u043A \u0437\u0430 \u043E\u0431\u0440\u0430\u043D\u0438\u0439 \u043F\u0435\u0440\u0456\u043E\u0434, \u043F\u043E\u0434\u0456\u043B\u0435\u043D\u0430 \u043D\u0430 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0440\u043E\u0431\u0456\u0442. \u0417\u043C\u0456\u043D\u0430 \u2014 \u0440\u0456\u0437\u043D\u0438\u0446\u044F \u043C\u0456\u0436 \u043E\u0441\u0442\u0430\u043D\u043D\u0456\u043C \u0456 \u043F\u0435\u0440\u0448\u0438\u043C \u0442\u0438\u0436\u043D\u044F\u043C\u0438 \u0446\u044C\u043E\u0433\u043E \u043F\u0435\u0440\u0456\u043E\u0434\u0443. \u0413\u0440\u0430\u0444\u0456\u043A \u043F\u043E\u043A\u0430\u0437\u0443\u0454 \u0434\u0456\u0430\u043F\u0430\u0437\u043E\u043D \u0432\u0456\u0434 10 \u0434\u043E 20. \u0417\u043D\u0430\u0447\u0435\u043D\u043D\u044F \u043E\u043A\u0440\u0443\u0433\u043B\u0435\u043D\u043E \u0434\u043E \u0434\u0435\u0441\u044F\u0442\u0438\u0445."), /* @__PURE__ */ React.createElement("p", null, "\u0412\u0438\u0431\u0440\u0430\u043D\u0430 \u0442\u043E\u0447\u043A\u0430 \u0437\u0432\u0443\u0436\u0443\u0454 \u0440\u043E\u0437\u043F\u043E\u0434\u0456\u043B \u0456 \u0436\u0443\u0440\u043D\u0430\u043B \u0434\u043E \u043E\u0434\u043D\u043E\u0433\u043E \u0442\u0438\u0436\u043D\u044F. \u0421\u0435\u043A\u0442\u043E\u0440 \u0434\u0456\u0430\u0433\u0440\u0430\u043C\u0438 \u0444\u0456\u043B\u044C\u0442\u0440\u0443\u0454 \u043B\u0438\u0448\u0435 \u0436\u0443\u0440\u043D\u0430\u043B. \u0421\u0442\u0440\u0456\u043B\u043A\u0438 \u043D\u0430 \u043A\u043B\u0430\u0432\u0456\u0430\u0442\u0443\u0440\u0456 \u043F\u0435\u0440\u0435\u043C\u0456\u0449\u0443\u044E\u0442\u044C \u0444\u043E\u043A\u0443\u0441 \u043C\u0456\u0436 \u0442\u043E\u0447\u043A\u0430\u043C\u0438, Enter \u0432\u0438\u0431\u0438\u0440\u0430\u0454 \u0442\u0438\u0436\u0434\u0435\u043D\u044C.")));
}
Object.assign(icons, {
  list: "M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1",
  split: "M3 4h18v16H3zM12 4v16",
  kanban: "M3 4h4v16H3zM10 4h4v10h-4zM17 4h4v13h-4z",
  check: "M4 12l5 5L20 6",
  more: "M5 12h.4m6.4 0h.4m6.4 0h.4",
  undo: "M3 10h12a6 6 0 0 1 0 12h-3M9 4l-6 6 6 6",
  grip: "M9 5h.3M15 5h.3M9 12h.3M15 12h.3M9 19h.3M15 19h.3",
  down: "M6 9l6 6 6-6"
});
const lanes = ["\u0417\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u043E", "\u0423 \u0440\u043E\u0431\u043E\u0442\u0456", "\u0413\u043E\u0442\u043E\u0432\u043E"], layouts = [
  ["list", "\u0421\u043F\u0438\u0441\u043E\u043A", "list"],
  ["board", "\u041A\u0430\u043D\u0431\u0430\u043D", "kanban"],
  ["month", "\u041A\u0430\u043B\u0435\u043D\u0434\u0430\u0440", "cal"]
];
const planUI = {
  q: "",
  subject: -1,
  state: -1,
  order: "manual",
  hidden: false,
  from: "",
  to: "",
  day: 0,
  showFilters: false
};
const planStatus = (i) => done(i) ? 2 : data.planning.status[i];
const shortDay = (d) => fmt(d, { day: "numeric", month: "short" }).replace(/\.$/, "");
function offsetISO(v) {
  return Math.round(
    (Date.parse(v + "T12:00:00Z") - Date.UTC(2026, 11, 14, 12)) / 864e5
  );
}
function StateMark({ index }) {
  return /* @__PURE__ */ React.createElement("span", { className: "state-mark s" + index }, index === 2 && /* @__PURE__ */ React.createElement(Icon, { k: "check", size: 12 }));
}
function PlanEditor({ i, commit }) {
  const [state, change] = useState(planStatus(i)), [dayValue, setDay] = useState(iso(data.planning.days[i]));
  const d = offsetISO(dayValue);
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "stack plan-editor",
      onSubmit: (e) => {
        e.preventDefault();
        if (!Number.isFinite(d)) return;
        commit(i, { status: state, day: d });
        closeBox();
      }
    },
    /* @__PURE__ */ React.createElement("h3", null, tasks[i]),
    /* @__PURE__ */ React.createElement("label", null, "\u0421\u0442\u0430\u0442\u0443\u0441", /* @__PURE__ */ React.createElement(
      "select",
      {
        value: state,
        disabled: done(i),
        onChange: (e) => change(+e.target.value)
      },
      lanes.map((l, j) => /* @__PURE__ */ React.createElement("option", { key: l, value: j }, l))
    )),
    /* @__PURE__ */ React.createElement("label", null, "\u0414\u0430\u0442\u0430 \u0440\u043E\u0431\u043E\u0442\u0438", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        required: true,
        value: dayValue,
        min: "2025-01-01",
        max: "2030-12-31",
        onChange: (e) => setDay(e.target.value)
      }
    )),
    /* @__PURE__ */ React.createElement("small", { className: d > due[i] ? "late" : "" }, d > due[i] ? "\u041F\u043B\u0430\u043D \u043F\u0456\u0437\u043D\u0456\u0448\u0435 \u0437\u0430 \u0434\u0435\u0434\u043B\u0430\u0439\u043D. " : "", "\u0417\u0434\u0430\u0442\u0438 \u0434\u043E ", fmt(due[i]), ", 23:59."),
    /* @__PURE__ */ React.createElement("small", null, done(i) ? "\u0420\u043E\u0431\u043E\u0442\u0443 \u0432\u0436\u0435 \u0437\u0434\u0430\u043D\u043E." : "\u0421\u0442\u0430\u0442\u0443\u0441 \xAB\u0413\u043E\u0442\u043E\u0432\u043E\xBB \u043D\u0435 \u043D\u0430\u0434\u0441\u0438\u043B\u0430\u0454 \u0440\u043E\u0431\u043E\u0442\u0443. \u0429\u043E\u0431 \u0437\u0434\u0430\u0442\u0438 \u0457\u0457, \u0432\u0456\u0434\u043A\u0440\u0438\u0439\u0442\u0435 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F."),
    /* @__PURE__ */ React.createElement("button", { className: "primary", type: "submit" }, "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u043F\u043B\u0430\u043D"),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link",
        onClick: later(() => assignment(i))
      },
      "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F ",
      /* @__PURE__ */ React.createElement(Icon, { k: "arrow" })
    )
  );
}
function PlanStamp({ i }) {
  const late = data.planning.days[i] > due[i] && !done(i);
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      className: "plan-stamp " + (done(i) ? "good" : late || due[i] === 0 ? "urgent" : ""),
      title: "\u0417\u0434\u0430\u0442\u0438 \u0434\u043E " + fmt(due[i]) + ", 23:59"
    },
    /* @__PURE__ */ React.createElement(Icon, { k: done(i) ? "check" : "clock", size: 14 }),
    done(i) ? "\u0417\u0434\u0430\u043D\u043E" : deadline(i)
  );
}
function WorkItem({ i, ctx }) {
  const {
    layout,
    edit,
    dragProps,
    handleProps,
    expanded,
    setExpanded,
    toggleCheck,
    shift,
    changeStatus
  } = ctx;
  const state = planStatus(i), checks = data.checks[i] || [], isOpen = expanded === i;
  return /* @__PURE__ */ React.createElement(
    "article",
    {
      className: "work-item s" + state + (isOpen ? " unfolded" : ""),
      ...dragProps(i),
      "data-index": i,
      "aria-label": tasks[i]
    },
    /* @__PURE__ */ React.createElement("div", { className: "work-course" }, /* @__PURE__ */ React.createElement("span", { className: "subject-badge", style: avatarCSS(subjectOf(i)) }, /* @__PURE__ */ React.createElement(Icon, { k: symbols[subjectOf(i)], size: 17 })), /* @__PURE__ */ React.createElement("span", null, courses[subjectOf(i)])),
    /* @__PURE__ */ React.createElement("div", { className: "item-tools" }, /* @__PURE__ */ React.createElement("button", { ...handleProps(i) }, /* @__PURE__ */ React.createElement(Icon, { k: "grip", size: 18 })), /* @__PURE__ */ React.createElement(
      "button",
      {
        title: "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u043F\u043B\u0430\u043D",
        "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u043F\u043B\u0430\u043D \xB7 " + tasks[i],
        onClick: () => edit(i),
        className: "plan-more"
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "more", size: 21 })
    )),
    /* @__PURE__ */ React.createElement("button", { className: "work-title", onClick: later(() => assignment(i)) }, tasks[i]),
    layout === "list" && /* @__PURE__ */ React.createElement("button", { className: "listing-state", onClick: () => edit(i) }, /* @__PURE__ */ React.createElement(StateMark, { index: state }), lanes[state]),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "plan-progress",
        onClick: () => setExpanded(isOpen ? null : i),
        "aria-expanded": isOpen,
        "aria-label": "\u041F\u043B\u0430\u043D \u0440\u043E\u0431\u043E\u0442\u0438 \xB7 " + tasks[i]
      },
      /* @__PURE__ */ React.createElement("span", { className: "mini-track" }, [0, 1, 2].map((j) => /* @__PURE__ */ React.createElement("i", { key: j, className: checks.includes(j) ? "filled" : "" }))),
      /* @__PURE__ */ React.createElement("span", null, checks.length, "/3"),
      /* @__PURE__ */ React.createElement(Icon, { k: "down", size: 15 })
    ),
    /* @__PURE__ */ React.createElement("div", { className: "work-foot" }, /* @__PURE__ */ React.createElement("button", { onClick: () => edit(i), className: "planned", title: "\u0414\u0430\u0442\u0430 \u0440\u043E\u0431\u043E\u0442\u0438" }, /* @__PURE__ */ React.createElement(Icon, { k: "cal", size: 14 }), shortDay(data.planning.days[i])), /* @__PURE__ */ React.createElement(PlanStamp, { i })),
    isOpen && /* @__PURE__ */ React.createElement("div", { className: "work-details checklist" }, prompts[i].map((p, j) => /* @__PURE__ */ React.createElement("label", { key: j }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        className: "check",
        checked: checks.includes(j),
        onChange: () => toggleCheck(i, j)
      }
    ), /* @__PURE__ */ React.createElement("span", null, p))), /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => startFocus(i) }, /* @__PURE__ */ React.createElement(Icon, { k: "focus", size: 16 }), "\u0424\u043E\u043A\u0443\u0441"), !done(i) && /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "link",
        onClick: () => changeStatus(i, state === 2 ? 1 : state + 1)
      },
      state === 2 ? "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0432 \u0440\u043E\u0431\u043E\u0442\u0443" : state === 1 ? "\u0413\u043E\u0442\u043E\u0432\u043E" : "\u041F\u043E\u0447\u0430\u0442\u0438",
      /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 15 })
    )), layout === "list" && /* @__PURE__ */ React.createElement("div", { className: "flex" }, /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => shift(i, -1) }, "\u2191 \u0412\u0438\u0449\u0435"), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => shift(i, 1) }, "\u2193 \u041D\u0438\u0436\u0447\u0435")))
  );
}
function Monthly({ ctx }) {
  const { items, ui, patch, edit, dragProps, handleProps } = ctx, d = ui.day, t = date(d), first = d - t.getDate() + 1, baseDay = first - (first % 7 + 7) % 7, total = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate();
  const length = Math.ceil((first - baseDay + total) / 7) * 7;
  function pageBy(n) {
    patch({ day: n < 0 ? first - 1 : first + total });
  }
  const onDay = items.filter(
    (i) => data.planning.days[i] === d || due[i] === d
  );
  return /* @__PURE__ */ React.createElement("section", { className: "planner-calendar panel" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "round",
      "aria-label": "\u041F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u043C\u0456\u0441\u044F\u0446\u044C",
      onClick: () => pageBy(-1)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "left" })
  ), /* @__PURE__ */ React.createElement("h2", null, cap(fmt(d, { month: "long", year: "numeric" }))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "round",
      "aria-label": "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0438\u0439 \u043C\u0456\u0441\u044F\u0446\u044C",
      onClick: () => pageBy(1)
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "right" })
  )), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", { className: "muted" }, /* @__PURE__ */ React.createElement("i", { className: "due-pip" }), " \u0414\u0435\u0434\u043B\u0430\u0439\u043D"), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => patch({ day: 0 }) }, "\u0421\u044C\u043E\u0433\u043E\u0434\u043D\u0456"))), /* @__PURE__ */ React.createElement("div", { className: "plan-month", key: first }, week.map((w) => /* @__PURE__ */ React.createElement("strong", { key: w }, w)), Array.from({ length }, (_, n) => {
    const x = baseDay + n, planned = items.filter((i) => data.planning.days[i] === x), deadlines = items.filter((i) => due[i] === x && !done(i));
    return /* @__PURE__ */ React.createElement(
      "div",
      {
        "data-day": x,
        key: x,
        className: "plan-cell " + (x === d ? "picked " : "") + (x === 0 ? "today " : "") + (x < first || x >= first + total ? "outside" : "")
      },
      /* @__PURE__ */ React.createElement(
        "button",
        {
          className: "day-pick",
          "aria-label": fmt(x) + ", \u0437\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u043E " + planned.length + ", \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u0456\u0432 " + deadlines.length,
          "aria-pressed": d === x,
          onClick: () => patch({ day: x })
        },
        /* @__PURE__ */ React.createElement("span", null, date(x).getDate()),
        deadlines.length > 0 && /* @__PURE__ */ React.createElement(
          "i",
          {
            className: "due-pip",
            title: deadlines.map((i) => tasks[i]).join(", ")
          }
        )
      ),
      planned.map((i) => /* @__PURE__ */ React.createElement(
        "div",
        {
          className: "date-card s" + planStatus(i),
          key: i,
          "data-index": i,
          ...dragProps(i)
        },
        /* @__PURE__ */ React.createElement("button", { ...handleProps(i) }, /* @__PURE__ */ React.createElement(Icon, { k: "grip", size: 14 }), /* @__PURE__ */ React.createElement("span", { className: "compact-code" }, ["\u0410\u0421\u0414", "\u0411\u0414", "\u0406\u041C", "\u0410\u041A", "\u041F\u041E", "\u0424\u0412"][subjectOf(i)])),
        /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "date-title",
            title: tasks[i],
            "aria-label": tasks[i],
            onClick: later(() => assignment(i))
          },
          tasks[i]
        )
      ))
    );
  })), /* @__PURE__ */ React.createElement("div", { className: "day-detail", key: d }, /* @__PURE__ */ React.createElement("h3", null, cap(fmt(d, { weekday: "long", day: "numeric", month: "long" }))), !onDay.length && /* @__PURE__ */ React.createElement("small", null, "\u041D\u0435\u043C\u0430\u0454 \u0437\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u0438\u0445 \u0440\u043E\u0431\u0456\u0442 \u0430\u0431\u043E \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u0456\u0432."), onDay.map((i) => /* @__PURE__ */ React.createElement("div", { className: "row day-summary", key: i }, /* @__PURE__ */ React.createElement(StateMark, { index: planStatus(i) }), /* @__PURE__ */ React.createElement("button", { className: "grow", onClick: later(() => assignment(i)) }, tasks[i], /* @__PURE__ */ React.createElement("small", null, "\u041F\u043B\u0430\u043D \xB7 ", shortDay(data.planning.days[i]), " \xB7 \u0414\u0435\u0434\u043B\u0430\u0439\u043D \xB7", " ", shortDay(due[i]))), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => edit(i) }, "\u0417\u043C\u0456\u043D\u0438\u0442\u0438")))));
}
function Planner() {
  const [layout, view] = useState(data.layout), [ui, updateUI] = useState({ ...planUI }), [expanded, setExpanded] = useState(null), [undo, saveUndo] = useState(null), [notice, announce] = useState(""), [, refresh] = useState(0);
  const container = useRef(null), active = useRef(null), positions = useRef(null), blockUntil = useRef(0);
  function patch(diff) {
    Object.assign(planUI, diff);
    updateUI({ ...planUI });
  }
  const filtered = data.planning.order.filter(
    (i) => (ui.subject < 0 || ui.subject === subjectOf(i)) && (ui.state < 0 || ui.state === planStatus(i)) && (!ui.hidden || !done(i)) && (!ui.from || iso(due[i]) >= ui.from) && (!ui.to || iso(due[i]) <= ui.to) && portalLanguage.search(tasks[i] + " " + courses[subjectOf(i)]).includes(ui.q.trim().toLowerCase())
  );
  const items = [...filtered];
  if (layout === "list" && ui.order !== "manual")
    items.sort(
      (a, b) => ui.order === "plan" ? data.planning.days[a] - data.planning.days[b] : ui.order === "latest" ? due[b] - due[a] : due[a] - due[b]
    );
  const countFilters = Number(ui.subject >= 0) + Number(ui.state >= 0) + Number(ui.hidden) + Number(!!ui.from || !!ui.to);
  function clearFilters() {
    patch({ subject: -1, state: -1, hidden: false, from: "", to: "", q: "" });
  }
  function rememberRects() {
    positions.current = new Map(
      [...container.current.querySelectorAll("[data-index]")].map((el) => [
        el.dataset.index,
        el.getBoundingClientRect()
      ])
    );
  }
  useLayoutEffect(() => {
    if (!positions.current) return;
    if (data.motion && !window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
      container.current.querySelectorAll("[data-index]").forEach((el) => {
        let old = positions.current.get(el.dataset.index), r = el.getBoundingClientRect();
        if (old && (old.left !== r.left || old.top !== r.top))
          el.animate?.(
            [
              {
                transform: "translate(" + (old.left - r.left) + "px," + (old.top - r.top) + "px)"
              },
              { transform: "translate(0,0)" }
            ],
            { duration: 340, easing: "cubic-bezier(.2,.75,.2,1)" }
          );
      });
    positions.current = null;
  });
  function beforeChange() {
    rememberRects();
    saveUndo({
      planning: JSON.stringify(data.planning),
      checks: JSON.stringify(data.checks),
      order: ui.order,
      day: ui.day
    });
  }
  function finish(msg) {
    save();
    refresh((n) => n + 1);
    announce(msg);
  }
  function revert() {
    if (!undo) return;
    rememberRects();
    data.planning = JSON.parse(undo.planning);
    data.checks = JSON.parse(undo.checks);
    patch({ order: undo.order, day: undo.day });
    saveUndo(null);
    finish("\u0417\u043C\u0456\u043D\u0443 \u0441\u043A\u0430\u0441\u043E\u0432\u0430\u043D\u043E");
  }
  function commit(i, { status, day: targetDay, before, after, order }) {
    if (done(i) && status !== void 0 && status !== 2) {
      announce("\u0420\u043E\u0431\u043E\u0442\u0443 \u0432\u0436\u0435 \u0437\u0434\u0430\u043D\u043E. \u0421\u0442\u0430\u0442\u0443\u0441 \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E.");
      return;
    }
    const p = data.planning;
    if (status !== void 0 && status !== planStatus(i) && !order && before === void 0 && after === void 0) {
      const other = p.order.filter((j) => j !== i && planStatus(j) === status);
      after = other.at(-1);
    }
    const next = order || p.order.slice();
    if (before !== void 0 || after !== void 0) {
      const sibling = before ?? after;
      if (sibling === i) return;
      next.splice(next.indexOf(i), 1);
      next.splice(next.indexOf(sibling) + (after !== void 0 ? 1 : 0), 0, i);
    }
    if (order === void 0 && next.join() === p.order.join() && (targetDay === void 0 || targetDay === p.days[i]) && (status === void 0 || status === planStatus(i)))
      return;
    beforeChange();
    p.order = next;
    if (status !== void 0) p.status[i] = status;
    if (targetDay !== void 0) {
      p.days[i] = targetDay;
      if (layout === "month") patch({ day: targetDay });
    }
    if (layout === "list" && order) patch({ order: "manual" });
    let msg = order ? "\u041F\u043E\u0440\u044F\u0434\u043E\u043A \u0437\u043C\u0456\u043D\u0435\u043D\u043E" : targetDay !== void 0 ? "\u041F\u043B\u0430\u043D \xB7 " + shortDay(targetDay) + (targetDay > due[i] ? " \xB7 \u041F\u0456\u0441\u043B\u044F \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u0443!" : "") : lanes[planStatus(i)];
    finish(msg);
  }
  function toggleCheck(i, j) {
    beforeChange();
    let a = data.checks[i] || [];
    data.checks[i] = a.includes(j) ? a.filter((x) => x !== j) : [...a, j];
    finish("\u041F\u043B\u0430\u043D \u0440\u043E\u0431\u043E\u0442\u0438 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E");
  }
  function edit(i) {
    box("\u0417\u0430\u043F\u043B\u0430\u043D\u0443\u0432\u0430\u0442\u0438 \u0440\u043E\u0431\u043E\u0442\u0443", /* @__PURE__ */ React.createElement(PlanEditor, { i, commit }));
  }
  function reorder(i, j, after) {
    if (i === j) return;
    const a = items.filter((v) => v !== i);
    a.splice(a.indexOf(j) + (after ? 1 : 0), 0, i);
    let k = 0;
    commit(i, {
      order: data.planning.order.map((v) => items.includes(v) ? a[k++] : v)
    });
  }
  function shift(i, n) {
    const group = items.filter(
      (j2) => layout === "list" || planStatus(j2) === planStatus(i)
    ), j = group[group.indexOf(i) + n];
    if (j === void 0) return;
    if (layout === "list") reorder(i, j, n > 0);
    else commit(i, n > 0 ? { after: j } : { before: j });
  }
  function keyMove(i, e) {
    let n = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
    if (!["ArrowLeft", "ArrowRight", "ArrowDown", "ArrowUp"].includes(e.key))
      return;
    e.preventDefault();
    if (layout === "month")
      commit(i, {
        day: data.planning.days[i] + n * (e.key === "ArrowDown" || e.key === "ArrowUp" ? 7 : 1)
      });
    else if (layout === "board" && ["ArrowLeft", "ArrowRight"].includes(e.key))
      commit(i, { status: Math.min(2, Math.max(0, planStatus(i) + n)) });
    else shift(i, n);
    requestAnimationFrame(
      () => container.current?.querySelector('[data-index="' + i + '"] .grab')?.focus()
    );
  }
  function cleanTargets() {
    container.current?.querySelectorAll(".drop-on,.drop-top,.drop-bottom").forEach(
      (el) => el.classList.remove("drop-on", "drop-top", "drop-bottom")
    );
  }
  function cleanup() {
    let a = active.current;
    if (!a) return;
    if (a.moved) blockUntil.current = Date.now() + 250;
    a.source?.classList.remove("lifting");
    a.ghost?.remove();
    if (a.frame) cancelAnimationFrame(a.frame);
    document.body.classList.remove("moving-item");
    cleanTargets();
    active.current = null;
  }
  useEffect(() => {
    let cancel = (e) => {
      if (e.key === "Escape") cleanup();
    };
    document.addEventListener("keydown", cancel);
    window.addEventListener("blur", cleanup);
    return () => {
      document.removeEventListener("keydown", cancel);
      window.removeEventListener("blur", cleanup);
      cleanup();
    };
  }, []);
  function targetAt(el, y) {
    const a = active.current;
    if (!a || !el) return null;
    cleanTargets();
    const item = el.closest("[data-index]"), lane = el.closest("[data-lane]"), cell = el.closest("[data-day]");
    if (!container.current?.contains(el)) return null;
    if (layout === "month") {
      if (!cell) return null;
      cell.classList.add("drop-on");
      return { day: +cell.dataset.day };
    }
    if (layout === "board" && !lane) return null;
    if (lane) lane.classList.add("drop-on");
    if (item) {
      let r = item.getBoundingClientRect(), after = y > r.top + r.height / 2;
      const j = +item.dataset.index;
      if (j === a.i) return null;
      item.classList.add(after ? "drop-bottom" : "drop-top");
      return layout === "list" ? { j, after } : {
        status: +lane.dataset.lane,
        ...after ? { after: j } : { before: j }
      };
    }
    if (lane) {
      let last = items.filter((i) => i !== a.i && planStatus(i) === +lane.dataset.lane).at(-1);
      return { status: +lane.dataset.lane, after: last };
    }
    if (layout === "list" && el.closest(".work-list"))
      return { j: items.at(-1), after: true };
    return null;
  }
  function place(dest) {
    let a = active.current;
    if (!a) return;
    const i = a.i;
    cleanup();
    if (!dest) return;
    if (layout === "list") reorder(i, dest.j, dest.after);
    else commit(i, dest);
  }
  function touchStart(e, i) {
    if (e.pointerType === "mouse" || !e.isPrimary) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    active.current = {
      touch: true,
      i,
      source: e.currentTarget.closest("[data-index]"),
      x: e.clientX,
      y: e.clientY
    };
  }
  function touchMove(e) {
    let a = active.current;
    if (!a?.touch) return;
    if (!a.moved && Math.hypot(a.x - e.clientX, a.y - e.clientY) < 7) return;
    if (!a.moved) {
      a.moved = true;
      a.source.classList.add("lifting");
      document.body.classList.add("moving-item");
      a.ghost = document.createElement("div");
      a.ghost.className = "task-ghost";
      a.ghost.textContent = tasks[a.i];
      document.body.append(a.ghost);
      const scroll = () => {
        if (!active.current) return;
        let s = a.y < 78 ? -10 : a.y > innerHeight - 105 ? 10 : 0;
        if (s) {
          window.scrollBy(0, s);
          targetAt(document.elementFromPoint(a.x, a.y), a.y);
        }
        a.frame = requestAnimationFrame(scroll);
      };
      a.frame = requestAnimationFrame(scroll);
    }
    a.x = e.clientX;
    a.y = e.clientY;
    a.ghost.style.transform = "translate(" + Math.max(6, Math.min(innerWidth - 190, a.x - 90)) + "px," + (a.y - 64) + "px) rotate(-3deg)";
    targetAt(document.elementFromPoint(a.x, a.y), a.y);
  }
  function handleProps(i) {
    return {
      className: "grab",
      title: "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0430\u0431\u043E \u0432\u0438\u043A\u043E\u0440\u0438\u0441\u0442\u0430\u0439\u0442\u0435 \u0441\u0442\u0440\u0456\u043B\u043A\u0438",
      "aria-label": "\u041F\u0435\u0440\u0435\u043C\u0456\u0441\u0442\u0438\u0442\u0438 \xB7 " + tasks[i],
      onKeyDown: (e) => keyMove(i, e),
      onClick: () => edit(i),
      onPointerDown: (e) => touchStart(e, i),
      onPointerMove: touchMove,
      onPointerCancel: cleanup,
      onPointerUp: (e) => {
        if (active.current?.touch) {
          if (active.current.moved)
            place(
              targetAt(
                document.elementFromPoint(e.clientX, e.clientY),
                e.clientY
              )
            );
          else cleanup();
        }
      }
    };
  }
  function dragProps(i) {
    return {
      draggable: true,
      onDragStart: (e) => {
        if (active.current?.touch) {
          e.preventDefault();
          return;
        }
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", tasks[i]);
        active.current = { i, source: e.currentTarget, moved: true };
        requestAnimationFrame(() => {
          if (active.current) {
            active.current.source.classList.add("lifting");
            document.body.classList.add("moving-item");
          }
        });
      },
      onDragEnd: cleanup
    };
  }
  const ctx = {
    layout,
    ui,
    patch,
    items,
    edit,
    handleProps,
    dragProps,
    expanded,
    setExpanded,
    toggleCheck,
    shift,
    changeStatus: (i, status) => commit(i, { status })
  };
  useEffect(() => {
    if (!notice) return;
    let timer = setTimeout(() => announce(""), 5200);
    return () => clearTimeout(timer);
  }, [notice, undo]);
  const activeTotal = items.filter((i) => !done(i)), submitted = items.length - activeTotal.length;
  function switchView(k) {
    cleanup();
    setExpanded(null);
    data.layout = k;
    save();
    view(k);
  }
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      ref: container,
      className: "planner planner-" + layout,
      onClickCapture: (e) => {
        if (Date.now() < blockUntil.current && e.target.closest("[data-index]")) {
          e.stopPropagation();
          e.preventDefault();
        }
      },
      onDragOver: (e) => {
        if (!active.current) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        targetAt(e.target, e.clientY);
      },
      onDragLeave: (e) => {
        if (!e.relatedTarget?.nodeType || !e.currentTarget.contains(e.relatedTarget))
          cleanTargets();
      },
      onDrop: (e) => {
        e.preventDefault();
        if (active.current) place(targetAt(e.target, e.clientY));
      }
    },
    /* @__PURE__ */ React.createElement(OpenWork, null),
    /* @__PURE__ */ React.createElement("div", { className: "plan-toolbar" }, /* @__PURE__ */ React.createElement("div", { className: "view-switch", role: "group", "aria-label": "\u0412\u0438\u0433\u043B\u044F\u0434 \u0437\u0430\u0432\u0434\u0430\u043D\u044C" }, layouts.map(([k, s, icon]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: k,
        "aria-pressed": layout === k,
        onClick: () => switchView(k)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: icon, size: 17 }),
      s
    ))), /* @__PURE__ */ React.createElement("label", { className: "searchbox" }, /* @__PURE__ */ React.createElement(Icon, { k: "search", size: 17 }), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "search",
        "aria-label": "\u041F\u043E\u0448\u0443\u043A \u0437\u0430\u0432\u0434\u0430\u043D\u044C",
        value: ui.q,
        placeholder: "\u0417\u043D\u0430\u0439\u0442\u0438 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F\u2026",
        onChange: (e) => patch({ q: e.target.value })
      }
    )), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "filter-tasks",
        "aria-expanded": ui.showFilters,
        onClick: () => patch({ showFilters: !ui.showFilters })
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "sliders", size: 18 }),
      "\u0424\u0456\u043B\u044C\u0442\u0440\u0438",
      countFilters > 0 && " \xB7 " + countFilters
    )),
    !ui.showFilters && countFilters > 0 && /* @__PURE__ */ React.createElement("div", { className: "filter-strip" }, ui.subject >= 0 && /* @__PURE__ */ React.createElement("button", { className: "selected-tag", onClick: () => patch({ subject: -1 }) }, courses[ui.subject], " \xD7"), ui.state >= 0 && /* @__PURE__ */ React.createElement("button", { className: "selected-tag", onClick: () => patch({ state: -1 }) }, lanes[ui.state], " \xD7"), ui.hidden && /* @__PURE__ */ React.createElement("button", { className: "selected-tag", onClick: () => patch({ hidden: false }) }, "\u0411\u0435\u0437 \u0437\u0434\u0430\u043D\u0438\u0445 \xD7"), (ui.from || ui.to) && /* @__PURE__ */ React.createElement("button", { className: "selected-tag", onClick: () => patch({ from: "", to: "" }) }, ui.from || "\u2026", " \u2014 ", ui.to || "\u2026", " \xD7")),
    ui.showFilters && /* @__PURE__ */ React.createElement("div", { className: "planner-filters panel" }, /* @__PURE__ */ React.createElement("label", null, "\u041F\u0440\u0435\u0434\u043C\u0435\u0442", /* @__PURE__ */ React.createElement(
      "select",
      {
        value: ui.subject,
        onChange: (e) => patch({ subject: +e.target.value })
      },
      /* @__PURE__ */ React.createElement("option", { value: -1 }, "\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438"),
      courses.map((t, i) => /* @__PURE__ */ React.createElement("option", { key: t, value: i }, t))
    )), /* @__PURE__ */ React.createElement("label", null, "\u0421\u0442\u0430\u0442\u0443\u0441", /* @__PURE__ */ React.createElement(
      "select",
      {
        value: ui.state,
        onChange: (e) => patch({ state: +e.target.value })
      },
      /* @__PURE__ */ React.createElement("option", { value: -1 }, "\u0423\u0441\u0456 \u0441\u0442\u0430\u0442\u0443\u0441\u0438"),
      lanes.map((l, i) => /* @__PURE__ */ React.createElement("option", { value: i, key: l }, l))
    )), /* @__PURE__ */ React.createElement("label", null, "\u0414\u0435\u0434\u043B\u0430\u0439\u043D \u0432\u0456\u0434", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        value: ui.from,
        max: ui.to,
        onChange: (e) => patch({ from: e.target.value })
      }
    )), /* @__PURE__ */ React.createElement("label", null, "\u0414\u0435\u0434\u043B\u0430\u0439\u043D \u0434\u043E", /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "date",
        value: ui.to,
        min: ui.from,
        onChange: (e) => patch({ to: e.target.value })
      }
    )), /* @__PURE__ */ React.createElement("label", { className: "hide-sent" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        className: "check",
        checked: ui.hidden,
        onChange: (e) => patch({ hidden: e.target.checked })
      }
    ), "\u0421\u0445\u043E\u0432\u0430\u0442\u0438 \u0437\u0434\u0430\u043D\u0456"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: clearFilters }, "\u0421\u043A\u0438\u043D\u0443\u0442\u0438")),
    /* @__PURE__ */ React.createElement("div", { className: "board-note bar wrapline" }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement("span", { className: "note-count" }, submitted, " / ", items.length, " \u0437\u0434\u0430\u043D\u043E"), /* @__PURE__ */ React.createElement("span", { className: "muted" }, layout === "board" ? "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u0443\u0439\u0442\u0435 \u043A\u0430\u0440\u0442\u043A\u0438 \u043C\u0456\u0436 \u043A\u043E\u043B\u043E\u043D\u043A\u0430\u043C\u0438. \xAB\u0413\u043E\u0442\u043E\u0432\u043E\xBB \u043D\u0435 \u0437\u0434\u0430\u0454 \u0440\u043E\u0431\u043E\u0442\u0443." : layout === "list" ? "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0440\u044F\u0434\u043A\u0438, \u0449\u043E\u0431 \u0437\u043C\u0456\u043D\u0438\u0442\u0438 \u043F\u043E\u0440\u044F\u0434\u043E\u043A." : "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u0443\u0439\u0442\u0435 \u043F\u043B\u0430\u043D \u0440\u043E\u0431\u043E\u0442\u0438. \u0414\u0435\u0434\u043B\u0430\u0439\u043D \u0437\u0430\u043B\u0438\u0448\u0430\u0454\u0442\u044C\u0441\u044F \u043D\u0435\u0437\u043C\u0456\u043D\u043D\u0438\u043C.")), undo && !notice && /* @__PURE__ */ React.createElement("button", { className: "link last-move", onClick: revert }, /* @__PURE__ */ React.createElement(Icon, { k: "undo", size: 15 }), "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 \u043E\u0441\u0442\u0430\u043D\u043D\u044E \u0437\u043C\u0456\u043D\u0443"), layout === "list" && /* @__PURE__ */ React.createElement(
      "select",
      {
        "aria-label": "\u0421\u043E\u0440\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0437\u0430\u0432\u0434\u0430\u043D\u044C",
        value: ui.order,
        onChange: (e) => patch({ order: e.target.value })
      },
      /* @__PURE__ */ React.createElement("option", { value: "manual" }, "\u041C\u0456\u0439 \u043F\u043E\u0440\u044F\u0434\u043E\u043A"),
      /* @__PURE__ */ React.createElement("option", { value: "soon" }, "\u041D\u0430\u0439\u0431\u043B\u0438\u0436\u0447\u0456 \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u0438"),
      /* @__PURE__ */ React.createElement("option", { value: "latest" }, "\u041D\u0430\u0439\u043F\u0456\u0437\u043D\u0456\u0448\u0456 \u0434\u0435\u0434\u043B\u0430\u0439\u043D\u0438"),
      /* @__PURE__ */ React.createElement("option", { value: "plan" }, "\u0417\u0430 \u0434\u0430\u0442\u043E\u044E \u0440\u043E\u0431\u043E\u0442\u0438")
    )),
    notice && /* @__PURE__ */ React.createElement("div", { className: "plan-alert", role: "status" }, /* @__PURE__ */ React.createElement("span", null, notice), undo && /* @__PURE__ */ React.createElement("button", { onClick: revert, className: "undo" }, /* @__PURE__ */ React.createElement(Icon, { k: "undo", size: 15 }), "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438"), /* @__PURE__ */ React.createElement("button", { "aria-label": "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u043F\u0456\u0434\u043A\u0430\u0437\u043A\u0443", onClick: () => announce("") }, /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 15 }))),
    !items.length ? /* @__PURE__ */ React.createElement("div", { className: "panel stack empty-plan" }, /* @__PURE__ */ React.createElement("h3", null, "\u041D\u0435\u043C\u0430\u0454 \u0437\u0430\u0432\u0434\u0430\u043D\u044C \u0437\u0430 \u0446\u0438\u043C\u0438 \u0443\u043C\u043E\u0432\u0430\u043C\u0438"), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: clearFilters }, "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 \u0444\u0456\u043B\u044C\u0442\u0440\u0438")) : /* @__PURE__ */ React.createElement("div", { className: "plan-stage", key: layout }, layout === "board" ? /* @__PURE__ */ React.createElement("div", { className: "lanes" }, lanes.map((l, j) => {
      const list = items.filter((i) => planStatus(i) === j);
      return /* @__PURE__ */ React.createElement("section", { className: "lane s" + j, "data-lane": j, key: l }, /* @__PURE__ */ React.createElement("div", { className: "lane-name" }, /* @__PURE__ */ React.createElement(StateMark, { index: j }), /* @__PURE__ */ React.createElement("h3", null, l), /* @__PURE__ */ React.createElement("span", null, list.length)), list.map((i) => /* @__PURE__ */ React.createElement(WorkItem, { key: i, i, ctx })), !list.length && /* @__PURE__ */ React.createElement("div", { className: "lane-empty" }, "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0456\u0442\u044C \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0441\u044E\u0434\u0438"));
    })) : layout === "list" ? /* @__PURE__ */ React.createElement("section", { className: "work-list panel" }, items.map((i) => /* @__PURE__ */ React.createElement(WorkItem, { key: i, i, ctx }))) : /* @__PURE__ */ React.createElement(Monthly, { ctx }))
  );
}
const timeStr = (m) => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const nextUID = () => Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
const hubTags = (s) => [
  ...new Set(
    (s || "").split(",").map((t) => t.trim()).filter(Boolean)
  )
];
const hubStatuses = [
  "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438\u0439 \u0434\u043E \u043F\u0440\u043E\u043F\u043E\u0437\u0438\u0446\u0456\u0439",
  "\u0423 \u043F\u043E\u0448\u0443\u043A\u0443",
  "\u041D\u0430\u0431\u0438\u0440\u0430\u044E \u043A\u043E\u043C\u0430\u043D\u0434\u0443",
  "\u041D\u0435 \u0448\u0443\u043A\u0430\u044E"
];
const hubDate = () => (/* @__PURE__ */ new Date()).toLocaleDateString("sv-SE");
const hubInitials = (p) => p.name.split(" ").map((n) => n[0]).slice(0, 2).join("");
function hubSeed() {
  const people2 = [
    [
      "\u0404\u0433\u043E\u0440 \u0411\u043E\u043D\u0434\u0430\u0440\u0435\u043D\u043A\u043E",
      "y.bondarenko",
      "Frontend developer",
      "React, Git, JavaScript",
      "\u041E\u0441\u0432\u0456\u0442\u0430, \u0412\u0456\u0437\u0443\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044F",
      "\u0421\u0442\u0432\u043E\u0440\u044E\u044E \u0456\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0438, \u044F\u043A\u0456 \u0441\u043F\u0440\u043E\u0449\u0443\u044E\u0442\u044C \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F. \u0428\u0443\u043A\u0430\u044E \u043A\u043E\u043C\u0430\u043D\u0434\u0443 \u0434\u043B\u044F \u0440\u043E\u0431\u043E\u0442\u0438 \u043D\u0430\u0434 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u043E\u043C.",
      1,
      "",
      "yehor-b"
    ],
    [
      "\u0421\u043E\u0444\u0456\u044F \u041C\u0435\u043B\u044C\u043D\u0438\u043A",
      "s.melnyk",
      "\u0414\u043E\u0441\u043B\u0456\u0434\u043D\u0438\u0446\u044F \u0434\u0430\u043D\u0438\u0445",
      "Python, SQL, GIS",
      "\u0415\u043A\u043E\u043B\u043E\u0433\u0456\u044F, \u0412\u0456\u0437\u0443\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044F",
      "\u0414\u043E\u0441\u043B\u0456\u0434\u0436\u0443\u044E \u043C\u0456\u0441\u044C\u043A\u0456 \u0442\u0435\u043F\u043B\u043E\u0432\u0456 \u043E\u0441\u0442\u0440\u043E\u0432\u0438 \u0437\u0430 \u0441\u0443\u043F\u0443\u0442\u043D\u0438\u043A\u043E\u0432\u0438\u043C\u0438 \u0437\u043D\u0456\u043C\u043A\u0430\u043C\u0438.",
      2,
      "\u0413\u0435\u043E\u0456\u043D\u0444\u043E\u0440\u043C\u0430\u0442\u0438\u043A\u0430 \xB7 \u041B\u0430\u0431\u043E\u0440\u0430\u0442\u043E\u0440\u0456\u044F \u043F\u0440\u043E\u0441\u0442\u043E\u0440\u043E\u0432\u0438\u0445 \u0434\u0430\u043D\u0438\u0445",
      "sofia-geo"
    ],
    [
      "\u0414\u0430\u043D\u0438\u043B\u043E \u0411\u043E\u043D\u0434\u0430\u0440",
      "d.bondar",
      "Backend developer",
      "Node.js, Git, SQL",
      "\u041E\u0441\u0432\u0456\u0442\u0430, API",
      "\u041F\u0440\u043E\u0454\u043A\u0442\u0443\u044E \u0441\u0435\u0440\u0432\u0456\u0441\u0438 \u0434\u043B\u044F \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0441\u044C\u043A\u0438\u0445 \u0441\u043F\u0456\u043B\u044C\u043D\u043E\u0442.",
      2,
      "",
      "db-dev"
    ],
    [
      "\u041C\u0430\u0440\u0442\u0430 \u041B\u0456\u0441\u043E\u0432\u0430",
      "m.lisova",
      "UX \u0434\u0438\u0437\u0430\u0439\u043D\u0435\u0440\u043A\u0430",
      "Figma, UX, \u0406\u043D\u0442\u0435\u0440\u0432\u2019\u044E",
      "\u041E\u0441\u0432\u0456\u0442\u0430, \u0414\u043E\u0441\u0442\u0443\u043F\u043D\u0456\u0441\u0442\u044C",
      "\u041F\u0440\u043E\u0432\u043E\u0434\u0436\u0443 \u0434\u043E\u0441\u043B\u0456\u0434\u0436\u0435\u043D\u043D\u044F \u0442\u0430 \u0442\u0435\u0441\u0442\u0443\u044E \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0456\u0441\u0442\u044C \u0446\u0438\u0444\u0440\u043E\u0432\u0438\u0445 \u043F\u0440\u043E\u0434\u0443\u043A\u0442\u0456\u0432.",
      1,
      "",
      "ml-design"
    ],
    [
      "\u0410\u043D\u0434\u0440\u0456\u0439 \u0422\u043A\u0430\u0447",
      "a.tkach",
      "\u041D\u0430\u0443\u043A\u043E\u0432\u0435\u0446\u044C \xB7 NLP",
      "Python, NLP, Git",
      "\u041C\u043E\u0432\u0430, \u041E\u0441\u0432\u0456\u0442\u0430",
      "\u0412\u0438\u0432\u0447\u0430\u044E \u0443\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u0456 \u0434\u0456\u0430\u043B\u0435\u043A\u0442\u0438 \u0442\u0430 \u0440\u043E\u0437\u0440\u043E\u0431\u043B\u044F\u044E \u043C\u043E\u0432\u043D\u0456 \u043C\u043E\u0434\u0435\u043B\u0456.",
      0,
      "\u041A\u043E\u043C\u043F\u2019\u044E\u0442\u0435\u0440\u043D\u0430 \u043B\u0456\u043D\u0433\u0432\u0456\u0441\u0442\u0438\u043A\u0430 \xB7 \u0426\u0435\u043D\u0442\u0440 \u0446\u0438\u0444\u0440\u043E\u0432\u043E\u0457 \u0433\u0443\u043C\u0430\u043D\u0456\u0442\u0430\u0440\u0438\u0441\u0442\u0438\u043A\u0438",
      "tkach-nlp"
    ],
    [
      "\u041E\u043B\u0435\u043D\u0430 \u041A\u0440\u0430\u0432\u0435\u0446\u044C",
      "o.kravets",
      "Mobile developer",
      "Kotlin, Git, API",
      "\u0421\u043F\u043E\u0440\u0442, \u0417\u0434\u043E\u0440\u043E\u0432\u2019\u044F",
      "\u041F\u0440\u0430\u0446\u044E\u044E \u043D\u0430\u0434 \u043C\u043E\u0431\u0456\u043B\u044C\u043D\u0438\u043C\u0438 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0430\u043C\u0438 \u0434\u043B\u044F \u0441\u043F\u043E\u0440\u0442\u0443.",
      1,
      "",
      "ol-mobile"
    ]
  ].map(
    ([name, email, title, skills, interests, bio, status, science, git], id) => ({
      id,
      name,
      email: email + "@karazin.ua",
      title,
      skills,
      interests,
      bio,
      status,
      science,
      git,
      scientist: !!science,
      publications: science ? id === 1 ? "\u0422\u0435\u043C\u043F\u0435\u0440\u0430\u0442\u0443\u0440\u043D\u0456 \u043A\u0430\u0440\u0442\u0438 \u0425\u0430\u0440\u043A\u043E\u0432\u0430 \xB7 2025" : "\u0413\u043E\u0432\u0456\u0440\u043A\u0438 \u0421\u043B\u043E\u0431\u043E\u0436\u0430\u043D\u0449\u0438\u043D\u0438 \xB7 2026" : "",
      format: id === 1 ? "\u0413\u0456\u0431\u0440\u0438\u0434\u043D\u043E" : "\u041E\u043D\u043B\u0430\u0439\u043D",
      experience: [],
      passed: id === 0 ? [0, 1, 2] : [],
      orcid: ""
    })
  );
  const projects = [
    [
      "Atlas Lab",
      "\u0406\u043D\u0442\u0435\u0440\u0430\u043A\u0442\u0438\u0432\u043D\u0430 \u043C\u0430\u043F\u0430 \u0437\u0435\u043B\u0435\u043D\u0438\u0445 \u0437\u043E\u043D \u0425\u0430\u0440\u043A\u043E\u0432\u0430. \u041F\u043E\u0454\u0434\u043D\u0443\u0454\u043C\u043E \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0456 \u0434\u0430\u043D\u0456, \u043C\u0456\u0441\u044C\u043A\u0456 \u0434\u043E\u0441\u043B\u0456\u0434\u0436\u0435\u043D\u043D\u044F \u0442\u0430 \u0456\u0441\u0442\u043E\u0440\u0456\u0457 \u043C\u0435\u0448\u043A\u0430\u043D\u0446\u0456\u0432.",
      "\u0412\u0456\u0437\u0443\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044F, \u0415\u043A\u043E\u043B\u043E\u0433\u0456\u044F, GIS",
      1,
      "Frontend developer",
      "React, JavaScript, Git"
    ],
    [
      "Study Loop",
      "\u041F\u043B\u0430\u0442\u0444\u043E\u0440\u043C\u0430 \u0432\u0437\u0430\u0454\u043C\u043D\u043E\u0433\u043E \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F. \u0414\u043E\u043F\u043E\u043C\u0430\u0433\u0430\u0454\u043C\u043E \u0441\u0442\u0443\u0434\u0435\u043D\u0442\u0430\u043C \u0437\u043D\u0430\u0445\u043E\u0434\u0438\u0442\u0438 \u043C\u0435\u043D\u0442\u043E\u0440\u0456\u0432 \u0456 \u0441\u0442\u0432\u043E\u0440\u044E\u0432\u0430\u0442\u0438 \u043D\u0430\u0432\u0447\u0430\u043B\u044C\u043D\u0456 \u0433\u0440\u0443\u043F\u0438.",
      "\u041E\u0441\u0432\u0456\u0442\u0430, UX, API",
      2,
      "UX \u0434\u0438\u0437\u0430\u0439\u043D\u0435\u0440",
      "Figma, UX, \u0406\u043D\u0442\u0435\u0440\u0432\u2019\u044E"
    ],
    [
      "\u0413\u043E\u043B\u043E\u0441 \u043C\u0456\u0441\u0442\u0430",
      "\u0417\u0431\u0438\u0440\u0430\u0454\u043C\u043E \u043A\u043E\u0440\u043F\u0443\u0441 \u0443\u043A\u0440\u0430\u0457\u043D\u0441\u044C\u043A\u043E\u0433\u043E \u043C\u043E\u0432\u043B\u0435\u043D\u043D\u044F \u0442\u0430 \u0441\u0442\u0432\u043E\u0440\u044E\u0454\u043C\u043E \u043F\u043E\u0448\u0443\u043A \u0437\u0430 \u0433\u043E\u0432\u0456\u0440\u043A\u0430\u043C\u0438 \u0434\u043B\u044F \u0434\u043E\u0441\u043B\u0456\u0434\u043D\u0438\u043A\u0456\u0432.",
      "\u041C\u043E\u0432\u0430, NLP, \u041E\u0441\u0432\u0456\u0442\u0430",
      4,
      "\u0410\u043D\u0430\u043B\u0456\u0442\u0438\u043A \u0434\u0430\u043D\u0438\u0445",
      "Python, SQL, Git"
    ],
    [
      "Campus Run",
      "\u0422\u0440\u0435\u043A\u0435\u0440 \u0441\u0442\u0443\u0434\u0435\u043D\u0442\u0441\u044C\u043A\u0438\u0445 \u0437\u0430\u0431\u0456\u0433\u0456\u0432 \u0456\u0437 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u0435\u043C, \u043C\u0430\u0440\u0448\u0440\u0443\u0442\u0430\u043C\u0438 \u0442\u0430 \u043F\u0435\u0440\u0441\u043E\u043D\u0430\u043B\u044C\u043D\u043E\u044E \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u043E\u044E.",
      "\u0421\u043F\u043E\u0440\u0442, \u0417\u0434\u043E\u0440\u043E\u0432\u2019\u044F",
      0,
      "Mobile developer",
      "Kotlin, API, Git"
    ]
  ].map(([name, about, tags, owner, title, skills], i) => ({
    id: String(i),
    name,
    about,
    tags,
    owner,
    format: i === 2 ? "\u0413\u0456\u0431\u0440\u0438\u0434\u043D\u043E" : "\u041E\u043D\u043B\u0430\u0439\u043D",
    reviews: [],
    roles: [
      {
        id: "lead" + i,
        title: "\u041A\u0435\u0440\u0456\u0432\u043D\u0438\u043A \u043F\u0440\u043E\u0454\u043A\u0442\u0443",
        member: owner,
        start: "2026-09-01",
        skills: tags
      },
      {
        id: "job" + i,
        title,
        skills,
        open: true,
        description: "\u0414\u043E 8 \u0433\u043E\u0434\u0438\u043D \u043D\u0430 \u0442\u0438\u0436\u0434\u0435\u043D\u044C \xB7 \u0441\u043F\u0456\u043B\u044C\u043D\u0430 \u0440\u043E\u0431\u043E\u0442\u0430 \u043D\u0430\u0434 \u043F\u0440\u043E\u0442\u043E\u0442\u0438\u043F\u043E\u043C",
        requests: []
      }
    ]
  }));
  projects[3].roles[1].requests.push({
    who: 5,
    state: "\u0417\u0430\u044F\u0432\u043A\u0430",
    message: "\u0420\u043E\u0437\u0440\u043E\u0431\u043B\u044F\u044E \u043D\u0430 Kotlin. \u041C\u043E\u0436\u0443 \u043F\u043E\u0447\u0430\u0442\u0438 \u0446\u044C\u043E\u0433\u043E \u0442\u0438\u0436\u043D\u044F."
  });
  projects[1].roles.push({
    id: "past",
    member: 0,
    title: "\u0420\u043E\u0437\u0440\u043E\u0431\u043D\u0438\u043A \u0456\u043D\u0442\u0435\u0440\u0444\u0435\u0439\u0441\u0456\u0432",
    skills: "React, Git",
    start: "2026-03-01",
    end: "2026-08-31",
    description: "\u0421\u0442\u0432\u043E\u0440\u0438\u0432 \u043F\u043E\u0448\u0443\u043A \u043C\u0435\u043D\u0442\u043E\u0440\u0456\u0432 \u0456 \u0430\u0434\u0430\u043F\u0442\u0438\u0432\u043D\u0438\u0439 \u043A\u0430\u0442\u0430\u043B\u043E\u0433."
  });
  projects[1].reviews.push({
    by: 0,
    rating: 5,
    text: "\u041E\u0442\u0440\u0438\u043C\u0430\u0432 \u043A\u043E\u0440\u0438\u0441\u043D\u0438\u0439 \u0437\u0432\u043E\u0440\u043E\u0442\u043D\u0438\u0439 \u0437\u0432\u2019\u044F\u0437\u043E\u043A \u0432\u0456\u0434 \u043C\u0435\u043D\u0442\u043E\u0440\u0430."
  });
  return { people: people2, projects, actor: 0, pending: {}, cv: {}, feedback: {} };
}
const hub = data.hub ?? (data.hub = hubSeed());
const studyInfo = "\u0424\u0430\u043A\u0443\u043B\u044C\u0442\u0435\u0442 \u043A\u043E\u043C\u043F\u2019\u044E\u0442\u0435\u0440\u043D\u0438\u0445 \u043D\u0430\u0443\u043A \xB7 \u041A\u0421-31";
const primaryStudent = hub.people[0];
if (primaryStudent.name === "\u0404\u0433\u043E\u0440 \u041A\u043E\u0432\u0430\u043B\u0435\u043D\u043A\u043E") {
  primaryStudent.name = "\u0404\u0433\u043E\u0440 \u0411\u043E\u043D\u0434\u0430\u0440\u0435\u043D\u043A\u043E";
  if (primaryStudent.email === "y.kovalenko@karazin.ua")
    primaryStudent.email = "y.bondarenko@karazin.ua";
  if (primaryStudent.git === "yehor-k") primaryStudent.git = "yehor-b";
}
const hubMe = () => hub.people[hub.actor];
const hubTerms = (id) => hub.projects.flatMap(
  (p) => p.roles.filter((r) => r.member === id).map((r) => ({ ...r, project: p }))
);
const hubSkills = (p) => [
  .../* @__PURE__ */ new Set([
    ...hubTags(p.skills),
    ...p.passed.map((i) => courses[i]),
    ...hubTerms(p.id).flatMap((r) => hubTags(r.skills))
  ])
];
const hubOpen = (r) => r.open && r.member == null;
function hubMatch(person, p, r) {
  const pool = [
    ...hubSkills(person),
    ...hubTags(person.interests),
    person.format
  ].map((t) => t.toLowerCase());
  return [
    .../* @__PURE__ */ new Set([...hubTags(p.tags), ...hubTags(r?.skills), p.format])
  ].filter((t) => pool.includes(t.toLowerCase()));
}
function hubGo(path = "") {
  remember();
  page = 5;
  detail = null;
  visit("hub" + (path ? "/" + path : ""));
}
function hubCommit(path, message) {
  const stored = save();
  setTimeout(() => {
    closeBox();
    if (path != null) hubGo(path);
    else render();
    if (!stored || message)
      toast(stored ? message : "\u041B\u0438\u0448\u0435 \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
  }, 0);
}
function HLink({ to, children, cls = "link", ...props }) {
  return /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: cls,
      onClick: later(() => hubGo(to)),
      ...props
    },
    children
  );
}
function HFace({ p }) {
  return /* @__PURE__ */ React.createElement("span", { className: "h-face", style: avatarCSS(p.id) }, hubInitials(p));
}
const tagKey = (value) => value.trim().toLocaleLowerCase("uk");
function HChips({ items, filterTag, matches = [], limit = 7 }) {
  const [expanded, expand] = useState(false);
  const names = [...new Map(items.filter(Boolean).map((t) => [tagKey(t), t])).values()];
  const selected = filterTag?.selected || "";
  const marked = new Set(matches.map(tagKey));
  const score = (t) => tagKey(t) === tagKey(selected) ? 2 : Number(marked.has(tagKey(t)));
  names.sort((a, b) => score(b) - score(a));
  if (!names.length) return null;
  return /* @__PURE__ */ React.createElement("div", { className: "h-chips", onClick: (e) => e.stopPropagation() }, names.slice(0, expanded ? names.length : limit).map((name) => {
    const active = score(name) === 2;
    const shared = marked.has(tagKey(name));
    const props = { className: "space-tag" + (shared ? " shared" : ""), title: shared ? name + " \xB7 \u0417\u0431\u0456\u0433 \u0437 \u043F\u0440\u043E\u0444\u0456\u043B\u0435\u043C" : name };
    return filterTag ? /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        key: name,
        ...props,
        "aria-pressed": active,
        onClick: () => filterTag.select(active ? "" : name)
      },
      name
    ) : /* @__PURE__ */ React.createElement("span", { key: name, ...props }, name);
  }), names.length > limit && /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      className: "tags-more",
      "aria-expanded": expanded,
      "aria-label": expanded ? "\u0417\u0433\u043E\u0440\u043D\u0443\u0442\u0438 \u0442\u0435\u0433\u0438" : "\u041F\u043E\u043A\u0430\u0437\u0430\u0442\u0438 \u0440\u0435\u0448\u0442\u0443 \u0442\u0435\u0433\u0456\u0432 \xB7 " + (names.length - limit),
      onClick: () => expand(!expanded)
    },
    expanded ? "\u0417\u0433\u043E\u0440\u043D\u0443\u0442\u0438" : "+" + (names.length - limit)
  ));
}
function SpaceCard({ to, cls, children }) {
  return /* @__PURE__ */ React.createElement("article", { className: "panel space-card " + cls, onClick: later(() => hubGo(to)) }, children);
}
function HField({
  obj,
  set,
  k,
  label,
  options,
  area,
  required = false,
  ...rest
}) {
  const Tag = area ? "textarea" : options ? "select" : "input";
  return /* @__PURE__ */ React.createElement("label", null, label, /* @__PURE__ */ React.createElement(
    Tag,
    {
      name: k,
      value: obj[k] ?? "",
      required,
      onChange: (e) => set({ ...obj, [k]: e.target.value }),
      ...rest
    },
    options?.map((o, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: Array.isArray(o) ? o[0] : o }, Array.isArray(o) ? o[1] : o))
  ));
}
function HEmpty({ children = "\u041D\u0435\u043C\u0430\u0454 \u0437\u0431\u0456\u0433\u0456\u0432. \u0421\u043F\u0440\u043E\u0431\u0443\u0439\u0442\u0435 \u0456\u043D\u0448\u0456 \u0444\u0456\u043B\u044C\u0442\u0440\u0438." }) {
  return /* @__PURE__ */ React.createElement("p", { className: "h-empty" }, children);
}
const hubColors = [
  "#7454e8",
  "#158878",
  "#d25277",
  "#3973eb",
  "#b36820",
  "#953cc6",
  "#297585",
  "#454553"
];
function projectPaint(p) {
  const seed = weaveSeed({ org: "UniHub", t: p.id });
  const color = p.coverColor || hubColors[Number(p.id) % hubColors.length] || hubColors[seed % hubColors.length];
  return {
    color,
    artSeed: p.artSeed ?? seed,
    pattern: p.autoPattern ? null : p.pattern ?? (Number(p.id) < 4 ? [5, 1, 0, 4][Number(p.id)] : null)
  };
}
function ProjectCover({ p }) {
  const { color, artSeed, pattern } = projectPaint(p);
  const art = React.useMemo(
    () => ribbonArt({ artSeed, pattern }),
    [artSeed, pattern]
  );
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      className: "project-cover" + (p.frozen ? " frozen" : ""),
      style: { "--project-hue": color }
    },
    /* @__PURE__ */ React.createElement(
      "span",
      {
        className: "ribbon-layer",
        "aria-hidden": "true",
        dangerouslySetInnerHTML: { __html: art }
      }
    ),
    /* @__PURE__ */ React.createElement("b", null, p.name.trim() || "\u041D\u0430\u0437\u0432\u0430 \u043F\u0440\u043E\u0454\u043A\u0442\u0443")
  );
}
function ProjectDesign({ v, set }) {
  const { color, pattern } = projectPaint(v);
  return /* @__PURE__ */ React.createElement("div", { className: "project-design" }, /* @__PURE__ */ React.createElement(ProjectCover, { p: v }), /* @__PURE__ */ React.createElement("div", { className: "project-palette" }, hubColors.map((c) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: c,
      type: "button",
      title: c,
      "aria-label": "\u041A\u043E\u043B\u0456\u0440 " + c,
      "aria-pressed": c === color,
      style: { background: c },
      onClick: () => set({ ...v, coverColor: c })
    }
  )), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "color",
      "aria-label": "\u0412\u043B\u0430\u0441\u043D\u0438\u0439 \u043A\u043E\u043B\u0456\u0440",
      value: color,
      onChange: (e) => set({ ...v, coverColor: e.target.value })
    }
  )), /* @__PURE__ */ React.createElement("div", { className: "h-fields" }, /* @__PURE__ */ React.createElement("label", null, "\u0412\u0456\u0437\u0435\u0440\u0443\u043D\u043E\u043A", /* @__PURE__ */ React.createElement(
    "select",
    {
      name: "pattern",
      value: pattern ?? "",
      onChange: (e) => set({
        ...v,
        pattern: e.target.value === "" ? null : Number(e.target.value),
        autoPattern: e.target.value === ""
      })
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "\u0410\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E"),
    weaveNames.map((name, i) => /* @__PURE__ */ React.createElement("option", { key: name, value: i }, name))
  )), /* @__PURE__ */ React.createElement("label", null, "\u0420\u0443\u0445", /* @__PURE__ */ React.createElement(
    "select",
    {
      name: "motion",
      value: v.frozen ? "off" : "on",
      onChange: (e) => set({ ...v, frozen: e.target.value === "off" })
    },
    /* @__PURE__ */ React.createElement("option", { value: "on" }, "\u0410\u043D\u0456\u043C\u0430\u0446\u0456\u044F"),
    /* @__PURE__ */ React.createElement("option", { value: "off" }, "\u0411\u0435\u0437 \u0440\u0443\u0445\u0443")
  ))), !data.motion && !v.frozen && /* @__PURE__ */ React.createElement("small", null, "\u0410\u043D\u0456\u043C\u0430\u0446\u0456\u0457 \u0432\u0438\u043C\u043A\u043D\u0435\u043D\u043E \u0432 \u043D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u043D\u043D\u044F\u0445 \u0432\u0438\u0433\u043B\u044F\u0434\u0443."));
}
Object.assign(icons, {
  spaces: "M12 3 2 8l10 5 10-5-10-5ZM2 12l10 5 10-5M2 16l10 5 10-5",
  talentGroup: "M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8.5 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM16 4a4 4 0 0 1 0 7M17 14q5 1 5 7",
  spaceRole: "M3 7h18v13H3zM8 7V4h8v3M3 11q9 5 18 0M12 12v3",
  spaceUser: "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21a8 7 0 0 1 16 0",
  spaceInbox: "M3 5h18v14H3zM3 6l9 7 9-7",
  spaceShield: "M12 2 4 5v6q0 7 8 11 8-4 8-11V5L12 2Zm-4 9 3 3 5-6"
});
function HTalent({ p, filterTag }) {
  return /* @__PURE__ */ React.createElement(SpaceCard, { cls: "h-talent", to: "person/" + p.id }, /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement(HFace, { p }), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, p.name), /* @__PURE__ */ React.createElement("small", null, p.title))), /* @__PURE__ */ React.createElement("span", { className: "h-status", "data-status": p.status }, hubStatuses[p.status], /* @__PURE__ */ React.createElement("span", null, p.format)), /* @__PURE__ */ React.createElement("p", null, p.bio), /* @__PURE__ */ React.createElement(HChips, { items: hubSkills(p), limit: 4, filterTag }), /* @__PURE__ */ React.createElement("button", { className: "space-contact", "aria-label": "\u041F\u0440\u043E\u0444\u0456\u043B\u044C \xB7 " + p.name }, /* @__PURE__ */ React.createElement(Icon, { k: "spaceInbox", size: 15 }), /* @__PURE__ */ React.createElement("span", null, p.email), /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 16 })));
}
function HProjectCard({ p, r, match, filterTag }) {
  const count = p.roles.filter(hubOpen).length;
  const team = [...new Set(p.roles.filter((role) => role.member != null && !role.end).map((role) => role.member))].map((id) => hub.people[id]).filter(Boolean);
  return /* @__PURE__ */ React.createElement(SpaceCard, { cls: "h-project", to: "project/" + p.id + (r ? "/" + r.id : "") }, /* @__PURE__ */ React.createElement(ProjectCover, { p }), /* @__PURE__ */ React.createElement("div", { className: "h-copy" }, /* @__PURE__ */ React.createElement("div", { className: "space-meta" }, /* @__PURE__ */ React.createElement("span", { className: "space-open", "data-open": !!count }, r ? "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0430 \u043F\u043E\u0441\u0430\u0434\u0430" : count ? "\u0412\u0430\u043A\u0430\u043D\u0441\u0456\u0457 \xB7 " + count : "\u041D\u0430\u0431\u0456\u0440 \u0437\u0430\u043A\u0440\u0438\u0442\u043E"), /* @__PURE__ */ React.createElement("small", null, p.format)), r && /* @__PURE__ */ React.createElement("h3", null, r.title), /* @__PURE__ */ React.createElement("p", null, r?.description || p.about), /* @__PURE__ */ React.createElement(HChips, { items: hubTags(r?.skills || p.tags), limit: 4, filterTag, matches: match }), !!match.length && /* @__PURE__ */ React.createElement("span", { className: "h-reason" }, /* @__PURE__ */ React.createElement(Icon, { k: "focus", size: 14 }), " \u0417\u0431\u0456\u0433 \xB7 ", match.join(" \xB7 ")), /* @__PURE__ */ React.createElement("button", { className: "space-team", "aria-label": "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \xB7 " + (r?.title || p.name) }, /* @__PURE__ */ React.createElement("span", { className: "team-pile", title: team.map((person) => person.name).join(", ") }, team.slice(0, 3).map((person) => /* @__PURE__ */ React.createElement(HFace, { key: person.id, p: person }))), /* @__PURE__ */ React.createElement("span", null, team.length === 1 ? team[0].name : "\u0423 \u043A\u043E\u043C\u0430\u043D\u0434\u0456 \xB7 " + team.length), /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 17 }))));
}
function HDirectory({ tab }) {
  const [q, search] = useState(""), [filter, choose] = useState(""), [selected, select] = useState(""), filterTag = { selected, select }, hasTag = (tags) => !selected || tags.some((t) => tagKey(t) === tagKey(selected)), people2 = tab === "people", jobs = tab === "jobs", me = hubMe();
  const includes = (arr) => q.toLowerCase().trim().split(/\s+/).every((w) => portalLanguage.search(arr.join(" ")).includes(w));
  const persons = hub.people.filter(
    (p) => hasTag(hubSkills(p)) && includes([
      p.name,
      p.title,
      p.email,
      p.id === 0 ? studyInfo : "",
      p.science,
      p.git,
      p.interests,
      ...profileTraining(p).flatMap((b) => ["AWS Trained", b.name, b.role]),
      ...hubSkills(p)
    ]) && (!filter || (filter === "\u041D\u0430\u0443\u043A\u043E\u0432\u0446\u0456" ? p.scientist : hubStatuses[p.status] === filter))
  );
  const cards = hub.projects.flatMap(
    (p) => (jobs ? p.roles.filter(hubOpen) : [null]).map((r) => ({
      p,
      r,
      match: hubMatch(
        me,
        p,
        r || {
          skills: p.roles.filter(hubOpen).map((v) => v.skills).join(",")
        }
      )
    }))
  ).filter(
    ({ p, r, match }) => hasTag(hubTags(r?.skills || p.tags)) && includes([
      p.name,
      p.tags,
      p.about,
      r?.title,
      r?.skills,
      ...p.roles.map((v) => v.title)
    ]) && (!filter || (filter === "\u041C\u043E\u0457" ? p.roles.some((v) => v.member === me.id) : filter === "\u0417 \u043D\u0430\u0431\u043E\u0440\u043E\u043C" ? p.roles.some(hubOpen) : p.owner !== me.id && match.some((t) => t !== p.format)))
  ).sort((a, b) => b.match.length - a.match.length);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "h-tools" }, /* @__PURE__ */ React.createElement("div", { className: "space-search" }, /* @__PURE__ */ React.createElement(Icon, { k: "search", size: 18 }), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "search",
      "aria-label": "\u041F\u043E\u0448\u0443\u043A \u0432 Project Spaces",
      placeholder: people2 ? "\u0406\u043C\u2019\u044F, \u043A\u043E\u0440\u043F\u043E\u0440\u0430\u0442\u0438\u0432\u043D\u0430 \u043F\u043E\u0448\u0442\u0430, Git \u0430\u0431\u043E \u043D\u0430\u0432\u0438\u0447\u043A\u0438" : "\u041D\u0430\u0437\u0432\u0430, \u043F\u043E\u0441\u0430\u0434\u0430 \u0447\u0438 \u0442\u0435\u0445\u043D\u043E\u043B\u043E\u0433\u0456\u044F",
      value: q,
      onChange: (e) => search(e.target.value)
    }
  )), /* @__PURE__ */ React.createElement(
    "select",
    {
      "aria-label": "\u0424\u0456\u043B\u044C\u0442\u0440 \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0443",
      value: filter,
      onChange: (e) => choose(e.target.value)
    },
    /* @__PURE__ */ React.createElement("option", { value: "" }, "\u0423\u0441\u0456"),
    (people2 ? ["\u041D\u0430\u0443\u043A\u043E\u0432\u0446\u0456", ...hubStatuses] : jobs ? ["\u0414\u043B\u044F \u043C\u0435\u043D\u0435"] : ["\u0414\u043B\u044F \u043C\u0435\u043D\u0435", "\u041C\u043E\u0457", "\u0417 \u043D\u0430\u0431\u043E\u0440\u043E\u043C"]).map((t) => /* @__PURE__ */ React.createElement("option", { key: t }, t))
  )), /* @__PURE__ */ React.createElement("div", { className: "space-summary" }, /* @__PURE__ */ React.createElement("span", { role: "status" }, "\u0417\u043D\u0430\u0439\u0434\u0435\u043D\u043E \xB7 ", /* @__PURE__ */ React.createElement("b", null, (people2 ? persons : cards).length)), selected && /* @__PURE__ */ React.createElement("button", { className: "selected-tag", onClick: () => select(""), "aria-label": "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438 \u0444\u0456\u043B\u044C\u0442\u0440 \xB7 " + selected }, selected, /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 13 })), filter || q || selected ? /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => {
    search("");
    choose("");
    select("");
  } }, "\u0421\u043A\u0438\u043D\u0443\u0442\u0438 ", /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 13 })) : !people2 && /* @__PURE__ */ React.createElement("span", null, "\u0421\u043F\u043E\u0447\u0430\u0442\u043A\u0443 \u0437\u0431\u0456\u0433\u0438 \u0437\u0430 \u043D\u0430\u0432\u0438\u0447\u043A\u0430\u043C\u0438, \u0456\u043D\u0442\u0435\u0440\u0435\u0441\u0430\u043C\u0438 \u0439 \u0444\u043E\u0440\u043C\u0430\u0442\u043E\u043C")), /* @__PURE__ */ React.createElement("div", { className: "h-grid" }, people2 ? persons.map((p) => /* @__PURE__ */ React.createElement(HTalent, { key: p.id, p, filterTag })) : cards.map((c) => /* @__PURE__ */ React.createElement(HProjectCard, { key: c.r?.id || c.p.id, ...c, filterTag }))), !(people2 ? persons : cards).length && /* @__PURE__ */ React.createElement(HEmpty, null));
}
function HEdit() {
  const me = hubMe(), [v, set] = useState(hub.pending[me.id] || me);
  const [term, pick] = useState(""), roles = hubTerms(me.id);
  const field = (k, label, opts = {}) => /* @__PURE__ */ React.createElement(HField, { ...{ obj: v, set, k, label }, ...opts });
  function job(idx, patch) {
    set({
      ...v,
      experience: v.experience.map((x, i) => i === idx ? patch : x)
    });
  }
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "panel h-form",
      onSubmit: (e) => {
        e.preventDefault();
        if (!v.title.trim() || !v.bio.trim())
          return toast("\u0417\u0430\u043F\u043E\u0432\u043D\u0456\u0442\u044C \u0441\u043F\u0435\u0446\u0456\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044E \u0442\u0430 \u043E\u043F\u0438\u0441");
        hub.pending[me.id] = { ...v, status: +v.status };
        delete hub.feedback[me.id];
        hubCommit("person/" + me.id, "\u0417\u043C\u0456\u043D\u0438 \u043D\u0430\u0434\u0456\u0441\u043B\u0430\u043D\u043E \u043D\u0430 \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u044E");
      }
    },
    /* @__PURE__ */ React.createElement("h2", null, "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438 \u043F\u0440\u043E\u0444\u0456\u043B\u044C"),
    /* @__PURE__ */ React.createElement("small", null, me.name, " \xB7 ", me.email, " \xB7 \u0414\u0430\u043D\u0456 \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0443"),
    field("title", "\u0421\u043F\u0435\u0446\u0456\u0430\u043B\u0456\u0437\u0430\u0446\u0456\u044F", { required: true }),
    field("bio", "\u041F\u0440\u043E \u043C\u0435\u043D\u0435", { area: true, required: true }),
    /* @__PURE__ */ React.createElement("div", { className: "h-fields" }, field("status", "\u0421\u0442\u0430\u0442\u0443\u0441", {
      options: hubStatuses.map((s, i) => [i, s])
    }), field("format", "\u0424\u043E\u0440\u043C\u0430\u0442 \u0440\u043E\u0431\u043E\u0442\u0438", {
      options: ["\u041E\u043D\u043B\u0430\u0439\u043D", "\u0413\u0456\u0431\u0440\u0438\u0434\u043D\u043E", "\u041E\u0444\u043B\u0430\u0439\u043D"]
    })),
    field("skills", "\u041D\u0430\u0432\u0438\u0447\u043A\u0438 \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u043C\u0443"),
    field("interests", "\u0406\u043D\u0442\u0435\u0440\u0435\u0441\u0438 \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u043C\u0443"),
    field("git", "GitHub / GitLab \xB7 \u0456\u043C\u2019\u044F \u0430\u0431\u043E \u0430\u0434\u0440\u0435\u0441\u0430"),
    /* @__PURE__ */ React.createElement("label", { className: "h-tick" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: v.scientist,
        onChange: () => set({ ...v, scientist: !v.scientist })
      }
    ), "\u041F\u0440\u043E\u0444\u0456\u043B\u044C \u043D\u0430\u0443\u043A\u043E\u0432\u0446\u044F"),
    v.scientist && /* @__PURE__ */ React.createElement(React.Fragment, null, field("science", "\u041D\u0430\u043F\u0440\u044F\u043C \u0434\u043E\u0441\u043B\u0456\u0434\u0436\u0435\u043D\u044C \u0456 \u043B\u0430\u0431\u043E\u0440\u0430\u0442\u043E\u0440\u0456\u044F", {
      required: true
    }), field("orcid", "ORCID"), field("publications", "\u041F\u0443\u0431\u043B\u0456\u043A\u0430\u0446\u0456\u0457 \u0442\u0430 \u043F\u043E\u0441\u0438\u043B\u0430\u043D\u043D\u044F", { area: true })),
    /* @__PURE__ */ React.createElement("h2", null, "\u0414\u043E\u0441\u0432\u0456\u0434"),
    /* @__PURE__ */ React.createElement("small", null, "\u0423\u0447\u0430\u0441\u0442\u044C \u0432 Project Spaces \u0434\u043E\u0434\u0430\u0454\u0442\u044C\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E. \u0417\u043E\u0432\u043D\u0456\u0448\u043D\u0456\u0439 \u0434\u043E\u0441\u0432\u0456\u0434 \u043C\u043E\u0436\u043D\u0430 \u0432\u043F\u0438\u0441\u0430\u0442\u0438 \u0432\u0440\u0443\u0447\u043D\u0443."),
    !!roles.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("label", null, "\u041F\u043E\u0441\u0430\u0434\u0430 \u0432 Project Spaces", /* @__PURE__ */ React.createElement("select", { value: term, onChange: (e) => pick(e.target.value) }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u043F\u043E\u0441\u0430\u0434\u0443, \u0449\u043E\u0431 \u043E\u043F\u0438\u0441\u0430\u0442\u0438 \u0432\u043D\u0435\u0441\u043E\u043A"), roles.map((r) => /* @__PURE__ */ React.createElement("option", { key: r.id, value: r.id }, r.title, " \xB7 ", r.project.name)))), term && /* @__PURE__ */ React.createElement("label", null, "\u041C\u0456\u0439 \u0432\u043D\u0435\u0441\u043E\u043A", /* @__PURE__ */ React.createElement(
      "textarea",
      {
        value: v.contributions?.[term] ?? roles.find((r) => r.id === term).description ?? "",
        onChange: (e) => set({
          ...v,
          contributions: {
            ...v.contributions,
            [term]: e.target.value
          }
        })
      }
    ))),
    v.experience.map((x, i) => /* @__PURE__ */ React.createElement("div", { className: "h-form h-sub", key: i }, [
      ["title", "\u041F\u043E\u0441\u0430\u0434\u0430"],
      ["org", "\u041E\u0440\u0433\u0430\u043D\u0456\u0437\u0430\u0446\u0456\u044F"],
      ["start", "\u041F\u043E\u0447\u0430\u0442\u043E\u043A"],
      ["end", "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043D\u044F, \u044F\u043A\u0449\u043E \u0454"],
      ["description", "\u0429\u043E \u0432\u0438 \u0440\u043E\u0431\u0438\u043B\u0438"]
    ].map(([k, label], j) => /* @__PURE__ */ React.createElement(
      HField,
      {
        key: k,
        obj: x,
        set: (o) => job(i, o),
        k,
        label,
        required: j < 3,
        type: j === 2 || j === 3 ? "date" : "text",
        min: j === 3 ? x.start : void 0,
        max: j === 2 ? hubDate() : void 0
      }
    )), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "link",
        onClick: () => set({ ...v, experience: v.experience.filter((_, j) => j !== i) })
      },
      "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438"
    ))),
    /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        className: "pad",
        onClick: () => set({ ...v, experience: [...v.experience, {}] })
      },
      "\uFF0B \u0417\u043E\u0432\u043D\u0456\u0448\u043D\u0456\u0439 \u0434\u043E\u0441\u0432\u0456\u0434"
    ),
    /* @__PURE__ */ React.createElement("button", { className: "primary" }, "\u041D\u0430\u0434\u0456\u0441\u043B\u0430\u0442\u0438 \u043D\u0430 \u043C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u044E")
  );
}
function HExperience({ p, cv = false }) {
  const list = [...hubTerms(p.id), ...p.experience].sort(
    (a, b) => b.start.localeCompare(a.start)
  );
  return list.length ? list.map((r, i) => /* @__PURE__ */ React.createElement("div", { key: i, className: "h-entry" }, /* @__PURE__ */ React.createElement("b", null, r.title, " \xB7", " ", r.project && !cv ? /* @__PURE__ */ React.createElement(HLink, { to: "project/" + r.project.id }, r.project.name, " \u2197") : r.project?.name || r.org), /* @__PURE__ */ React.createElement("small", null, r.start, " \u2014 ", r.end || "\u0434\u043E\u0442\u0435\u043F\u0435\u0440", " ", r.project ? " \xB7 \u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043E \u0443\u0447\u0430\u0441\u0442\u044E" : ""), /* @__PURE__ */ React.createElement("p", null, p.contributions?.[r.id] || r.description))) : /* @__PURE__ */ React.createElement(HEmpty, null, "\u0414\u043E\u0441\u0432\u0456\u0434\u0443 \u0449\u0435 \u043D\u0435\u043C\u0430\u0454");
}
function HScience({ p }) {
  return /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h3", null, "\u041D\u0430\u0443\u043A\u043E\u0432\u0438\u0439 \u043F\u0440\u043E\u0444\u0456\u043B\u044C"), /* @__PURE__ */ React.createElement("p", null, p.science), p.orcid && /* @__PURE__ */ React.createElement("small", null, "ORCID \xB7 ", p.orcid), /* @__PURE__ */ React.createElement("p", null, p.publications));
}
function hBadges(p) {
  const terms = hubTerms(p.id);
  return [
    ["\u041A\u043E\u043C\u0430\u043D\u0434\u043D\u0438\u0439 \u0433\u0440\u0430\u0432\u0435\u0446\u044C", "\u0423\u0447\u0430\u0441\u0442\u044C \u0443 \u043F\u0440\u043E\u0454\u043A\u0442\u0456", terms.length > 0],
    [
      "\u041D\u0430\u0441\u0442\u0430\u0432\u043D\u0438\u043A",
      "\u041A\u0435\u0440\u0456\u0432\u043D\u0438\u0446\u0442\u0432\u043E \u043F\u0440\u043E\u0454\u043A\u0442\u043E\u043C",
      hub.projects.some((x) => x.owner === p.id)
    ],
    ["\u0424\u0456\u043D\u0456\u0448\u0435\u0440", "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u0430 \u043F\u043E\u0441\u0430\u0434\u0430", terms.some((x) => x.end)],
    ["\u0415\u0440\u0443\u0434\u0438\u0442", "\u0422\u0440\u0438 \u043F\u0440\u043E\u0439\u0434\u0435\u043D\u0456 \u0434\u0438\u0441\u0446\u0438\u043F\u043B\u0456\u043D\u0438", p.passed.length >= 3],
    [
      "\u0414\u043E\u0441\u043B\u0456\u0434\u043D\u0438\u043A",
      "\u041F\u0443\u0431\u043B\u0456\u043A\u0430\u0446\u0456\u044F \u0432 \u043D\u0430\u0443\u043A\u043E\u0432\u043E\u043C\u0443 \u043F\u0440\u043E\u0444\u0456\u043B\u0456",
      p.scientist && p.publications?.trim()
    ]
  ];
}
function hRecommendations(p) {
  return hub.projects.filter(
    (x) => x.owner !== p.id && !x.roles.some((r) => r.member === p.id && !r.end)
  ).flatMap(
    (x) => x.roles.filter(hubOpen).map((r) => ({ p: x, r, match: hubMatch(p, x, r) }))
  ).filter((c) => c.match.some((s) => s !== c.p.format)).sort((a, b) => b.match.length - a.match.length);
}
const cloudTraining = [
  {
    id: "architect",
    name: "Cloud Architecting",
    role: "Architect",
    color: "#9473ff",
    light: "#d6ceff",
    skills: ["AWS", "Amazon VPC", "Elastic Load Balancing", "Auto Scaling"],
    about: "\u041F\u0440\u043E\u0454\u043A\u0442\u0443\u0432\u0430\u043D\u043D\u044F \u0445\u043C\u0430\u0440\u043D\u043E\u0457 \u0456\u043D\u0444\u0440\u0430\u0441\u0442\u0440\u0443\u043A\u0442\u0443\u0440\u0438, \u043C\u0435\u0440\u0435\u0436 \u0456 \u0432\u0456\u0434\u043C\u043E\u0432\u043E\u0441\u0442\u0456\u0439\u043A\u0438\u0445 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0456\u0432."
  },
  {
    id: "foundation",
    name: "Cloud Foundations",
    role: "Foundations",
    color: "#139dc2",
    light: "#a5ecff",
    skills: ["AWS", "Amazon EC2", "Amazon S3", "AWS IAM"],
    about: "\u041E\u0441\u043D\u043E\u0432\u0438 \u0445\u043C\u0430\u0440\u043D\u0438\u0445 \u043E\u0431\u0447\u0438\u0441\u043B\u0435\u043D\u044C, \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u043D\u043D\u044F \u0434\u0430\u043D\u0438\u0445, \u043A\u0435\u0440\u0443\u0432\u0430\u043D\u043D\u044F \u0434\u043E\u0441\u0442\u0443\u043F\u043E\u043C \u0456 \u0432\u0438\u0442\u0440\u0430\u0442\u0430\u043C\u0438."
  },
  {
    id: "developer",
    name: "Cloud Developing",
    role: "Developer",
    color: "#dd732c",
    light: "#ffd18b",
    skills: ["AWS", "AWS Lambda", "Amazon DynamoDB", "Amazon API Gateway"],
    about: "\u0420\u043E\u0437\u0440\u043E\u0431\u043A\u0430 \u0445\u043C\u0430\u0440\u043D\u0438\u0445 \u0437\u0430\u0441\u0442\u043E\u0441\u0443\u043D\u043A\u0456\u0432, \u0440\u043E\u0431\u043E\u0442\u0430 \u0437 API \u0442\u0430 \u0431\u0435\u0437\u0441\u0435\u0440\u0432\u0435\u0440\u043D\u0438\u043C\u0438 \u0441\u0435\u0440\u0432\u0456\u0441\u0430\u043C\u0438."
  }
];
function profileTraining(p) {
  if (p.id !== 0) return [];
  return cloudTraining.filter((b) => !hub.badgePrefs?.hidden?.includes(b.id)).sort(
    (a, b) => Number(b.id === hub.badgePrefs?.pin) - Number(a.id === hub.badgePrefs?.pin)
  );
}
function CloudEmblem({ badge: b }) {
  const edges = "60,3 109,31 109,89 60,117 11,89 11,31";
  return /* @__PURE__ */ React.createElement("svg", { viewBox: "0 0 120 120", className: "cloud-emblem", "aria-hidden": "true" }, /* @__PURE__ */ React.createElement("polygon", { points: edges, fill: b.color }), /* @__PURE__ */ React.createElement(
    "polygon",
    {
      points: edges,
      fill: "#162237",
      stroke: b.light,
      strokeWidth: "1.8",
      transform: "translate(6 6) scale(.9)"
    }
  ), /* @__PURE__ */ React.createElement("path", { d: "M60 11L102 35V64L60 91L18 64V35Z", fill: b.color, opacity: ".18" }), /* @__PURE__ */ React.createElement(
    "text",
    {
      x: "60",
      y: "36",
      textAnchor: "middle",
      fontSize: "20",
      fontWeight: "650",
      fill: "#fff",
      letterSpacing: "-1"
    },
    "aws"
  ), /* @__PURE__ */ React.createElement(
    "path",
    {
      d: "M44 39Q60 48 76 39M72 38H77L76 42",
      stroke: "#ffad36",
      fill: "none",
      strokeWidth: "2.2",
      strokeLinecap: "round"
    }
  ), /* @__PURE__ */ React.createElement(
    "g",
    {
      stroke: b.light,
      strokeWidth: "2.3",
      strokeLinejoin: "round",
      strokeLinecap: "round",
      fill: "none"
    },
    b.id === "architect" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("path", { d: "M60 59V66M44 71V66H76V71" }), [
      [60, 54],
      [44, 75],
      [76, 75]
    ].map(([x, y]) => /* @__PURE__ */ React.createElement("rect", { key: x, x: x - 6, y: y - 4, width: "12", height: "8", rx: "2" }))) : b.id === "foundation" ? /* @__PURE__ */ React.createElement("path", { d: "M40 59L60 50L80 59L60 68ZM40 66L60 75L80 66M40 73L60 82L80 73" }) : /* @__PURE__ */ React.createElement("path", { d: "M51 55L40 65L51 75M69 55L80 65L69 75M64 51L56 79" })
  ), /* @__PURE__ */ React.createElement("path", { d: "M19 83H101L91 96H29Z", fill: b.light }), /* @__PURE__ */ React.createElement(
    "text",
    {
      x: "60",
      y: "92.5",
      textAnchor: "middle",
      fontSize: "8.5",
      fontWeight: "800",
      letterSpacing: "1.4",
      fill: "#142139"
    },
    "TRAINED"
  ));
}
function BadgeManager({ refresh }) {
  const [hidden, update] = useState(hub.badgePrefs?.hidden || []);
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("p", null, "\u0412\u0438\u0431\u0435\u0440\u0456\u0442\u044C \u0431\u0435\u0439\u0434\u0436\u0456 AWS \u0434\u043B\u044F \u043F\u0440\u043E\u0444\u0456\u043B\u044E \u0442\u0430 \u0440\u0435\u0437\u044E\u043C\u0435. \u0414\u0435\u043C\u043E\u0456\u043C\u043F\u043E\u0440\u0442 \u043F\u0440\u0430\u0446\u044E\u0454 \u043B\u043E\u043A\u0430\u043B\u044C\u043D\u043E \u0431\u0435\u0437 \u043F\u0456\u0434\u043A\u043B\u044E\u0447\u0435\u043D\u043D\u044F \u0434\u043E Credly."), cloudTraining.map((b) => /* @__PURE__ */ React.createElement("label", { className: "badge-choice", key: b.id }, /* @__PURE__ */ React.createElement(CloudEmblem, { badge: b }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, b.name, /* @__PURE__ */ React.createElement("small", null, "AWS Trained")), /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: !hidden.includes(b.id),
      onChange: () => update(
        hidden.includes(b.id) ? hidden.filter((k) => k !== b.id) : [...hidden, b.id]
      )
    }
  ))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary save-badges",
      onClick: later(
        () => refresh({
          hidden,
          pin: hidden.includes(hub.badgePrefs?.pin) ? null : hub.badgePrefs?.pin
        })
      )
    },
    "\u0417\u0430\u0441\u0442\u043E\u0441\u0443\u0432\u0430\u0442\u0438 \xB7 ",
    3 - hidden.length
  ));
}
function BadgeDetails({ badge: b, own, refresh }) {
  const pinned = hub.badgePrefs?.pin === b.id;
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("div", { className: "badge-focus", style: { "--gem": b.color } }, /* @__PURE__ */ React.createElement(CloudEmblem, { badge: b }), /* @__PURE__ */ React.createElement("h2", null, b.name), /* @__PURE__ */ React.createElement("small", null, "Amazon Web Services \xB7 AWS Trained")), /* @__PURE__ */ React.createElement("p", null, b.about), /* @__PURE__ */ React.createElement(HChips, { items: b.skills }), /* @__PURE__ */ React.createElement("small", null, "\u0414\u0435\u043C\u043E\u0456\u043C\u043F\u043E\u0440\u0442 Credly \xB7 \u0417\u043D\u0430\u0447\u043E\u043A \u0437\u0430 \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u043A\u0443 \u0432 Credly \u043D\u0435 \u0432\u0438\u043A\u043E\u043D\u0430\u043D\u043E. \u0426\u0435 \u043D\u0435 \u0441\u0435\u0440\u0442\u0438\u0444\u0456\u043A\u0430\u0446\u0456\u044F AWS Certified."), own && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad pin-cloud",
      onClick: later(() => refresh({ pin: pinned ? null : b.id }))
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "star" }),
    pinned ? "\u0412\u0456\u0434\u043A\u0440\u0456\u043F\u0438\u0442\u0438" : "\u041F\u043E\u043A\u0430\u0437\u0443\u0432\u0430\u0442\u0438 \u043F\u0435\u0440\u0448\u0438\u043C"
  ));
}
function CloudShowcase({ p, own }) {
  const [revision, redraw] = useState(0);
  const list = profileTraining(p);
  if (p.id !== 0 || !own && !list.length) return null;
  function refresh(patch) {
    hub.badgePrefs = { ...hub.badgePrefs, ...patch };
    redraw((v) => v + 1);
    toast(save() ? "\u0411\u0435\u0439\u0434\u0436\u0456 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E" : "\u0417\u043C\u0456\u043D\u0438 \u0434\u0456\u044E\u0442\u044C \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
  }
  return /* @__PURE__ */ React.createElement("section", { className: "panel badge-showcase" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("div", { className: "badge-head" }, /* @__PURE__ */ React.createElement("h2", null, "\u0426\u0438\u0444\u0440\u043E\u0432\u0456 \u0431\u0435\u0439\u0434\u0436\u0456"), /* @__PURE__ */ React.createElement("small", null, /* @__PURE__ */ React.createElement("b", null, "Credly"), " \xB7 \u0414\u0435\u043C\u043E\u0456\u043C\u043F\u043E\u0440\u0442 \xB7 ", list.length)), own && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link manage-cloud",
      onClick: () => box("\u0411\u0435\u0439\u0434\u0436\u0456 Credly", /* @__PURE__ */ React.createElement(BadgeManager, { refresh }))
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "sliders", size: 16 }),
    "\u041A\u0435\u0440\u0443\u0432\u0430\u0442\u0438"
  )), list.length ? /* @__PURE__ */ React.createElement("div", { className: "cloud-badges", key: revision }, list.map((b, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      type: "button",
      key: b.id,
      "data-training": b.id,
      style: { "--gem": b.color, "--delay": i * 85 + "ms" },
      onClick: () => box(
        "\u0411\u0435\u0439\u0434\u0436 \u0437\u0430 \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F",
        /* @__PURE__ */ React.createElement(BadgeDetails, { badge: b, own, refresh })
      )
    },
    /* @__PURE__ */ React.createElement(CloudEmblem, { badge: b }),
    /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("small", null, "AWS Trained"), /* @__PURE__ */ React.createElement("strong", null, b.name), /* @__PURE__ */ React.createElement("small", null, b.role)),
    hub.badgePrefs?.pin === b.id && /* @__PURE__ */ React.createElement("span", { className: "badge-pin", "aria-label": "\u0417\u0430\u043A\u0440\u0456\u043F\u043B\u0435\u043D\u043E" }, /* @__PURE__ */ React.createElement(Icon, { k: "star", size: 16, fill: true }))
  ))) : /* @__PURE__ */ React.createElement("small", null, "\u0423\u0441\u0456 \u0431\u0435\u0439\u0434\u0436\u0456 \u043F\u0440\u0438\u0445\u043E\u0432\u0430\u043D\u043E. \u0412\u0456\u0434\u043A\u0440\u0438\u0439\u0442\u0435 \xAB\u041A\u0435\u0440\u0443\u0432\u0430\u0442\u0438\xBB, \u0449\u043E\u0431 \u043F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u0457\u0445 \u0443 \u043F\u0440\u043E\u0444\u0456\u043B\u044C."));
}
function HPerson({ p, preview = false }) {
  const own = p.id === hub.actor && !preview, terms = hubTerms(p.id);
  const rec = hRecommendations(p);
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "panel h-identity person-talent" + (data.personCovers?.[p.id] ? " dressed" : "")
    },
    data.personCovers?.[p.id] && /* @__PURE__ */ React.createElement(PersonBackdrop, { cover: data.personCovers[p.id] }),
    /* @__PURE__ */ React.createElement(HFace, { p }),
    /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("small", null, p.scientist ? "\u041D\u0430\u0443\u043A\u043E\u0432\u0435\u0446\u044C \xB7 " : "", hubStatuses[p.status], " \xB7 ", p.format), /* @__PURE__ */ React.createElement("h2", null, p.name), p.id === 0 && /* @__PURE__ */ React.createElement("p", null, studyInfo), /* @__PURE__ */ React.createElement("b", null, p.title), /* @__PURE__ */ React.createElement("p", null, p.email, p.git ? " \xB7 Git \xB7 " + p.git : "")),
    own && /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "pad talent-cover",
        onClick: () => changePersonCover(p.id)
      },
      "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0431\u0430\u043D\u0435\u0440"
    ), /* @__PURE__ */ React.createElement(HLink, { cls: "pad", to: "edit" }, "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438"), /* @__PURE__ */ React.createElement(HLink, { cls: "primary", to: "cv" }, "\u0420\u0435\u0437\u044E\u043C\u0435 \u2197"))
  ), /* @__PURE__ */ React.createElement(CloudShowcase, { p, own }), own && hub.pending[p.id] && /* @__PURE__ */ React.createElement(HLink, { to: "moderation" }, "\u0417\u043C\u0456\u043D\u0438 \u043D\u0430 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u0446\u0456 \xB7 \u041F\u0435\u0440\u0435\u0433\u043B\u044F\u043D\u0443\u0442\u0438 \u044F\u043A \u043C\u043E\u0434\u0435\u0440\u0430\u0442\u043E\u0440 \u2192"), own && hub.feedback[p.id] && /* @__PURE__ */ React.createElement("p", null, hub.feedback[p.id]), /* @__PURE__ */ React.createElement("div", { className: "h-pair" }, /* @__PURE__ */ React.createElement("div", { className: "panel h-col" }, /* @__PURE__ */ React.createElement("h3", null, "\u041F\u0440\u043E \u043C\u0435\u043D\u0435"), /* @__PURE__ */ React.createElement("p", null, p.bio), /* @__PURE__ */ React.createElement(HChips, { items: hubTags(p.interests) }), p.scientist && /* @__PURE__ */ React.createElement(HScience, { p }), /* @__PURE__ */ React.createElement("h3", null, "\u0414\u043E\u0441\u0432\u0456\u0434"), /* @__PURE__ */ React.createElement(HExperience, { p })), /* @__PURE__ */ React.createElement("div", { className: "panel h-col" }, /* @__PURE__ */ React.createElement("h3", null, "\u041D\u0430\u0432\u0438\u0447\u043A\u0438"), /* @__PURE__ */ React.createElement(HChips, { items: hubTags(p.skills) }), !!p.passed.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("small", null, "\u2713 \u041F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043E \u0434\u0438\u0441\u0446\u0438\u043F\u043B\u0456\u043D\u0430\u043C\u0438"), /* @__PURE__ */ React.createElement(HChips, { items: p.passed.map((i) => courses[i]) })), !!terms.length && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("small", null, "\u0417 \u043F\u0440\u043E\u0454\u043A\u0442\u0456\u0432"), /* @__PURE__ */ React.createElement(
    HChips,
    {
      items: [...new Set(terms.flatMap((t) => hubTags(t.skills)))]
    }
  )), /* @__PURE__ */ React.createElement("h3", null, "\u0414\u043E\u0441\u044F\u0433\u043D\u0435\u043D\u043D\u044F"), hBadges(p).map(([name, why, ok]) => /* @__PURE__ */ React.createElement("div", { key: name, className: "row h-badge " + (ok ? "earned" : "") }, /* @__PURE__ */ React.createElement(Icon, { k: ok ? "star" : "clock" }), /* @__PURE__ */ React.createElement("div", null, name, /* @__PURE__ */ React.createElement("small", null, why, " \xB7 ", ok ? "\u041E\u0442\u0440\u0438\u043C\u0430\u043D\u043E" : "\u0429\u0435 \u043D\u0435 \u043E\u0442\u0440\u0438\u043C\u0430\u043D\u043E")))))), own && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u043E\u0441\u0430\u0434\u0438 \u0434\u043B\u044F \u0432\u0430\u0441"), rec.length ? /* @__PURE__ */ React.createElement("div", { className: "h-grid" }, rec.map((c) => /* @__PURE__ */ React.createElement(HProjectCard, { key: c.r.id, ...c }))) : /* @__PURE__ */ React.createElement(HEmpty, null, "\u041F\u043E\u043A\u0438 \u043D\u0435\u043C\u0430\u0454 \u0432\u0456\u0434\u043F\u043E\u0432\u0456\u0434\u043D\u0438\u0445 \u043F\u043E\u0441\u0430\u0434")));
}
function HCV() {
  const p = hubMe(), [v, set] = useState(
    hub.cv[p.id] || {
      headline: p.title,
      style: "\u0406\u043D\u0434\u0438\u0433\u043E",
      hide: [],
      omit: []
    }
  );
  function patch(obj) {
    const next = { ...v, ...obj };
    hub.cv[p.id] = next;
    set(next);
    save();
  }
  const toggle = (key, s) => /* @__PURE__ */ React.createElement("label", { className: "h-tick", key: s }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: !v[key].includes(s),
      onChange: (e) => patch({
        [key]: e.target.checked ? v[key].filter((t) => t !== s) : [...v[key], s]
      })
    }
  ), s);
  const sections = {
    "\u041F\u0440\u043E \u043C\u0435\u043D\u0435": p.bio,
    \u041D\u0430\u0432\u0438\u0447\u043A\u0438: hubSkills(p).filter((s) => !v.omit.includes(s)).join("  \xB7  "),
    \u0414\u043E\u0441\u0432\u0456\u0434: /* @__PURE__ */ React.createElement(HExperience, { p, cv: true }),
    \u0414\u043E\u0441\u044F\u0433\u043D\u0435\u043D\u043D\u044F: hBadges(p).filter((b) => b[2]).map((b) => b[0]).join(" \xB7 "),
    "\u041D\u0430\u0432\u0447\u0430\u043D\u043D\u044F AWS \xB7 Trained": profileTraining(p).map((b) => b.name).join(" \xB7 "),
    Git: p.git
  };
  return /* @__PURE__ */ React.createElement("div", { className: "h-cv" }, /* @__PURE__ */ React.createElement("div", { className: "panel h-form" }, /* @__PURE__ */ React.createElement("h2", null, "\u041A\u043E\u043D\u0441\u0442\u0440\u0443\u043A\u0442\u043E\u0440 \u0440\u0435\u0437\u044E\u043C\u0435"), /* @__PURE__ */ React.createElement(HField, { obj: v, set: patch, k: "headline", label: "\u0411\u0430\u0436\u0430\u043D\u0430 \u043F\u043E\u0441\u0430\u0434\u0430" }), /* @__PURE__ */ React.createElement(
    HField,
    {
      obj: v,
      set: patch,
      k: "style",
      label: "\u041E\u0444\u043E\u0440\u043C\u043B\u0435\u043D\u043D\u044F",
      options: ["\u0406\u043D\u0434\u0438\u0433\u043E", "\u0413\u0440\u0430\u0444\u0456\u0442", "\u0421\u043C\u0430\u0440\u0430\u0433\u0434"]
    }
  ), Object.keys(sections).filter((k) => sections[k]).map((k) => toggle("hide", k)), p.scientist && toggle("hide", "\u041D\u0430\u0443\u043A\u0430"), /* @__PURE__ */ React.createElement("details", null, /* @__PURE__ */ React.createElement("summary", null, "\u0412\u0438\u0431\u0440\u0430\u0442\u0438 \u043D\u0430\u0432\u0438\u0447\u043A\u0438"), hubSkills(p).map((s) => toggle("omit", s))), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => window.print() }, "\u0414\u0440\u0443\u043A / \u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 PDF"), /* @__PURE__ */ React.createElement("small", null, "\u0423 \u0432\u0456\u043A\u043D\u0456 \u0434\u0440\u0443\u043A\u0443 \u0432\u0438\u0431\u0435\u0440\u0456\u0442\u044C \xAB\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u044F\u043A PDF\xBB. \u0414\u043E\u043A\u0443\u043C\u0435\u043D\u0442 \u0437\u0430\u043B\u0438\u0448\u0430\u0454\u0442\u044C\u0441\u044F \u0443 \u0432\u0430\u0441.")), /* @__PURE__ */ React.createElement(
    "div",
    {
      id: "hub-paper",
      style: {
        "--cv": { \u0406\u043D\u0434\u0438\u0433\u043E: "#5342bb", \u0413\u0440\u0430\u0444\u0456\u0442: "#252732", \u0421\u043C\u0430\u0440\u0430\u0433\u0434: "#096856" }[v.style]
      }
    },
    /* @__PURE__ */ React.createElement("h1", null, p.name),
    /* @__PURE__ */ React.createElement("h2", null, v.headline),
    p.id === 0 && /* @__PURE__ */ React.createElement("p", null, studyInfo),
    /* @__PURE__ */ React.createElement("p", null, p.email, " \xB7 ", p.format),
    Object.entries(sections).map(
      ([name, content]) => content && !v.hide.includes(name) && /* @__PURE__ */ React.createElement("section", { key: name }, /* @__PURE__ */ React.createElement("h3", null, name), content)
    ),
    p.scientist && !v.hide.includes("\u041D\u0430\u0443\u043A\u0430") && /* @__PURE__ */ React.createElement(HScience, { p })
  ));
}
function HProjectForm({ project }) {
  const [v, set] = useState(
    () => project || {
      name: "",
      about: "",
      format: "\u041E\u043D\u043B\u0430\u0439\u043D",
      tags: "",
      artSeed: Math.floor(Math.random() * 4294967296),
      coverColor: hubColors[0]
    }
  );
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "h-form",
      onSubmit: (e) => {
        e.preventDefault();
        if (!v.name.trim() || !v.about.trim()) return;
        const id = project?.id || nextUID();
        if (project) Object.assign(project, v);
        else
          hub.projects.unshift({
            ...v,
            id,
            owner: hub.actor,
            reviews: [],
            roles: [
              {
                id: nextUID(),
                title: "\u041A\u0435\u0440\u0456\u0432\u043D\u0438\u043A \u043F\u0440\u043E\u0454\u043A\u0442\u0443",
                start: hubDate(),
                member: hub.actor,
                skills: v.tags
              }
            ]
          });
        hubCommit("project/" + id);
      }
    },
    /* @__PURE__ */ React.createElement(HField, { obj: v, set, k: "name", label: "\u041D\u0430\u0437\u0432\u0430", required: true }),
    /* @__PURE__ */ React.createElement(ProjectDesign, { v, set }),
    [
      ["about", "\u041C\u0435\u0442\u0430 \u0442\u0430 \u043E\u043F\u0438\u0441"],
      ["tags", "\u041D\u0430\u043F\u0440\u044F\u043C\u0438 \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u043C\u0443"],
      ["format", "\u0424\u043E\u0440\u043C\u0430\u0442"]
    ].map(([k, label]) => /* @__PURE__ */ React.createElement(
      HField,
      {
        key: k,
        ...{ k, label, obj: v, set },
        required: k !== "tags",
        area: k === "about",
        options: k === "format" ? ["\u041E\u043D\u043B\u0430\u0439\u043D", "\u0413\u0456\u0431\u0440\u0438\u0434\u043D\u043E", "\u041E\u0444\u043B\u0430\u0439\u043D"] : void 0
      }
    )),
    /* @__PURE__ */ React.createElement("button", { className: "primary" }, project ? "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438" : "\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438 \u043F\u0440\u043E\u0454\u043A\u0442")
  );
}
function HRoleForm({ p }) {
  const [v, set] = useState({
    title: "",
    description: "",
    skills: "",
    open: false
  });
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "h-form",
      onSubmit: (e) => {
        e.preventDefault();
        if (!v.title.trim()) return;
        p.roles.push({ ...v, id: nextUID(), requests: [] });
        hubCommit("project/" + p.id + "/team");
      }
    },
    /* @__PURE__ */ React.createElement(
      HField,
      {
        obj: v,
        set,
        k: "title",
        label: "\u041F\u043E\u0441\u0430\u0434\u0430",
        list: "h-roles",
        required: true
      }
    ),
    /* @__PURE__ */ React.createElement("datalist", { id: "h-roles" }, [
      "\u041A\u043E\u043E\u0440\u0434\u0438\u043D\u0430\u0442\u043E\u0440",
      "Frontend developer",
      "UX \u0434\u0438\u0437\u0430\u0439\u043D\u0435\u0440",
      "\u0414\u043E\u0441\u043B\u0456\u0434\u043D\u0438\u043A",
      "\u0410\u043D\u0430\u043B\u0456\u0442\u0438\u043A \u0434\u0430\u043D\u0438\u0445",
      "\u041C\u0435\u043D\u0442\u043E\u0440"
    ].map((x) => /* @__PURE__ */ React.createElement("option", { key: x }, x))),
    /* @__PURE__ */ React.createElement(
      HField,
      {
        obj: v,
        set,
        k: "description",
        label: "\u041E\u0431\u043E\u0432\u2019\u044F\u0437\u043A\u0438 \u0442\u0430 \u0443\u043C\u043E\u0432\u0438",
        required: true,
        area: true
      }
    ),
    /* @__PURE__ */ React.createElement(
      HField,
      {
        obj: v,
        set,
        k: "skills",
        label: "\u041D\u0430\u0432\u0438\u0447\u043A\u0438 \u0447\u0435\u0440\u0435\u0437 \u043A\u043E\u043C\u0443",
        required: true
      }
    ),
    /* @__PURE__ */ React.createElement("label", { className: "h-tick" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: v.open,
        onChange: () => set({ ...v, open: !v.open })
      }
    ), "\u041E\u0434\u0440\u0430\u0437\u0443 \u043E\u043F\u0443\u0431\u043B\u0456\u043A\u0443\u0432\u0430\u0442\u0438 \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C"),
    /* @__PURE__ */ React.createElement("button", { className: "primary" }, "\u0414\u043E\u0434\u0430\u0442\u0438 \u043F\u043E\u0441\u0430\u0434\u0443")
  );
}
const hWaiting = (a) => ["\u0417\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F", "\u0417\u0430\u044F\u0432\u043A\u0430"].includes(a.state);
function hResolve(r, a, ok) {
  if (r.member != null || !hWaiting(a)) return;
  if (ok) {
    r.member = a.who;
    r.start = hubDate();
    r.open = false;
    r.requests.filter(hWaiting).forEach((b) => b.state = b === a ? "\u041F\u0440\u0438\u0439\u043D\u044F\u0442\u043E" : "\u041F\u043E\u0441\u0430\u0434\u0443 \u0437\u0430\u043A\u0440\u0438\u0442\u043E");
  } else a.state = "\u0412\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E";
  hubCommit(null, ok ? "\u0423\u0447\u0430\u0441\u0442\u044C \u043F\u0456\u0434\u0442\u0432\u0435\u0440\u0434\u0436\u0435\u043D\u043E \xB7 \u0414\u043E\u0441\u0432\u0456\u0434 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E" : "\u0412\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E");
}
function HRequest({ p, r, a }) {
  const u = hub.people[a.who], can = hWaiting(a) && (a.state === "\u0417\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F" ? a.who === hub.actor : p.owner === hub.actor);
  return /* @__PURE__ */ React.createElement("div", { className: "h-sub h-col" }, /* @__PURE__ */ React.createElement(HLink, { to: "project/" + p.id + "/" + r.id }, p.name, " \xB7 ", r.title, " \u2197"), /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement(HFace, { p: u }), /* @__PURE__ */ React.createElement(HLink, { to: "person/" + u.id }, u.name, " \xB7 Talent Profile"), /* @__PURE__ */ React.createElement("small", null, a.state)), a.message && /* @__PURE__ */ React.createElement("p", null, a.message), can && /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => hResolve(r, a, true) }, "\u041F\u0440\u0438\u0439\u043D\u044F\u0442\u0438"), /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => hResolve(r, a, false) }, "\u0412\u0456\u0434\u0445\u0438\u043B\u0438\u0442\u0438")));
}
function HApply({ p, r, invite }) {
  const [message, edit] = useState(""), [q, search] = useState("");
  const choices = hub.people.filter(
    (u) => u.id !== hub.actor && !r.requests.some((a) => a.who === u.id && hWaiting(a)) && portalLanguage.search([u.name, u.email, u.title, ...hubSkills(u)].join(" ")).includes(q.toLowerCase())
  ).sort((a, b) => hubMatch(b, p, r).length - hubMatch(a, p, r).length);
  function send(who) {
    r.requests.push({ who, message, state: invite ? "\u0417\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F" : "\u0417\u0430\u044F\u0432\u043A\u0430" });
    hubCommit(
      null,
      invite ? "\u0417\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F \u043E\u0447\u0456\u043A\u0443\u0454 \u0437\u0433\u043E\u0434\u0438" : "\u0417\u0430\u044F\u0432\u043A\u0443 \u043F\u0435\u0440\u0435\u0434\u0430\u043D\u043E \u043A\u0435\u0440\u0456\u0432\u043D\u0438\u043A\u0443"
    );
  }
  return /* @__PURE__ */ React.createElement("div", { className: "h-form" }, /* @__PURE__ */ React.createElement("b", null, p.name, " \xB7 ", r.title), /* @__PURE__ */ React.createElement(
    "textarea",
    {
      "aria-label": "\u041F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u043D\u044F",
      placeholder: "\u041A\u043E\u0440\u043E\u0442\u043A\u0435 \u043F\u043E\u0432\u0456\u0434\u043E\u043C\u043B\u0435\u043D\u043D\u044F",
      value: message,
      onChange: (e) => edit(e.target.value)
    }
  ), invite ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
    "input",
    {
      placeholder: "\u041F\u043E\u0448\u0443\u043A \u0437\u0430 \u0456\u043C\u2019\u044F\u043C, \u043F\u043E\u0448\u0442\u043E\u044E \u0447\u0438 \u043D\u0430\u0432\u0438\u0447\u043A\u043E\u044E",
      value: q,
      onChange: (e) => search(e.target.value)
    }
  ), choices.map((u) => /* @__PURE__ */ React.createElement("button", { key: u.id, className: "line", onClick: () => send(u.id) }, /* @__PURE__ */ React.createElement(HFace, { p: u }), /* @__PURE__ */ React.createElement("span", { className: "grow" }, u.name, /* @__PURE__ */ React.createElement("small", null, u.title, " \xB7 ", hubStatuses[u.status])), "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0438")), !choices.length && /* @__PURE__ */ React.createElement(HEmpty, null)) : /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("small", null, "\u041A\u0435\u0440\u0456\u0432\u043D\u0438\u043A \u043F\u043E\u0431\u0430\u0447\u0438\u0442\u044C \u0432\u0430\u0448 Talent Profile. \u041F\u0456\u0441\u043B\u044F \u0441\u0445\u0432\u0430\u043B\u0435\u043D\u043D\u044F \u0432\u0438 \u043F\u0440\u0438\u0454\u0434\u043D\u0430\u0454\u0442\u0435\u0441\u044C \u0434\u043E \u043A\u043E\u043C\u0430\u043D\u0434\u0438."), /* @__PURE__ */ React.createElement("button", { className: "primary", onClick: () => send(hub.actor) }, "\u041F\u043E\u0434\u0430\u0442\u0438 \u0437\u0430\u044F\u0432\u043A\u0443")));
}
function HRole({ p, r, owner }) {
  const requests = (r.requests || []).filter(
    (a) => owner || a.who === hub.actor
  );
  return /* @__PURE__ */ React.createElement("div", { className: "panel h-col" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement("h3", null, r.title), /* @__PURE__ */ React.createElement("small", null, r.end ? "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E" : r.member != null ? "\u0423 \u043A\u043E\u043C\u0430\u043D\u0434\u0456" : r.open ? "\u041D\u0430\u0431\u0456\u0440 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u043E" : "\u0411\u0435\u0437 \u043F\u0443\u0431\u043B\u0456\u043A\u0430\u0446\u0456\u0457")), /* @__PURE__ */ React.createElement("p", null, r.description), /* @__PURE__ */ React.createElement(HChips, { items: hubTags(r.skills), matches: hubMatch(hubMe(), p, r) }), r.member != null ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(HLink, { to: "person/" + r.member }, hub.people[r.member].name, " \u2197"), /* @__PURE__ */ React.createElement("small", null, r.start, " \u2014 ", r.end || "\u0434\u043E\u0442\u0435\u043F\u0435\u0440"), !r.end && p.owner !== r.member && (owner || r.member === hub.actor) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link",
      onClick: () => box(
        "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0443\u0447\u0430\u0441\u0442\u044C?",
        /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "primary",
            onClick: () => {
              r.end = hubDate();
              hubCommit(null, "\u0423\u0447\u0430\u0441\u0442\u044C \u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E \u0432 \u0456\u0441\u0442\u043E\u0440\u0456\u0457");
            }
          },
          "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0442\u0430 \u0437\u0431\u0435\u0440\u0435\u0433\u0442\u0438 \u0434\u043E\u0441\u0432\u0456\u0434"
        )
      )
    },
    "\u0417\u0430\u0432\u0435\u0440\u0448\u0438\u0442\u0438 \u0443\u0447\u0430\u0441\u0442\u044C"
  )) : owner ? /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad",
      onClick: () => box("\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0438 \u043D\u0430 \u043F\u043E\u0441\u0430\u0434\u0443", /* @__PURE__ */ React.createElement(HApply, { p, r, invite: true }))
    },
    "\u0417\u0430\u043F\u0440\u043E\u0441\u0438\u0442\u0438"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary",
      onClick: () => {
        r.open = !r.open;
        hubCommit(null);
      }
    },
    r.open ? "\u0417\u0430\u043A\u0440\u0438\u0442\u0438 \u043D\u0430\u0431\u0456\u0440" : "\u041E\u043F\u0443\u0431\u043B\u0456\u043A\u0443\u0432\u0430\u0442\u0438 \u043C\u043E\u0436\u043B\u0438\u0432\u0456\u0441\u0442\u044C"
  )) : r.open && !requests.some(hWaiting) && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary",
      onClick: () => box("\u0417\u0430\u044F\u0432\u043A\u0430 \u043D\u0430 \u043F\u043E\u0441\u0430\u0434\u0443", /* @__PURE__ */ React.createElement(HApply, { p, r }))
    },
    "\u0412\u0456\u0434\u0433\u0443\u043A\u043D\u0443\u0442\u0438\u0441\u044F"
  ), requests.map((a, i) => /* @__PURE__ */ React.createElement(HRequest, { key: i, ...{ p, r, a } })));
}
function HProject({ p, view }) {
  const owner = p.owner === hub.actor, [review2, set] = useState({ rating: 5, text: "" });
  const role = p.roles.find((r) => r.id === view), base = "project/" + p.id;
  const visible = p.roles.filter(
    (r) => owner || r.member != null || r.open || r.requests?.some((a) => a.who === hub.actor)
  );
  const roles = role ? visible.filter((r) => r === role) : view === "jobs" ? visible.filter(hubOpen) : visible;
  const rating = p.reviews.length ? (p.reviews.reduce((n, r) => n + Number(r.rating), 0) / p.reviews.length).toFixed(1) : "\u2014";
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "project-hero" }, /* @__PURE__ */ React.createElement(ProjectCover, { p })), /* @__PURE__ */ React.createElement("div", { className: "h-identity panel project-meta" }, /* @__PURE__ */ React.createElement("div", { className: "grow" }, /* @__PURE__ */ React.createElement("small", null, p.format, " \xB7 \u2605 ", rating, " \xB7 \u0423 \u043A\u043E\u043C\u0430\u043D\u0434\u0456", " ", new Set(
    p.roles.filter((r) => !r.end && r.member != null).map((r) => r.member)
  ).size), /* @__PURE__ */ React.createElement(HChips, { items: hubTags(p.tags), matches: hubMatch(hubMe(), p) })), owner && /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad",
      onClick: () => box("\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438 \u043F\u0440\u043E\u0454\u043A\u0442", /* @__PURE__ */ React.createElement(HProjectForm, { project: p }))
    },
    "\u0420\u0435\u0434\u0430\u0433\u0443\u0432\u0430\u0442\u0438"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary",
      onClick: () => box("\u041D\u043E\u0432\u0430 \u043F\u043E\u0441\u0430\u0434\u0430", /* @__PURE__ */ React.createElement(HRoleForm, { p }))
    },
    "\uFF0B \u041F\u043E\u0441\u0430\u0434\u0430"
  ))), /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, [
    ["", "\u041E\u0433\u043B\u044F\u0434"],
    ["team", "\u041A\u043E\u043C\u0430\u043D\u0434\u0430 \u0439 \u043F\u043E\u0441\u0430\u0434\u0438"],
    ["jobs", "\u041C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456"]
  ].map(([id, t]) => /* @__PURE__ */ React.createElement(
    HLink,
    {
      key: id,
      cls: (view || "") === id ? "primary" : "pad",
      to: base + (id ? "/" + id : "")
    },
    t
  ))), !view ? /* @__PURE__ */ React.createElement("div", { className: "h-pair" }, /* @__PURE__ */ React.createElement("div", { className: "panel h-col" }, /* @__PURE__ */ React.createElement("h3", null, "\u041F\u0440\u043E \u043F\u0440\u043E\u0454\u043A\u0442"), /* @__PURE__ */ React.createElement("p", null, p.about), /* @__PURE__ */ React.createElement("h3", null, "\u041A\u043E\u043C\u0430\u043D\u0434\u0430"), visible.filter((r) => !r.end && r.member != null).map((r) => /* @__PURE__ */ React.createElement(HLink, { key: r.id, to: "person/" + r.member }, hub.people[r.member].name, " \xB7 ", r.title, " \u2197")), /* @__PURE__ */ React.createElement(HLink, { to: base + "/jobs" }, "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0456 \u043F\u043E\u0441\u0430\u0434\u0438 \xB7 ", p.roles.filter(hubOpen).length, " \u2192")), /* @__PURE__ */ React.createElement("div", { className: "panel h-col" }, /* @__PURE__ */ React.createElement("h3", null, "\u0412\u0456\u0434\u0433\u0443\u043A\u0438 \xB7 ", p.reviews.length), p.reviews.map((a) => /* @__PURE__ */ React.createElement("div", { key: a.by }, /* @__PURE__ */ React.createElement("b", null, hub.people[a.by].name, " \xB7 \u2605 ", a.rating), /* @__PURE__ */ React.createElement("p", null, a.text))), !owner && visible.some((r) => r.member === hub.actor) && !p.reviews.some((a) => a.by === hub.actor) ? /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "h-form",
      onSubmit: (e) => {
        e.preventDefault();
        if (review2.text.trim()) {
          p.reviews.push({ ...review2, by: hub.actor });
          hubCommit(null);
        }
      }
    },
    /* @__PURE__ */ React.createElement(
      HField,
      {
        obj: review2,
        set,
        k: "rating",
        label: "\u041E\u0446\u0456\u043D\u043A\u0430",
        options: [5, 4, 3, 2, 1]
      }
    ),
    /* @__PURE__ */ React.createElement(
      HField,
      {
        obj: review2,
        set,
        k: "text",
        label: "\u0412\u0430\u0448 \u0432\u0456\u0434\u0433\u0443\u043A",
        area: true,
        required: true
      }
    ),
    /* @__PURE__ */ React.createElement("button", { className: "pad" }, "\u041E\u043F\u0443\u0431\u043B\u0456\u043A\u0443\u0432\u0430\u0442\u0438")
  ) : /* @__PURE__ */ React.createElement("small", null, "\u0412\u0456\u0434\u0433\u0443\u043A \u043C\u043E\u0436\u0443\u0442\u044C \u0437\u0430\u043B\u0438\u0448\u0438\u0442\u0438 \u0443\u0447\u0430\u0441\u043D\u0438\u043A\u0438 \u043F\u0440\u043E\u0454\u043A\u0442\u0443."))) : /* @__PURE__ */ React.createElement("div", { className: "h-pair" }, roles.map((r) => /* @__PURE__ */ React.createElement(HRole, { key: r.id, ...{ p, r, owner } })), !roles.length && /* @__PURE__ */ React.createElement(HEmpty, null, "\u041D\u0435\u043C\u0430\u0454 \u0432\u0456\u0434\u043A\u0440\u0438\u0442\u0438\u0445 \u043F\u043E\u0441\u0430\u0434")));
}
function ProjectSpaces() {
  const [, tab = "projects", id, view] = location.hash.split("/");
  const me = hubMe(), person = hub.people[id], project = hub.projects.find((p) => p.id === id);
  const requests = hub.projects.flatMap(
    (p) => p.roles.flatMap(
      (r) => (r.requests || []).filter((a) => p.owner === hub.actor || a.who === hub.actor).map((a) => ({ p, r, a }))
    )
  );
  const pending = Object.values(hub.pending);
  const links = [
    ["projects", "\u041F\u0440\u043E\u0454\u043A\u0442\u0438"],
    ["people", "\u0422\u0430\u043B\u0430\u043D\u0442\u0438"],
    ["jobs", "\u041F\u043E\u0441\u0430\u0434\u0438"],
    ["person/" + me.id, "\u041C\u0456\u0439 \u043F\u0440\u043E\u0444\u0456\u043B\u044C"],
    ["inbox", "\u0417\u0430\u044F\u0432\u043A\u0438 \xB7 " + requests.filter((x) => hWaiting(x.a)).length],
    ["moderation", "\u041C\u043E\u0434\u0435\u0440\u0430\u0446\u0456\u044F \xB7 " + pending.length]
  ];
  const active = tab === "project" ? "projects" : tab === "person" && person !== me ? "people" : ["person", "edit", "cv"].includes(tab) ? "person/" + me.id : tab;
  return /* @__PURE__ */ React.createElement("div", { className: "hub h-col " + (tab === "cv" ? "printing" : "") }, /* @__PURE__ */ React.createElement("div", { className: "h-top" }, /* @__PURE__ */ React.createElement("div", { className: "space-brand" }, /* @__PURE__ */ React.createElement("span", { className: "space-logo" }, /* @__PURE__ */ React.createElement(Icon, { k: "spaces", size: 29 })), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h1", null, "Project Spaces"), /* @__PURE__ */ React.createElement("small", null, "\u041F\u0440\u043E\u0454\u043A\u0442\u0438 \xB7 ", hub.projects.length, "\u3000\u0422\u0430\u043B\u0430\u043D\u0442\u0438 \xB7 ", hub.people.length, "\u3000\u041F\u043E\u0441\u0430\u0434\u0438 \xB7 ", hub.projects.reduce((n, p) => n + p.roles.filter(hubOpen).length, 0)))), /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement("label", null, "\u0414\u0435\u043C\u043E-\u0443\u0447\u0430\u0441\u043D\u0438\u043A", /* @__PURE__ */ React.createElement(
    "select",
    {
      "aria-label": "\u0414\u0435\u043C\u043E-\u0443\u0447\u0430\u0441\u043D\u0438\u043A",
      value: hub.actor,
      onChange: (e) => {
        hub.actor = +e.target.value;
        hubCommit(
          tab === "project" || tab === "inbox" || tab === "jobs" ? null : "person/" + hub.actor
        );
      }
    },
    hub.people.map((p) => /* @__PURE__ */ React.createElement("option", { key: p.id, value: p.id }, p.name))
  )), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary h-create",
      onClick: () => box("\u041D\u043E\u0432\u0438\u0439 \u043F\u0440\u043E\u0454\u043A\u0442", /* @__PURE__ */ React.createElement(HProjectForm, null))
    },
    "\uFF0B \u041F\u0440\u043E\u0454\u043A\u0442"
  ))), /* @__PURE__ */ React.createElement("div", { className: "h-nav", role: "navigation", "aria-label": "Project Spaces" }, links.map(([to, t], index) => /* @__PURE__ */ React.createElement(HLink, { key: to, to, cls: active === to ? "on" : "", "aria-current": active === to ? "page" : void 0 }, /* @__PURE__ */ React.createElement(Icon, { k: ["spaces", "talentGroup", "spaceRole", "spaceUser", "spaceInbox", "spaceShield"][index], size: 16 }), t))), ["projects", "people", "jobs"].includes(tab) ? /* @__PURE__ */ React.createElement(HDirectory, { key: tab, tab }) : tab === "person" && person ? /* @__PURE__ */ React.createElement(HPerson, { p: person }) : tab === "project" && project ? /* @__PURE__ */ React.createElement(HProject, { p: project, view }) : tab === "edit" ? /* @__PURE__ */ React.createElement(HEdit, null) : tab === "cv" ? /* @__PURE__ */ React.createElement(HCV, null) : tab === "inbox" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u0417\u0430\u044F\u0432\u043A\u0438 \u0442\u0430 \u0437\u0430\u043F\u0440\u043E\u0448\u0435\u043D\u043D\u044F"), /* @__PURE__ */ React.createElement("div", { className: "h-pair" }, requests.map((item, i) => /* @__PURE__ */ React.createElement(HRequest, { key: i, ...item }))), !requests.length && /* @__PURE__ */ React.createElement(HEmpty, null, "\u0417\u0430\u044F\u0432\u043E\u043A \u0449\u0435 \u043D\u0435\u043C\u0430\u0454")) : tab === "moderation" ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("h2", null, "\u041F\u0435\u0440\u0435\u0432\u0456\u0440\u043A\u0430 \u043F\u0440\u043E\u0444\u0456\u043B\u0456\u0432 \xB7 \u0434\u0435\u043C\u043E \u043C\u043E\u0434\u0435\u0440\u0430\u0442\u043E\u0440\u0430"), /* @__PURE__ */ React.createElement("small", null, "\u0426\u0435\u0439 \u0440\u0435\u0436\u0438\u043C \u0456\u043C\u0456\u0442\u0443\u0454 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u043A\u0443 \u0432 \u0443\u043D\u0456\u0432\u0435\u0440\u0441\u0438\u0442\u0435\u0442\u0456. \u0414\u043E \u0441\u0445\u0432\u0430\u043B\u0435\u043D\u043D\u044F \u0432 \u043A\u0430\u0442\u0430\u043B\u043E\u0437\u0456 \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u0430 \u043F\u043E\u043F\u0435\u0440\u0435\u0434\u043D\u044F \u0432\u0435\u0440\u0441\u0456\u044F."), !pending.length && /* @__PURE__ */ React.createElement(HEmpty, null, "\u041D\u0435\u043C\u0430\u0454 \u0437\u043C\u0456\u043D \u043D\u0430 \u043F\u0435\u0440\u0435\u0432\u0456\u0440\u0446\u0456"), pending.map((p) => /* @__PURE__ */ React.createElement("div", { className: "h-col", key: p.id }, /* @__PURE__ */ React.createElement(HPerson, { p, preview: true }), /* @__PURE__ */ React.createElement("div", { className: "h-actions" }, /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "primary",
      onClick: () => {
        hub.people[p.id] = p;
        delete hub.pending[p.id];
        hubCommit("person/" + p.id, "\u041F\u0440\u043E\u0444\u0456\u043B\u044C \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E");
      }
    },
    "\u0421\u0445\u0432\u0430\u043B\u0438\u0442\u0438"
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "pad",
      onClick: () => {
        delete hub.pending[p.id];
        hub.feedback[p.id] = "\u0417\u043C\u0456\u043D\u0438 \u0432\u0456\u0434\u0445\u0438\u043B\u0435\u043D\u043E. \u041F\u0435\u0440\u0435\u0432\u0456\u0440\u0442\u0435 \u0434\u0430\u043D\u0456 \u0442\u0430 \u043D\u0430\u0434\u0456\u0448\u043B\u0456\u0442\u044C \u0457\u0445 \u043F\u043E\u0432\u0442\u043E\u0440\u043D\u043E.";
        hubCommit(null);
      }
    },
    "\u0412\u0456\u0434\u0445\u0438\u043B\u0438\u0442\u0438"
  ))))) : /* @__PURE__ */ React.createElement(HEmpty, null, "\u0421\u0442\u043E\u0440\u0456\u043D\u043A\u0443 \u043D\u0435 \u0437\u043D\u0430\u0439\u0434\u0435\u043D\u043E"));
}
const weatherCities = ["\u0425\u0430\u0440\u043A\u0456\u0432", "\u041A\u0438\u0457\u0432", "\u041B\u044C\u0432\u0456\u0432", "\u041E\u0434\u0435\u0441\u0430", "\u0414\u043D\u0456\u043F\u0440\u043E", "\u041F\u043E\u043B\u0442\u0430\u0432\u0430"];
const weatherKinds = ["\u042F\u0441\u043D\u043E", "\u041C\u0456\u043D\u043B\u0438\u0432\u0430 \u0445\u043C\u0430\u0440\u043D\u0456\u0441\u0442\u044C", "\u0425\u043C\u0430\u0440\u043D\u043E", "\u0414\u043E\u0449", "\u0421\u043D\u0456\u0433"];
function WeatherGlyph({ code, night = false }) {
  return /* @__PURE__ */ React.createElement("svg", { className: "wx-art", viewBox: "0 0 100 90", "aria-hidden": "true" }, code < 2 && (night ? /* @__PURE__ */ React.createElement("path", { fill: "#fff3c5", d: "M61 4a27 27 0 1 0 25 39A30 30 0 0 1 61 4" }) : /* @__PURE__ */ React.createElement("g", { transform: code === 0 ? "translate(50 42)" : "translate(63 33)" }, /* @__PURE__ */ React.createElement(
    "g",
    {
      className: "wx-rays",
      stroke: "#ffda72",
      strokeWidth: "4",
      strokeLinecap: "round"
    },
    Array.from({ length: 12 }, (_, i) => /* @__PURE__ */ React.createElement(
      "path",
      {
        key: i,
        d: "M0 -28v-7",
        transform: "rotate(" + 30 * i + ")"
      }
    ))
  ), /* @__PURE__ */ React.createElement("circle", { r: "21", fill: "#ffca4b" }))), code > 0 && /* @__PURE__ */ React.createElement("g", { className: "wx-cloud" }, /* @__PURE__ */ React.createElement(
    "path",
    {
      fill: "#c1d5f5",
      d: "M24 66a15 15 0 0 1-2-30a24 24 0 0 1 45 4a13 13 0 1 1 5 26Z"
    }
  ), /* @__PURE__ */ React.createElement(
    "path",
    {
      fill: "#f2f8ff",
      d: "M22 62a13 13 0 1 1 5-25a20 20 0 0 1 38 4a11 11 0 1 1 5 21Z"
    }
  )), code >= 3 && [25, 40, 55, 70].map((x, i) => /* @__PURE__ */ React.createElement(
    "path",
    {
      className: "wx-drop",
      key: i,
      style: { animationDelay: -i * 0.38 + "s" },
      transform: "translate(" + x + " 70)",
      d: code === 3 ? "M1 0l-4 7" : "M-3 3h6M0 0v6",
      stroke: code === 3 ? "#7bd6ff" : "white",
      strokeLinecap: "round",
      strokeWidth: "3"
    }
  )));
}
function WeatherWidget({ id, cfg }) {
  const [now, tick2] = useState(() => /* @__PURE__ */ new Date()), [picked, select] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => tick2(/* @__PURE__ */ new Date()), 6e4);
    return () => clearInterval(timer);
  }, []);
  const city = cfg.city || 0, forecast = id === "forecast", fahrenheit = cfg.unit === "F";
  const count = forecast ? cfg.mode === 1 ? 3 : 7 : 6;
  const unit = fahrenheit ? "\xB0F" : "\xB0C", temp = (n) => Math.round(fahrenheit ? n * 1.8 + 32 : n) + "\xB0";
  function sample(n) {
    const d = new Date(now);
    if (forecast) d.setDate(d.getDate() + n);
    else d.setHours(d.getHours() + n * 2);
    const h = d.getHours(), month = d.getMonth(), key = d.getDate() + city * 3 + month * 2;
    const low = [-6, -5, 1, 6, 11, 15, 18, 17, 11, 6, 1, -4][month] + [0, 1, -1, 5, 2, 0][city] + key % 5 - 2;
    const high = low + 6 + key * 3 % 5;
    const code = [1, 0, 2, 3, 1, 3, 0][(key + (forecast ? 0 : Math.floor(h / 6))) % 7];
    const value = Math.round(
      low + (high - low) * (0.5 + 0.5 * Math.cos((h - 15) * Math.PI / 12))
    );
    return {
      low,
      high,
      code: code === 3 && (forecast ? high : value) <= 1 ? 4 : code,
      night: !forecast && (h < 7 || h >= 19),
      value,
      label: !n ? forecast ? "\u0421\u044C\u043E\u0433\u043E\u0434\u043D\u0456" : "\u0417\u0430\u0440\u0430\u0437" : forecast ? ["\u041D\u0434", "\u041F\u043D", "\u0412\u0442", "\u0421\u0440", "\u0427\u0442", "\u041F\u0442", "\u0421\u0431"][d.getDay()] + " " + d.getDate() : String(h).padStart(2, "0") + ":00",
      wind: 2 + (key + h) % 7,
      rain: code === 3 ? 80 : code * 15
    };
  }
  const days = Array.from({ length: count }, (_, n) => sample(n)), selected = days[picked] || days[0];
  return /* @__PURE__ */ React.createElement("div", { className: "wx" }, /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "wx-sky wx-" + (selected.night ? "night" : selected.code)
    },
    /* @__PURE__ */ React.createElement("div", { className: "wx-town" }, /* @__PURE__ */ React.createElement("b", null, weatherCities[city]), /* @__PURE__ */ React.createElement("span", null, "\u0414\u0435\u043C\u043E \xB7 ", unit)),
    /* @__PURE__ */ React.createElement("div", { className: "wx-main" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, temp(forecast ? selected.high : selected.value), forecast && /* @__PURE__ */ React.createElement("em", null, " / ", temp(selected.low))), /* @__PURE__ */ React.createElement("div", null, selected.label, " \xB7 ", weatherKinds[selected.code])), /* @__PURE__ */ React.createElement(WeatherGlyph, { ...selected })),
    !cfg.hideWeather && /* @__PURE__ */ React.createElement("div", { className: "wx-facts" }, "\u0412\u0456\u0442\u0435\u0440 ", selected.wind, " \u043C/\u0441\u3000 \u041E\u043F\u0430\u0434\u0438 ", selected.rain, "%")
  ), (!cfg.mode || forecast) && /* @__PURE__ */ React.createElement("div", { className: forecast ? "wx-week" : "wx-hours" }, days.map((v, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: i,
      "aria-pressed": selected === v,
      "aria-label": v.label + " \xB7 " + weatherKinds[v.code] + " \xB7 " + temp(forecast ? v.high : v.value),
      onClick: () => select(i)
    },
    /* @__PURE__ */ React.createElement("span", null, v.label),
    /* @__PURE__ */ React.createElement(WeatherGlyph, { ...v }),
    forecast && /* @__PURE__ */ React.createElement("span", { className: "wx-track" }, /* @__PURE__ */ React.createElement(
      "i",
      {
        style: {
          left: (v.low - Math.min(...days.map((d) => d.low))) * 6 + "%",
          width: (v.high - v.low) * 6 + "%"
        }
      }
    )),
    /* @__PURE__ */ React.createElement("b", null, forecast ? temp(v.high) + " / " + temp(v.low) : temp(v.value))
  ))), /* @__PURE__ */ React.createElement("small", null, "\u041F\u0440\u0438\u043A\u043B\u0430\u0434 \u043F\u043E\u0433\u043E\u0434\u0438 \xB7 \u0431\u0435\u0437 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u044C \u0437 \u043C\u0435\u0440\u0435\u0436\u0456"));
}
function WeatherSettings({ c, patch }) {
  return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { className: "h-fields" }, /* @__PURE__ */ React.createElement("label", null, "\u041C\u0456\u0441\u0442\u043E", /* @__PURE__ */ React.createElement(
    "select",
    {
      name: "city",
      value: c.city || 0,
      onChange: (e) => patch({ city: +e.target.value })
    },
    weatherCities.map((name, i) => /* @__PURE__ */ React.createElement("option", { value: i, key: name }, name))
  )), /* @__PURE__ */ React.createElement("label", null, "\u041E\u0434\u0438\u043D\u0438\u0446\u0456", /* @__PURE__ */ React.createElement(
    "select",
    {
      name: "unit",
      value: c.unit || "C",
      onChange: (e) => patch({ unit: e.target.value })
    },
    /* @__PURE__ */ React.createElement("option", { value: "C" }, "\xB0C"),
    /* @__PURE__ */ React.createElement("option", { value: "F" }, "\xB0F")
  ))), /* @__PURE__ */ React.createElement("label", { className: "tile-check" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "checkbox",
      checked: !c.hideWeather,
      onChange: () => patch({ hideWeather: !c.hideWeather })
    }
  ), "\u0412\u0456\u0442\u0435\u0440 \u0442\u0430 \u043E\u043F\u0430\u0434\u0438"), /* @__PURE__ */ React.createElement("small", null, "\u0414\u0435\u043C\u043E\u043D\u0441\u0442\u0440\u0430\u0446\u0456\u0439\u043D\u0456 \u0434\u0430\u043D\u0456, \u0431\u0435\u0437 \u0434\u043E\u0441\u0442\u0443\u043F\u0443 \u0434\u043E \u0433\u0435\u043E\u043B\u043E\u043A\u0430\u0446\u0456\u0457."));
}
function catalogWeather() {
  box("\u041F\u043E\u0433\u043E\u0434\u0430 \xB7 \u0434\u0435\u043C\u043E", /* @__PURE__ */ React.createElement(CatalogWeather, null));
}
function CatalogWeather() {
  const [city, pick] = useState(data.weatherCity || 0), [weekly, toggle] = useState(false);
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("div", { className: "bar wrapline" }, /* @__PURE__ */ React.createElement(
    "select",
    {
      className: "wx-city",
      "aria-label": "\u041C\u0456\u0441\u0442\u043E",
      value: city,
      onChange: (e) => {
        data.weatherCity = +e.target.value;
        pick(data.weatherCity);
        save();
      }
    },
    weatherCities.map((c, i) => /* @__PURE__ */ React.createElement("option", { key: c, value: i }, c))
  ), /* @__PURE__ */ React.createElement("button", { className: "pad wx-swap", onClick: () => toggle(!weekly) }, weekly ? "\u0417\u0430 \u0433\u043E\u0434\u0438\u043D\u0430\u043C\u0438" : "\u041D\u0430 7 \u0434\u043D\u0456\u0432")), /* @__PURE__ */ React.createElement(
    WeatherWidget,
    {
      key: String(weekly),
      id: weekly ? "forecast" : "weather",
      cfg: { city }
    }
  ));
}
const library = [
  ["schedule", "\u041F\u0440\u043E\u0434\u0443\u043A\u0442\u0438\u0432\u043D\u0456\u0441\u0442\u044C", "cal", "\u041F\u043B\u0430\u043D \u043D\u0430 \u0434\u0435\u043D\u044C, \u0437\u0430\u0434\u0430\u0447\u0456 \u0442\u0430 \u0437\u0443\u0441\u0442\u0440\u0456\u0447\u0456", 2, 6, () => go(2)],
  [
    "tasks",
    "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F",
    "file",
    "\u0414\u0435\u0434\u043B\u0430\u0439\u043D\u0438 \u0439 \u043F\u0440\u043E\u0433\u0440\u0435\u0441 \u0437\u0434\u0430\u0447\u0456",
    2,
    6,
    () => go(1, 1)
  ],
  [
    "marks",
    "\u041E\u0446\u0456\u043D\u043A\u0438",
    "star",
    "\u041E\u0441\u0442\u0430\u043D\u043D\u0456 \u0431\u0430\u043B\u0438 \u0437 \u0443\u0441\u0456\u0445 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0456\u0432",
    2,
    5,
    () => go(1, 2)
  ],
  [
    "offers",
    "\u041C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456",
    "compass",
    "\u041A\u0430\u0440\u0443\u0441\u0435\u043B\u044C \u043F\u0440\u043E\u0433\u0440\u0430\u043C \u0456 \u0441\u0442\u0430\u0436\u0443\u0432\u0430\u043D\u044C",
    2,
    5,
    () => go(3)
  ],
  ["note", "\u041D\u043E\u0442\u0430\u0442\u043A\u0430", "edit", "\u041E\u0441\u043E\u0431\u0438\u0441\u0442\u0438\u0439 \u0437\u0430\u043F\u0438\u0441 \u0437 \u0430\u0432\u0442\u043E\u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F\u043C", 1, 4],
  ["timer", "\u0424\u043E\u043A\u0443\u0441", "focus", "\u0422\u0430\u0439\u043C\u0435\u0440 \u0442\u0430 \u043A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0441\u0435\u0441\u0456\u0439", 1, 4],
  [
    "events",
    "\u041E\u0441\u043E\u0431\u0438\u0441\u0442\u0456 \u0437\u0430\u0434\u0430\u0447\u0456",
    "clock",
    "\u041D\u0430\u0439\u0431\u043B\u0438\u0436\u0447\u0456 \u043F\u043E\u0434\u0456\u0457 \u0437 \u043A\u0430\u043B\u0435\u043D\u0434\u0430\u0440\u044F",
    2,
    4,
    () => go(2)
  ],
  [
    "courses",
    "\u041C\u043E\u0457 \u043A\u0443\u0440\u0441\u0438",
    "book",
    "\u0428\u0432\u0438\u0434\u043A\u0438\u0439 \u0434\u043E\u0441\u0442\u0443\u043F \u0434\u043E \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0456\u0432",
    2,
    5,
    () => go(1)
  ],
  ["quick", "\u0428\u0432\u0438\u0434\u043A\u0456 \u0434\u0456\u0457", "home", "\u041F\u043E\u0448\u0443\u043A, \u043F\u043E\u0434\u0456\u0457 \u0442\u0430 \u043D\u0430\u0432\u0447\u0430\u043D\u043D\u044F", 1, 4],
  [
    "stats",
    "\u0423\u0441\u043F\u0456\u0448\u043D\u0456\u0441\u0442\u044C",
    "star",
    "\u0413\u0440\u0430\u0444\u0456\u043A \u0431\u0430\u043B\u0456\u0432 \u0437\u0430 \u0441\u0435\u043C\u0435\u0441\u0442\u0440",
    2,
    4,
    () => go(1, 2)
  ],
  ["pins", "\u041E\u0431\u0440\u0430\u043D\u0435", "save", "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u0456 \u043C\u043E\u0436\u043B\u0438\u0432\u043E\u0441\u0442\u0456", 2, 4, () => go(3, 1)],
  [
    "plan",
    "\u041F\u043B\u0430\u043D \u0440\u043E\u0431\u043E\u0442\u0438",
    "kanban",
    "\u0421\u0442\u0430\u0442\u0443\u0441\u0438 \u0437 \u043A\u0430\u043D\u0431\u0430\u043D-\u0434\u043E\u0448\u043A\u0438",
    1,
    4,
    () => go(1, 1)
  ],
  [
    "weather",
    "\u041F\u043E\u0433\u043E\u0434\u0430 \u0437\u0430\u0440\u0430\u0437",
    "sun",
    "\u041F\u043E\u0433\u043E\u0434\u0430 \u0442\u0430 \u043F\u0440\u043E\u0433\u043D\u043E\u0437 \u0437\u0430 \u0433\u043E\u0434\u0438\u043D\u0430\u043C\u0438 \xB7 \u0434\u0435\u043C\u043E",
    2,
    5
  ],
  ["forecast", "\u041F\u0440\u043E\u0433\u043D\u043E\u0437 \u043F\u043E\u0433\u043E\u0434\u0438", "cal", "\u041D\u0430 3 \u0430\u0431\u043E 7 \u0434\u043D\u0456\u0432 \xB7 \u0434\u0435\u043C\u043E", 2, 7]
];
const widgetDef = (id) => library.find((w) => w[0] === tileFamily(id));
const newTile = (id) => ({
  id,
  w: widgetDef(id)[4],
  h: widgetDef(id)[5],
  x: 0,
  y: 0
});
const rowMajor = (items) => [...items].sort((a, b) => a.y - b.y || a.x - b.x);
const phoneRank = (b) => b.phone ?? b.y * 4 + b.x;
const phoneOrder = (list) => [...list].sort((a, b) => phoneRank(a) - phoneRank(b));
const meets = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function vacant(layout, tile, minY = 0) {
  for (let y = minY; ; y++)
    for (let x = 0; x <= 4 - tile.w; x++) {
      const option = { ...tile, x, y };
      if (!layout.some((b) => meets(option, b))) return option;
    }
}
function packWidgets(list) {
  return list.reduce((arr, b) => [...arr, vacant(arr, b)], []);
}
function initialWidgets() {
  return packWidgets(library.slice(0, 4).map(([id]) => newTile(id)));
}
function settleLayout(layout, target) {
  const old = layout.find((b) => b.id === target.id);
  let rest = layout.filter((b) => b.id !== target.id);
  let free = [target, ...rest.filter((b) => !meets(b, target))];
  for (let b of rowMajor(rest.filter((b2) => meets(b2, target)))) {
    let swap = { ...b, x: old.x, y: old.y };
    if (swap.x + swap.w <= 4 && !free.some((c) => meets(c, swap)))
      free.push(swap);
    else free.push(vacant(free, b));
  }
  return rowMajor(free);
}
function WidgetGallery({ list, onAdd }) {
  const [q, search] = useState("");
  const options = library.filter(
    (w) => portalLanguage.search(w[1] + " " + w[3]).includes(q.toLowerCase().trim())
  );
  return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement(
    "input",
    {
      type: "search",
      placeholder: "\u0417\u043D\u0430\u0439\u0442\u0438 \u0432\u0456\u0434\u0436\u0435\u0442\u2026",
      "aria-label": "\u041F\u043E\u0448\u0443\u043A \u0432\u0456\u0434\u0436\u0435\u0442\u0430",
      value: q,
      onChange: (e) => search(e.target.value)
    }
  ), /* @__PURE__ */ React.createElement("div", { className: "widget-options" }, options.map(([id, title, icon, description]) => {
    const exists = list.some((b) => tileFamily(b.id) === id);
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: id,
        className: "widget-choice",
        "data-add": id,
        title: exists ? "\u0414\u043E\u0434\u0430\u0442\u0438 \u0449\u0435 \u043E\u0434\u0438\u043D" : title,
        onClick: () => {
          closeBox();
          onAdd(id);
        }
      },
      /* @__PURE__ */ React.createElement(
        "span",
        {
          className: "tile",
          style: avatarCSS(library.findIndex((b) => b[0] === id) % 6)
        },
        /* @__PURE__ */ React.createElement(Icon, { k: icon, size: 22 })
      ),
      /* @__PURE__ */ React.createElement("span", { className: "grow" }, title, /* @__PURE__ */ React.createElement("small", null, description)),
      /* @__PURE__ */ React.createElement("span", { className: "choose-plus" }, exists ? "+1" : "+")
    );
  }), !options.length && /* @__PURE__ */ React.createElement("p", { className: "muted" }, "\u041D\u0435\u043C\u0430\u0454 \u0437\u0431\u0456\u0433\u0456\u0432")));
}
function MemoWidget({ uid, mode }) {
  const notes2 = activeDesk().notes;
  const [value, edit] = useState(notes2[uid] || ""), [stored, confirm] = useState(true);
  return /* @__PURE__ */ React.createElement("div", { className: "memo-widget" }, /* @__PURE__ */ React.createElement(
    "textarea",
    {
      "aria-label": "\u0422\u0435\u043A\u0441\u0442 \u043D\u043E\u0442\u0430\u0442\u043A\u0438",
      placeholder: "\u0429\u043E \u0432\u0430\u0440\u0442\u043E \u0437\u0430\u043F\u0430\u043C\u2019\u044F\u0442\u0430\u0442\u0438?",
      value,
      maxLength: 3e3,
      onChange: (e) => {
        notes2[uid] = e.target.value;
        if (data.activeSpace === "main" && uid === "note")
          data.scratch = e.target.value;
        edit(e.target.value);
        confirm(save());
      }
    }
  ), /* @__PURE__ */ React.createElement("small", { hidden: mode && stored }, stored ? value ? "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E \xB7 " + value.length + "/3000" : "\u0410\u0432\u0442\u043E\u0437\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043D\u044F" : "\u041B\u0438\u0448\u0435 \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F"));
}
function TimerWidget({ mode }) {
  const [, paint] = useState(0);
  useEffect(() => {
    const id = setInterval(() => paint((n) => n + 1), 500);
    return () => clearInterval(id);
  }, []);
  const c = clockState;
  return /* @__PURE__ */ React.createElement("button", { className: "timer-widget", onClick: focusBox }, /* @__PURE__ */ React.createElement(
    "span",
    {
      className: "timer-orb",
      style: { "--sweep": 100 * c.remaining / c.duration + "%" }
    },
    /* @__PURE__ */ React.createElement("b", null, clockText(c.remaining))
  ), /* @__PURE__ */ React.createElement("span", null, c.active ? "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \u0442\u0430\u0439\u043C\u0435\u0440" : "\u041F\u043E\u0447\u0430\u0442\u0438 \u0441\u0435\u0441\u0456\u044E", /* @__PURE__ */ React.createElement("small", { hidden: !!mode }, "\u0417\u0430\u0432\u0435\u0440\u0448\u0435\u043D\u043E \xB7 ", data.sessions || 0)));
}
function WidgetContent({ id, uid, cfg = {} }) {
  if (id === "weather" || id === "forecast")
    return /* @__PURE__ */ React.createElement(WeatherWidget, { key: JSON.stringify(cfg), id, cfg });
  const { mode = 0, count = id === "tasks" ? 3 : 0, off = [], hide } = cfg;
  const allowed = (i) => !off.includes(i), limit = count || Infinity;
  const empty = /* @__PURE__ */ React.createElement("p", { className: "muted" }, "\u0417\u0430 \u0446\u0438\u043C \u0444\u0456\u043B\u044C\u0442\u0440\u043E\u043C \u043D\u0456\u0447\u043E\u0433\u043E \u043D\u0435\u043C\u0430\u0454");
  const rows = (list) => list.length ? list : empty;
  const points = mode && id === "stats" ? series[mode - 1] : trendAll;
  if (id === "note") return /* @__PURE__ */ React.createElement(MemoWidget, { uid, mode });
  if (id === "timer") return /* @__PURE__ */ React.createElement(TimerWidget, { mode });
  if (id === "marks")
    return mode ? rows(
      ids.filter(allowed).map((i) => /* @__PURE__ */ React.createElement(
        PageLink,
        {
          key: i,
          icon: symbols[i],
          title: courses[i],
          sub: grades[i] + " / 20",
          act: () => gradeInfo(i)
        }
      ))
    ) : ids.some(allowed) ? /* @__PURE__ */ React.createElement(Graph, { key: off.join(), off }) : empty;
  if (id === "offers" && mode === 2) {
    const rec = hRecommendations(hub.people[0]);
    return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(HLink, { to: "jobs" }, "\u0423\u0441\u0456 \u043F\u043E\u0441\u0430\u0434\u0438 Project Spaces \u2192"), rec.length ? rec.map(({ p, r, match }) => /* @__PURE__ */ React.createElement(
      PageLink,
      {
        key: r.id,
        title: r.title,
        sub: p.name + " \xB7 " + match.join(", "),
        icon: "focus",
        act: () => {
          hub.actor = 0;
          hubGo("project/" + p.id + "/" + r.id);
        }
      }
    )) : empty);
  }
  if (id === "offers")
    return mode ? rows(
      offers.map(
        (o, i) => allowed(i) && /* @__PURE__ */ React.createElement(
          PageLink,
          {
            key: i,
            icon: "compass",
            title: o.t,
            sub: o.type,
            act: () => offer(i)
          }
        )
      ).filter(Boolean)
    ) : /* @__PURE__ */ React.createElement(Tickets, null);
  if (id === "schedule" || id === "events") {
    const daily = id === "schedule";
    const items = productivityItems().filter((t) => t.date && !t.done && !t.parked).filter((t) => {
      const d = Math.max(0, offsetISO(t.date));
      return daily ? d === day && (!mode || mode === 1 === (t.kind === "moodle")) : t.kind !== "moodle" && (!mode || d < (mode === 1 ? 1 : 7));
    }).sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    return /* @__PURE__ */ React.createElement(React.Fragment, null, daily && !hide && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Week, null), /* @__PURE__ */ React.createElement("div", { className: "widget-calendar", dangerouslySetInnerHTML: { __html: weekStrip() } })), !daily && /* @__PURE__ */ React.createElement("button", { className: "link", onClick: () => openProductivity("new") }, "\uFF0B \u041D\u043E\u0432\u0430 \u0437\u0430\u0434\u0430\u0447\u0430"), items.slice(0, limit).map((t) => /* @__PURE__ */ React.createElement(
      PageLink,
      {
        key: t.id,
        icon: t.kind === "moodle" ? "book" : t.kind === "meet" ? "cal" : "check",
        title: t.title,
        sub: [t.date < iso(0) ? "\u041F\u0440\u043E\u0441\u0442\u0440\u043E\u0447\u0435\u043D\u043E" : shortDay(offsetISO(t.date)), t.time, t.course || t.cat].filter(Boolean).join(" \xB7 "),
        act: () => t.kind === "moodle" ? assignment(t.courseId) : openProductivity(t.id)
      }
    )), !items.length && /* @__PURE__ */ React.createElement("p", { className: "summary" }, "\u041D\u0435\u043C\u0430\u0454 \u0437\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u0438\u0445 \u0437\u0430\u0434\u0430\u0447"));
  }
  if (id === "tasks") {
    const open = taskIds.filter((i) => !done(i)), n = taskIds.length - open.length, pct = Math.round(n / taskIds.length * 100);
    const visible = taskIds.filter((i) => allowed(subjectOf(i))).filter(
      (i) => mode === 4 || (mode === 3 ? done(i) : !done(i) && (!mode || planStatus(i) === mode - 1))
    );
    return /* @__PURE__ */ React.createElement(React.Fragment, null, !hide && /* @__PURE__ */ React.createElement("div", { className: "row summary task-progress" }, /* @__PURE__ */ React.createElement(
      "span",
      {
        className: "ring",
        style: {
          background: "conic-gradient(var(--a) " + pct + "%,var(--line) 0)"
        }
      },
      /* @__PURE__ */ React.createElement("b", null, pct, "%")
    ), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("strong", null, n, " \u0456\u0437 ", taskIds.length, " \u0437\u0434\u0430\u043D\u043E"), /* @__PURE__ */ React.createElement("small", null, open.length ? "\u0417\u0430\u043B\u0438\u0448\u0438\u043B\u043E\u0441\u044F \u0437\u0434\u0430\u0442\u0438 \xB7 " + open.length : "\u0423\u0441\u0456 \u0440\u043E\u0431\u043E\u0442\u0438 \u0437\u0434\u0430\u043D\u043E"))), !visible.length && empty, /* @__PURE__ */ React.createElement(
      "div",
      {
        dangerouslySetInnerHTML: {
          __html: visible.slice(0, limit).map(taskRow).join("")
        }
      }
    ), visible.length > limit && /* @__PURE__ */ React.createElement("button", { className: "link", onClick: later(() => go(1, 1)) }, "\u0429\u0435 ", visible.length - limit, " \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F ", /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 15 })));
  }
  if (id === "courses")
    return rows(
      [...data.pinned, ...ids.filter((i) => !data.pinned.includes(i))].filter(allowed).filter((i) => !mode || data.pinned.includes(i)).slice(0, limit).map((i) => /* @__PURE__ */ React.createElement(
        PageLink,
        {
          key: i,
          title: courses[i],
          icon: symbols[i],
          sub: hide ? "" : teacher[i],
          act: () => course(i)
        }
      ))
    );
  if (id === "pins") return /* @__PURE__ */ React.createElement(FavoriteRows, { mode, limit });
  if (id === "quick")
    return /* @__PURE__ */ React.createElement("div", { className: "shortcut-grid" }, rows(
      [
        ["search", "\u041F\u043E\u0448\u0443\u043A", palette],
        ["cal", "\u041D\u043E\u0432\u0430 \u0437\u0430\u0434\u0430\u0447\u0430", () => openProductivity("new")],
        ["kanban", "\u041F\u043B\u0430\u043D\u0435\u0440", () => go(1, 1)],
        ["focus", "\u0424\u043E\u043A\u0443\u0441", focusBox]
      ].filter((_, i) => allowed(i)).map(([k, s, f]) => /* @__PURE__ */ React.createElement("button", { key: k, onClick: later(f) }, /* @__PURE__ */ React.createElement(Icon, { k, size: 21 }), s))
    ));
  if (id === "stats")
    return /* @__PURE__ */ React.createElement("button", { className: "mini-trend", onClick: later(() => go(1, 2)) }, /* @__PURE__ */ React.createElement("span", null, /* @__PURE__ */ React.createElement("b", null, digit(avg(points))), " / 20", /* @__PURE__ */ React.createElement("small", null, mode ? courses[mode - 1] : "\u0421\u0435\u0440\u0435\u0434\u043D\u0456\u0439 \u0431\u0430\u043B \u0437\u0430 \u0441\u0435\u043C\u0435\u0441\u0442\u0440")), /* @__PURE__ */ React.createElement(Spark, { values: points }));
  if (id === "plan")
    return /* @__PURE__ */ React.createElement("div", { className: "stage-summary" }, lanes.map((s, i) => {
      let n = taskIds.filter((j) => planStatus(j) === i).length;
      if (mode && !n) return null;
      return /* @__PURE__ */ React.createElement(
        "button",
        {
          key: s,
          className: "s" + i,
          onClick: later(() => {
            data.layout = "board";
            planUI.state = i;
            planUI.showFilters = true;
            go(1, 1);
          })
        },
        /* @__PURE__ */ React.createElement("span", { className: "bar" }, s, /* @__PURE__ */ React.createElement("b", null, n)),
        /* @__PURE__ */ React.createElement("span", { className: "stage-track" }, /* @__PURE__ */ React.createElement("i", { style: { width: 100 * n / taskIds.length + "%" } }))
      );
    }));
  return null;
}
function FavoriteRows({ mode, limit }) {
  const fav = useFavorites();
  return fav.length ? fav.filter((i) => all()[i]).sort((a, b) => mode ? fav.indexOf(b) - fav.indexOf(a) : 0).slice(0, limit).map((i) => /* @__PURE__ */ React.createElement(
    PageLink,
    {
      key: i,
      title: all()[i].t,
      sub: all()[i].type,
      icon: "save",
      act: () => offer(i)
    }
  )) : /* @__PURE__ */ React.createElement("div", { className: "empty-dash" }, /* @__PURE__ */ React.createElement("p", null, "\u0417\u0431\u0435\u0440\u0456\u0433\u0430\u0439\u0442\u0435 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438 \u0437\u0430\u043A\u043B\u0430\u0434\u043A\u043E\u044E \u0432 \u043A\u0430\u0442\u0430\u043B\u043E\u0437\u0456."), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: later(() => go(3)) }, "\u0414\u043E \u043A\u0430\u0442\u0430\u043B\u043E\u0433\u0443 \u2192"));
}
const StableWidget = React.memo(WidgetContent);
function Dashboard() {
  const [layout, setLayout] = useState(() => data.widgets || initialWidgets()), [preview, setPreview] = useState(null), [previous, undo] = useState(null), [editing, edit] = useState(false), [status, notify] = useState(""), [active, setActive] = useState(null);
  const grid = useRef(null), drag = useRef(null), rects = useRef(null), focusId = useRef(null);
  const reduced = () => !data.motion || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const mobile = () => window.matchMedia?.("(max-width: 820px)").matches || false;
  const current = preview || layout;
  function capture() {
    if (reduced()) return;
    rects.current = new Map(
      [...grid.current.querySelectorAll("[data-widget]")].map((el) => [
        el.dataset.widget,
        el.getBoundingClientRect()
      ])
    );
  }
  useLayoutEffect(() => {
    if (rects.current) {
      for (let el of grid.current.querySelectorAll("[data-widget]")) {
        let old = rects.current.get(el.dataset.widget), r = el.getBoundingClientRect();
        el.getAnimations?.().filter((a) => a.id === "slide-widget").forEach((a) => a.cancel());
        if (old && el.dataset.widget !== active && (old.left !== r.left || old.top !== r.top))
          el.animate?.(
            [
              {
                transform: "translate(" + (old.left - r.left) + "px," + (old.top - r.top) + "px)"
              },
              { transform: "translate(0,0)" }
            ],
            {
              duration: 220,
              easing: "cubic-bezier(.2,.7,.25,1)",
              id: "slide-widget"
            }
          );
      }
      rects.current = null;
    }
    if (focusId.current) {
      let el = grid.current.querySelector(
        '[data-widget="' + focusId.current + '"]'
      );
      focusId.current = null;
      el?.scrollIntoView?.({
        behavior: reduced() ? "instant" : "smooth",
        block: "nearest"
      });
      if (!reduced())
        el?.animate?.(
          [
            { opacity: 0, transform: "translateY(16px) scale(.965)" },
            { opacity: 1, transform: "none" }
          ],
          { duration: 320 }
        );
    }
  }, [current, active]);
  function commit(next, message = "\u0417\u0431\u0435\u0440\u0435\u0436\u0435\u043D\u043E", allowUndo = true) {
    if (!drag.current) capture();
    if (allowUndo) undo(layout);
    else undo(null);
    activeDesk().widgets = data.widgets = rowMajor(next);
    setLayout(data.widgets);
    notify(save() ? message : "\u0417\u043C\u0456\u043D\u0438 \u0434\u0456\u044E\u0442\u044C \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
  }
  function add(id) {
    if (layout.some((t) => t.id === id)) id += "~" + nextUID();
    const b = vacant(layout, newTile(id));
    if (layout.some((x) => x.phone != null))
      b.phone = 1 + Math.max(...layout.map(phoneRank));
    focusId.current = id;
    commit([...layout, b], "\u0414\u043E\u0434\u0430\u043D\u043E \xB7 " + widgetDef(id)[1]);
  }
  function remove(id) {
    commit(
      layout.filter((b) => b.id !== id),
      "\u0412\u0456\u0434\u0436\u0435\u0442 \u043F\u0440\u0438\u0431\u0440\u0430\u043D\u043E"
    );
  }
  function reset() {
    commit(initialWidgets(), "\u041F\u043E\u0447\u0430\u0442\u043A\u043E\u0432\u0438\u0439 \u0432\u0438\u0433\u043B\u044F\u0434");
  }
  function smallMove(list, item, at) {
    let sorted = phoneOrder(list), i = sorted.findIndex((b) => item.id === b.id);
    sorted.splice(i, 1);
    sorted.splice(clamp(at, 0, sorted.length), 0, item);
    return sorted.map((b, i2) => ({ ...b, phone: i2 }));
  }
  function normalize(b, motion, dx, dy, list) {
    let end2 = Math.max(...list.map((a) => a.y + a.h), 0);
    if (motion === "size") {
      let w = mobile() ? b.w : clamp(b.w + dx, 1, 4), h = clamp(b.h + dy, 3, 12);
      return settleLayout(list, { ...b, w, h, x: Math.min(b.x, 4 - w) });
    }
    if (mobile())
      return smallMove(
        list,
        b,
        phoneOrder(list).findIndex((tile) => tile.id === b.id) + dy
      );
    return settleLayout(list, {
      ...b,
      x: clamp(b.x + dx, 0, 4 - b.w),
      y: clamp(b.y + dy, 0, end2)
    });
  }
  function nudge(b, how, dx, dy) {
    const next = normalize(b, how, dx, dy, layout);
    if (JSON.stringify(next) !== JSON.stringify(layout)) commit(next);
  }
  function key(e, b, how) {
    const vector = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1]
    }[e.key];
    if (!vector) return;
    e.preventDefault();
    nudge(b, how, ...vector);
  }
  function pointerDown(e, b, how) {
    if (e.button !== 0 || e.isPrimary === false || drag.current) return;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    let root = grid.current, r = root.getBoundingClientRect(), list = mobile() ? phoneOrder(layout) : rowMajor(layout);
    let geometry = list.map((tile) => {
      let box2 = root.querySelector('[data-widget="' + tile.id + '"]').getBoundingClientRect();
      return { id: tile.id, center: box2.top + scrollY + box2.height / 2 };
    });
    drag.current = {
      item: b,
      pid: e.pointerId,
      how,
      source: layout,
      x: e.clientX,
      y: e.clientY + scrollY,
      lastX: e.clientX,
      lastY: e.clientY,
      col: (r.width + 16) / 4,
      geometry
    };
  }
  function project() {
    const a = drag.current;
    if (!a?.started) return;
    const dx = Math.round((a.lastX - a.x) / a.col), dy = Math.round((a.lastY + scrollY - a.y) / 76);
    let next;
    if (mobile() && a.how === "move") {
      let target = a.geometry.filter(
        (p) => p.id !== a.item.id && p.center < a.lastY + scrollY
      ).length;
      next = smallMove(a.source, a.item, target);
    } else next = normalize(a.item, a.how, dx, dy, a.source);
    const tile = next.find((b) => b.id === a.item.id);
    a.ghost.style.left = clamp(a.lastX + 12, 5, Math.max(5, innerWidth - 195)) + "px";
    a.ghost.style.top = clamp(a.lastY - 52, 6, innerHeight - 64) + "px";
    a.ghost.textContent = a.how === "size" ? (mobile() ? "" : tile.w * 25 + "% \xB7 ") + (tile.h * 76 - 16) + " px" : widgetDef(tile.id)[1];
    if (a.signature === JSON.stringify(next)) return;
    a.signature = JSON.stringify(next);
    a.next = next;
    capture();
    setPreview(next);
  }
  function follow() {
    const a = drag.current;
    if (!a?.started) return;
    const scroll = a.lastY < 72 ? -12 : a.lastY > innerHeight - (mobile() ? 112 : 56) ? 12 : 0;
    if (scroll) {
      window.scrollBy(0, scroll);
      project();
    }
    a.frame = requestAnimationFrame(follow);
  }
  function pointerMove(e) {
    let a = drag.current;
    if (!a || a.pid !== e.pointerId) return;
    a.lastX = e.clientX;
    a.lastY = e.clientY;
    if (!a.started && Math.hypot(a.x - a.lastX, a.y - a.lastY - scrollY) < 5)
      return;
    if (!a.started) {
      a.started = true;
      setActive(a.item.id);
      document.body.classList.add("widget-moving");
      a.ghost = document.createElement("span");
      a.ghost.className = "widget-ghost";
      document.body.append(a.ghost);
      a.frame = requestAnimationFrame(follow);
    }
    project();
  }
  function stop() {
    let a = drag.current;
    if (!a) return;
    cancelAnimationFrame(a.frame);
    a.ghost?.remove();
    document.body.classList.remove("widget-moving");
    drag.current = null;
  }
  function end(e, cancel = false) {
    const a = drag.current;
    if (!a || e && a.pid !== e.pointerId) return;
    if (!cancel && e && a.started) pointerMove(e);
    if (!cancel && a.next && a.signature !== JSON.stringify(layout))
      commit(a.next);
    else if (a.started) capture();
    stop();
    setPreview(null);
    setActive(null);
  }
  useEffect(() => {
    function abort() {
      end(null, true);
    }
    function escape(e) {
      if (e.key === "Escape") abort();
    }
    window.addEventListener("blur", abort);
    window.addEventListener("resize", abort);
    window.addEventListener("keydown", escape);
    return () => {
      window.removeEventListener("blur", abort);
      window.removeEventListener("resize", abort);
      window.removeEventListener("keydown", escape);
      stop();
    };
  }, []);
  function controls(b, kind) {
    return {
      onPointerDown: (e) => pointerDown(e, b, kind),
      onPointerMove: pointerMove,
      onPointerUp: (e) => end(e),
      onLostPointerCapture: (e) => end(e, true),
      onPointerCancel: (e) => end(e, true),
      onKeyDown: (e) => key(e, b, kind),
      onClick: (e) => {
        if (e.detail === 0) edit(true);
      }
    };
  }
  return /* @__PURE__ */ React.createElement(
    "div",
    {
      className: "studio " + (editing ? "editing " : "") + (active ? "previewing" : "")
    },
    /* @__PURE__ */ React.createElement("div", { className: "studio-head bar wrapline" }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("h2", null, "\u041C\u0456\u0439 \u043F\u0440\u043E\u0441\u0442\u0456\u0440"), /* @__PURE__ */ React.createElement("small", { role: "status" }, status || (document.body.dataset.scheme === "jinx" && !editing ? "\u0412\u0456\u0434\u0436\u0435\u0442\u0438 \xB7 " + layout.length + (data.linked ? "\u3000\u041D\u0435\u0437\u0434\u0430\u043D\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F \xB7 " + taskIds.filter((id) => !done(id)).length : "") : "\u0422\u044F\u0433\u043D\u0456\u0442\u044C \u0437\u0430 \u0437\u043D\u0430\u0447\u043E\u043A, \u0449\u043E\u0431 \u043F\u0435\u0440\u0435\u043C\u0456\u0441\u0442\u0438\u0442\u0438, \u0430\u0431\u043E \u0437\u0430 \u043A\u0443\u0442, \u0449\u043E\u0431 \u0437\u043C\u0456\u043D\u0438\u0442\u0438 \u0440\u043E\u0437\u043C\u0456\u0440."))), /* @__PURE__ */ React.createElement("div", { className: "row studio-actions" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "round widget-undo",
        title: "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 \u043E\u0441\u0442\u0430\u043D\u043D\u044E \u0437\u043C\u0456\u043D\u0443",
        "aria-label": "\u0421\u043A\u0430\u0441\u0443\u0432\u0430\u0442\u0438 \u0437\u043C\u0456\u043D\u0443 \u0432\u0456\u0434\u0436\u0435\u0442\u0456\u0432",
        disabled: !previous,
        onClick: () => commit(previous, "\u0417\u043C\u0456\u043D\u0443 \u0441\u043A\u0430\u0441\u043E\u0432\u0430\u043D\u043E", false)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: "undo", size: 17 })
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "pad arrange",
        "aria-pressed": editing,
        onClick: () => edit(!editing)
      },
      /* @__PURE__ */ React.createElement(Icon, { k: editing ? "check" : "sliders", size: 17 }),
      editing ? "\u0413\u043E\u0442\u043E\u0432\u043E" : "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u0442\u0438"
    ), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "primary add-widget",
        onClick: () => box("\u0414\u043E\u0434\u0430\u0442\u0438 \u0432\u0456\u0434\u0436\u0435\u0442", /* @__PURE__ */ React.createElement(WidgetGallery, { list: layout, onAdd: add }))
      },
      "\uFF0B \u0412\u0456\u0434\u0436\u0435\u0442"
    ))),
    /* @__PURE__ */ React.createElement(Desks, null),
    editing && /* @__PURE__ */ React.createElement("div", { className: "edit-hint bar wrapline" }, /* @__PURE__ */ React.createElement("span", null, "\u0421\u0442\u0440\u0456\u043B\u043A\u0438 \u043D\u0430 \u043A\u043B\u0430\u0432\u0456\u0430\u0442\u0443\u0440\u0456 \u043F\u0440\u0430\u0446\u044E\u044E\u0442\u044C \u043D\u0430 \u0440\u0443\u0447\u0446\u0456 \u043F\u0435\u0440\u0435\u043C\u0456\u0449\u0435\u043D\u043D\u044F \u0442\u0430 \u0432 \u043A\u0443\u0442\u0456 \u0437\u043C\u0456\u043D\u0438 \u0440\u043E\u0437\u043C\u0456\u0440\u0443."), /* @__PURE__ */ React.createElement("div", { className: "row" }, /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "link pack",
        onClick: () => commit(packWidgets(rowMajor(layout)), "\u041F\u0440\u043E\u043C\u0456\u0436\u043A\u0438 \u043F\u0440\u0438\u0431\u0440\u0430\u043D\u043E")
      },
      "\u0423\u0449\u0456\u043B\u044C\u043D\u0438\u0442\u0438"
    ), /* @__PURE__ */ React.createElement("button", { className: "link reset-grid", onClick: reset }, "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u043E"))),
    !layout.length && /* @__PURE__ */ React.createElement("div", { className: "panel empty-dash" }, /* @__PURE__ */ React.createElement("h3", null, "\u0414\u043E\u0434\u0430\u0439\u0442\u0435 \u043F\u0435\u0440\u0448\u0438\u0439 \u0432\u0456\u0434\u0436\u0435\u0442"), /* @__PURE__ */ React.createElement("button", { className: "link", onClick: reset }, "\u041F\u043E\u0432\u0435\u0440\u043D\u0443\u0442\u0438 \u043F\u043E\u0447\u0430\u0442\u043A\u043E\u0432\u0456 \u0432\u0456\u0434\u0436\u0435\u0442\u0438")),
    /* @__PURE__ */ React.createElement("div", { className: "widget-grid", ref: grid }, layout.map((source) => {
      const b = current.find((x) => x.id === source.id), [type, base, icon, description, w, h, target] = widgetDef(b.id), id = b.id, label = b.cfg?.title || base;
      return /* @__PURE__ */ React.createElement(
        "section",
        {
          className: "panel dash-card " + (active === id ? "held" : ""),
          key: id,
          "data-widget": id,
          style: {
            ...tilePaint(b.cfg),
            "--cx": b.x + 1,
            "--cy": b.y + 1,
            "--cw": b.w,
            "--ch": b.h,
            "--order": phoneRank(b)
          }
        },
        /* @__PURE__ */ React.createElement("header", { className: "dash-header" }, /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "drag-tile",
            "aria-label": "\u041F\u0435\u0440\u0435\u043C\u0456\u0441\u0442\u0438\u0442\u0438 \xB7 " + label,
            title: "\u041F\u0435\u0440\u0435\u0442\u044F\u0433\u043D\u0443\u0442\u0438 \u0430\u0431\u043E \u043F\u0435\u0440\u0435\u043C\u0456\u0441\u0442\u0438\u0442\u0438 \u0441\u0442\u0440\u0456\u043B\u043A\u0430\u043C\u0438",
            ...controls(b, "move")
          },
          /* @__PURE__ */ React.createElement("span", { className: "widget-symbol" }, /* @__PURE__ */ React.createElement(Icon, { k: icon, size: 17 })),
          /* @__PURE__ */ React.createElement("span", { className: "widget-grip" }, /* @__PURE__ */ React.createElement(Icon, { k: "grip", size: 19 }))
        ), /* @__PURE__ */ React.createElement("h2", { title: label }, label), /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "edit-tile",
            title: "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u0442\u0438 \u0432\u0456\u0434\u0436\u0435\u0442",
            "aria-label": "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u0442\u0438 \xB7 " + label,
            onClick: () => box(
              "\u041D\u0430\u043B\u0430\u0448\u0442\u0443\u0432\u0430\u0442\u0438 \u0432\u0456\u0434\u0436\u0435\u0442",
              /* @__PURE__ */ React.createElement(
                WidgetEditor,
                {
                  tile: b,
                  onApply: (cfg) => commit(
                    layout.map(
                      (t) => t.id === id ? { ...t, cfg } : t
                    ),
                    "\u0412\u0456\u0434\u0436\u0435\u0442 \u043E\u043D\u043E\u0432\u043B\u0435\u043D\u043E"
                  )
                }
              )
            )
          },
          /* @__PURE__ */ React.createElement(Icon, { k: "sliders", size: 16 })
        ), target && /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "jump-widget",
            onClick: later(
              type === "offers" && b.cfg?.mode === 2 ? () => hubGo("jobs") : target
            ),
            title: "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \xB7 " + label,
            "aria-label": "\u0412\u0456\u0434\u043A\u0440\u0438\u0442\u0438 \xB7 " + label
          },
          /* @__PURE__ */ React.createElement(Icon, { k: "arrow", size: 17 })
        ), editing && /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "remove-widget",
            onClick: () => remove(id),
            title: "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438 \u0432\u0456\u0434\u0436\u0435\u0442",
            "aria-label": "\u041F\u0440\u0438\u0431\u0440\u0430\u0442\u0438 \xB7 " + label
          },
          /* @__PURE__ */ React.createElement(Icon, { k: "close", size: 17 })
        )),
        editing && /* @__PURE__ */ React.createElement("div", { className: "widget-dimensions" }, /* @__PURE__ */ React.createElement("div", { className: "widget-x" }, /* @__PURE__ */ React.createElement(
          "button",
          {
            disabled: b.w === 1,
            "aria-label": "\u0412\u0443\u0436\u0447\u0435",
            onClick: () => nudge(b, "size", -1, 0)
          },
          "\u2212"
        ), /* @__PURE__ */ React.createElement("span", null, 25 * b.w, "%"), /* @__PURE__ */ React.createElement(
          "button",
          {
            disabled: b.w === 4,
            "aria-label": "\u0428\u0438\u0440\u0448\u0435",
            onClick: () => nudge(b, "size", 1, 0)
          },
          "+"
        )), /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement(
          "button",
          {
            "aria-label": "\u041D\u0438\u0436\u0447\u0435 \u0437\u0430 \u0432\u0438\u0441\u043E\u0442\u043E\u044E",
            disabled: b.h <= 3,
            onClick: () => nudge(b, "size", 0, -1)
          },
          "\u2212"
        ), /* @__PURE__ */ React.createElement("span", null, "\u2195 ", b.h * 76 - 16), /* @__PURE__ */ React.createElement(
          "button",
          {
            disabled: b.h >= 12,
            "aria-label": "\u0412\u0438\u0449\u0435 \u0437\u0430 \u0432\u0438\u0441\u043E\u0442\u043E\u044E",
            onClick: () => nudge(b, "size", 0, 1)
          },
          "+"
        ))),
        /* @__PURE__ */ React.createElement("div", { className: "dash-body" }, /* @__PURE__ */ React.createElement(StableWidget, { id: type, uid: id, cfg: b.cfg })),
        /* @__PURE__ */ React.createElement(
          "button",
          {
            className: "resize-widget",
            title: "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0440\u043E\u0437\u043C\u0456\u0440",
            "aria-label": "\u0417\u043C\u0456\u043D\u0438\u0442\u0438 \u0440\u043E\u0437\u043C\u0456\u0440 \xB7 " + label,
            ...controls(b, "size")
          },
          /* @__PURE__ */ React.createElement(
            "svg",
            {
              width: "18",
              height: "18",
              viewBox: "0 0 18 18",
              "aria-hidden": "true"
            },
            /* @__PURE__ */ React.createElement(
              "path",
              {
                d: "M3 15L15 3M9 15L15 9",
                stroke: "currentColor",
                strokeWidth: "2",
                strokeLinecap: "round"
              }
            )
          )
        )
      );
    }))
  );
}
const activeDesk = () => data.spaces.find((s) => s.id === data.activeSpace);
function initDesks() {
  data.spaces ?? (data.spaces = [
    {
      id: "main",
      name: "\u041C\u0456\u0439 \u0434\u0435\u043D\u044C",
      widgets: data.widgets || initialWidgets(),
      notes: { note: data.scratch || "" }
    },
    {
      id: "work",
      name: "\u041D\u0430\u0432\u0447\u0430\u043D\u043D\u044F",
      widgets: packWidgets(
        [
          "tasks",
          "timer",
          "note",
          "courses",
          "stats",
          "weather",
          "forecast"
        ].map(newTile)
      ),
      notes: {}
    }
  ]);
  data.activeSpace = activeDesk()?.id || data.spaces[0].id;
  data.widgets = activeDesk().widgets;
  data.openTasks ?? (data.openTasks = []);
}
function useDesk(id) {
  data.activeSpace = id;
  data.widgets = activeDesk().widgets;
  const saved = save();
  setTimeout(() => {
    closeBox();
    render();
    if (!saved) toast("\u0417\u043C\u0456\u043D\u0438 \u0434\u0456\u044E\u0442\u044C \u0434\u043E \u043F\u0435\u0440\u0435\u0437\u0430\u0432\u0430\u043D\u0442\u0430\u0436\u0435\u043D\u043D\u044F");
  }, 0);
}
function DeskEditor({ create }) {
  const source = activeDesk(), [name, setName] = useState(create ? "" : source.name), [copy, setCopy] = useState(true), [confirm, ask] = useState(false);
  const valid = name.trim() && !data.spaces.some(
    (s) => (create || s.id !== source.id) && s.name.toLowerCase() === name.trim().toLowerCase()
  );
  function submit(e) {
    e.preventDefault();
    if (!valid) return;
    if (create) {
      const desk = {
        ...copy ? JSON.parse(JSON.stringify(source)) : { widgets: [], notes: {} },
        name: name.trim(),
        id: nextUID()
      };
      data.spaces.push(desk);
      useDesk(desk.id);
    } else {
      source.name = name.trim();
      useDesk(source.id);
    }
  }
  if (confirm)
    return /* @__PURE__ */ React.createElement("div", { className: "stack" }, /* @__PURE__ */ React.createElement("p", null, "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438 \xAB", source.name, "\xBB \u0440\u0430\u0437\u043E\u043C \u0456\u0437 \u0432\u0456\u0434\u0436\u0435\u0442\u0430\u043C\u0438 \u0442\u0430 \u043D\u043E\u0442\u0430\u0442\u043A\u0430\u043C\u0438? \u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F \u0442\u0430 \u043F\u043E\u0434\u0456\u0457 \u0437\u0430\u043B\u0438\u0448\u0430\u0442\u044C\u0441\u044F."), /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("button", { className: "pad", onClick: () => ask(false) }, "\u041D\u0430\u0437\u0430\u0434"), /* @__PURE__ */ React.createElement(
      "button",
      {
        className: "primary delete-now",
        onClick: () => {
          data.spaces = data.spaces.filter((d) => d !== source);
          useDesk(data.spaces[0].id);
        }
      },
      "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438"
    )));
  return /* @__PURE__ */ React.createElement("form", { className: "stack", onSubmit: submit }, /* @__PURE__ */ React.createElement("label", null, "\u041D\u0430\u0437\u0432\u0430 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u0438", /* @__PURE__ */ React.createElement(
    "input",
    {
      className: "desk-name",
      autoFocus: true,
      maxLength: 28,
      value: name,
      placeholder: "\u041D\u0430\u043F\u0440\u0438\u043A\u043B\u0430\u0434, \u0421\u0435\u0441\u0456\u044F",
      onChange: (e) => setName(e.target.value)
    }
  )), name.trim() && !valid && /* @__PURE__ */ React.createElement("small", null, "\u0422\u0430\u043A\u0430 \u043D\u0430\u0437\u0432\u0430 \u0432\u0436\u0435 \u0454"), create ? /* @__PURE__ */ React.createElement("div", { className: "choice-line" }, ["\u041A\u043E\u043F\u0456\u044F \xAB" + source.name + "\xBB", "\u041F\u043E\u0440\u043E\u0436\u043D\u044F"].map((s, i) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: i,
      type: "button",
      "aria-pressed": copy === !i,
      onClick: () => setCopy(!i)
    },
    s
  ))) : /* @__PURE__ */ React.createElement("small", null, "\u0412\u0456\u0434\u0436\u0435\u0442\u0456\u0432 \xB7 ", source.widgets.length, "\u3000 \u0417\u043C\u0456\u043D\u0438 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u0438 \u0437\u0431\u0435\u0440\u0456\u0433\u0430\u044E\u0442\u044C\u0441\u044F \u0430\u0432\u0442\u043E\u043C\u0430\u0442\u0438\u0447\u043D\u043E."), /* @__PURE__ */ React.createElement("div", { className: "bar" }, !create && data.spaces.length > 1 && /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "link delete-desk",
      type: "button",
      onClick: () => ask(true)
    },
    "\u0412\u0438\u0434\u0430\u043B\u0438\u0442\u0438"
  ), /* @__PURE__ */ React.createElement("button", { className: "primary save-desk", disabled: !valid }, create ? "\u0421\u0442\u0432\u043E\u0440\u0438\u0442\u0438" : "\u0417\u0431\u0435\u0440\u0435\u0433\u0442\u0438")));
}
function Desks() {
  const rail = useRef(null);
  useLayoutEffect(() => {
    const node = rail.current.querySelector("[aria-pressed=true]");
    rail.current.scrollLeft = Math.max(0, node.offsetLeft - 24);
  }, []);
  return /* @__PURE__ */ React.createElement("div", { className: "desk-strip" }, /* @__PURE__ */ React.createElement("div", { className: "desk-options", ref: rail }, data.spaces.map((s) => /* @__PURE__ */ React.createElement(
    "button",
    {
      key: s.id,
      "aria-pressed": s === activeDesk(),
      onClick: () => s !== activeDesk() && useDesk(s.id)
    },
    s.name,
    /* @__PURE__ */ React.createElement("small", null, s.widgets.length)
  ))), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "desk-edit",
      title: "\u041A\u0435\u0440\u0443\u0432\u0430\u0442\u0438 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u043E\u044E",
      "aria-label": "\u041A\u0435\u0440\u0443\u0432\u0430\u0442\u0438 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u043E\u044E",
      onClick: () => box("\u041C\u043E\u044F \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u0430", /* @__PURE__ */ React.createElement(DeskEditor, null))
    },
    /* @__PURE__ */ React.createElement(Icon, { k: "edit", size: 16 })
  ), /* @__PURE__ */ React.createElement(
    "button",
    {
      className: "desk-new",
      onClick: () => box("\u041D\u043E\u0432\u0430 \u0440\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u0430", /* @__PURE__ */ React.createElement(DeskEditor, { create: true }))
    },
    "\uFF0B \u0420\u043E\u0437\u043A\u043B\u0430\u0434\u043A\u0430"
  ));
}
const tileFamily = (id) => id.split("~")[0];
function tilePaint(c = {}) {
  const tone = c.color || "var(--a)", paint = c.bg || tone;
  const style = { "--wash": paint };
  if (c.color)
    Object.assign(style, {
      "--a": tone,
      "--soft": "color-mix(in srgb,var(--a) 16%,var(--paper))"
    });
  const tint = "color-mix(in srgb,var(--wash) 15%,var(--paper))";
  if (c.skin === "tint") style.background = tint;
  if (c.skin === "wave")
    style.background = "radial-gradient(ellipse at 98% 0%,color-mix(in srgb,var(--wash) 36%,transparent),transparent 67%),linear-gradient(145deg,var(--paper) 42%," + tint + ")";
  if (c.skin === "dots")
    style.background = "radial-gradient(color-mix(in srgb,var(--wash) 22%,transparent) 1px, transparent 1.3px) 0 0 / 14px 14px,var(--paper)";
  if (c.skin === "solid") {
    const bg = c.bg || "#292442", v = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16) / 255).map((x) => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
    const ink = 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] > 0.18 ? "#10101a" : "#fff";
    Object.assign(style, {
      background: bg,
      "--paper": bg,
      "--ink": ink,
      color: ink,
      "--sub": "color-mix(in srgb,var(--ink) 80%,var(--paper))",
      "--bg": "color-mix(in srgb,var(--ink) 7%,var(--paper))",
      "--line": "color-mix(in srgb,var(--ink) 19%,var(--paper))",
      "--a": c.color || ink,
      "--soft": "color-mix(in srgb,var(--a) 14%,var(--paper))"
    });
  }
  return style;
}
const tileOptions = {
  weather: ["\u0417\u0430\u0440\u0430\u0437 \u0456 \u0437\u0430 \u0433\u043E\u0434\u0438\u043D\u0430\u043C\u0438", "\u041B\u0438\u0448\u0435 \u0437\u0430\u0440\u0430\u0437"],
  forecast: ["\u041D\u0430 7 \u0434\u043D\u0456\u0432", "\u041D\u0430 3 \u0434\u043D\u0456"],
  tasks: ["\u0423\u0441\u0456 \u043D\u0435\u0437\u0434\u0430\u043D\u0456", "\u0417\u0430\u043F\u043B\u0430\u043D\u043E\u0432\u0430\u043D\u0456", "\u0423 \u0440\u043E\u0431\u043E\u0442\u0456", "\u0417\u0434\u0430\u043D\u0456", "\u0423\u0441\u0456 \u0437\u0430\u0432\u0434\u0430\u043D\u043D\u044F"],
  schedule: ["\u0423\u0441\u0456 \u0437\u0430\u0434\u0430\u0447\u0456", "\u0417 \u043A\u0443\u0440\u0441\u0456\u0432", "\u041E\u0441\u043E\u0431\u0438\u0441\u0442\u0456 \u0442\u0430 \u0437\u0443\u0441\u0442\u0440\u0456\u0447\u0456"],
  marks: ["\u0414\u0456\u0430\u0433\u0440\u0430\u043C\u0430", "\u0421\u043F\u0438\u0441\u043E\u043A \u043E\u0446\u0456\u043D\u043E\u043A"],
  offers: ["\u041A\u0430\u0440\u0443\u0441\u0435\u043B\u044C", "\u0421\u043F\u0438\u0441\u043E\u043A \u043F\u0440\u043E\u0433\u0440\u0430\u043C", "\u041F\u043E\u0441\u0430\u0434\u0438 Project Spaces \u0434\u043B\u044F \u043C\u0435\u043D\u0435"],
  events: ["\u0423\u0441\u0456 \u043C\u0430\u0439\u0431\u0443\u0442\u043D\u0456", "\u0421\u044C\u043E\u0433\u043E\u0434\u043D\u0456", "\u041D\u0430\u0441\u0442\u0443\u043F\u043D\u0456 7 \u0434\u043D\u0456\u0432"],
  courses: ["\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438", "\u041B\u0438\u0448\u0435 \u0437\u0430\u043A\u0440\u0456\u043F\u043B\u0435\u043D\u0456"],
  stats: ["\u0423\u0441\u0456 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438", ...courses],
  plan: ["\u0423\u0441\u0456 \u0441\u0442\u0430\u0442\u0443\u0441\u0438", "\u041B\u0438\u0448\u0435 \u043D\u0435\u043F\u043E\u0440\u043E\u0436\u043D\u0456"],
  pins: ["\u0421\u043F\u043E\u0447\u0430\u0442\u043A\u0443 \u0434\u0430\u0432\u043D\u0456\u0448\u0456", "\u0421\u043F\u043E\u0447\u0430\u0442\u043A\u0443 \u043D\u043E\u0432\u0456\u0448\u0456"],
  note: ["\u0417 \u043B\u0456\u0447\u0438\u043B\u044C\u043D\u0438\u043A\u043E\u043C \u0441\u0438\u043C\u0432\u043E\u043B\u0456\u0432", "\u041B\u0438\u0448\u0435 \u0442\u0435\u043A\u0441\u0442"],
  timer: ["\u0422\u0430\u0439\u043C\u0435\u0440 \u0456 \u0441\u0442\u0430\u0442\u0438\u0441\u0442\u0438\u043A\u0430", "\u041B\u0438\u0448\u0435 \u0442\u0430\u0439\u043C\u0435\u0440"]
};
function WidgetEditor({ tile, onApply }) {
  const [id, title, icon] = widgetDef(tile.id), [c, change] = useState(tile.cfg || {});
  const patch = (delta) => change((prev) => ({ ...prev, ...delta }));
  const choices = id === "quick" ? ["\u041F\u043E\u0448\u0443\u043A", "\u041D\u043E\u0432\u0430 \u0437\u0430\u0434\u0430\u0447\u0430", "\u0417\u0430\u0432\u0434\u0430\u043D\u043D\u044F", "\u0424\u043E\u043A\u0443\u0441"] : ["tasks", "courses", "marks"].includes(id) ? courses : id === "offers" ? offers.map((o) => o.t) : null;
  const palette2 = [
    "#8059ed",
    "#487bee",
    "#07977c",
    "#e18527",
    "#df577b",
    "#a276ef"
  ];
  return /* @__PURE__ */ React.createElement(
    "form",
    {
      className: "stack tile-form",
      onSubmit: (e) => {
        e.preventDefault();
        closeBox();
        onApply({ ...c, title: c.title?.trim() });
      }
    },
    /* @__PURE__ */ React.createElement("div", { className: "tile-sample", style: tilePaint(c) }, /* @__PURE__ */ React.createElement(Icon, { k: icon, size: 24 }), /* @__PURE__ */ React.createElement("strong", null, c.title?.trim() || title), /* @__PURE__ */ React.createElement("span", null)),
    /* @__PURE__ */ React.createElement("label", null, "\u041D\u0430\u0437\u0432\u0430", /* @__PURE__ */ React.createElement(
      "input",
      {
        className: "tile-name",
        value: c.title || "",
        placeholder: title,
        maxLength: 42,
        onChange: (e) => patch({ title: e.target.value })
      }
    )),
    /* @__PURE__ */ React.createElement("div", { className: "swatches" }, /* @__PURE__ */ React.createElement("b", null, "\u0410\u043A\u0446\u0435\u043D\u0442"), palette2.map((color) => /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        key: color,
        "aria-label": color,
        "aria-pressed": c.color === color,
        style: { background: color },
        onClick: () => patch({ color })
      }
    )), /* @__PURE__ */ React.createElement(
      "input",
      {
        "aria-label": "\u0406\u043D\u0448\u0438\u0439 \u0430\u043A\u0446\u0435\u043D\u0442",
        type: "color",
        value: c.color || "#8059ed",
        onChange: (e) => patch({ color: e.target.value })
      }
    )),
    /* @__PURE__ */ React.createElement("div", { className: "swatches" }, /* @__PURE__ */ React.createElement("b", null, "\u0424\u043E\u043D"), /* @__PURE__ */ React.createElement(
      "select",
      {
        "aria-label": "\u0421\u0442\u0438\u043B\u044C \u0444\u043E\u043D\u0443",
        className: "tile-skin",
        value: c.skin || "",
        onChange: (e) => patch({ skin: e.target.value })
      },
      ["", "tint", "wave", "dots", "solid"].map((v, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: v }, ["\u042F\u043A \u0443 \u0442\u0435\u043C\u0456", "\u0412\u0456\u0434\u0442\u0456\u043D\u043E\u043A", "\u0421\u044F\u0439\u0432\u043E", "\u041A\u0440\u0430\u043F\u043A\u0438", "\u0421\u0443\u0446\u0456\u043B\u044C\u043D\u0438\u0439"][i]))
    ), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "color",
        "aria-label": "\u041A\u043E\u043B\u0456\u0440 \u0444\u043E\u043D\u0443",
        value: c.bg || (c.skin === "solid" ? "#292442" : c.color || "#8059ed"),
        onChange: (e) => patch({ bg: e.target.value, skin: c.skin || "solid" })
      }
    )),
    (id === "weather" || id === "forecast") && /* @__PURE__ */ React.createElement(WeatherSettings, { c, patch }),
    tileOptions[id] && /* @__PURE__ */ React.createElement("label", null, "\u0412\u0456\u0434\u043E\u0431\u0440\u0430\u0436\u0430\u0442\u0438", /* @__PURE__ */ React.createElement(
      "select",
      {
        className: "tile-mode",
        value: c.mode || 0,
        onChange: (e) => patch({ mode: +e.target.value })
      },
      tileOptions[id].map((v, i) => /* @__PURE__ */ React.createElement("option", { key: i, value: i }, v))
    )),
    ["tasks", "events", "courses", "pins"].includes(id) && /* @__PURE__ */ React.createElement("label", null, "\u041A\u0456\u043B\u044C\u043A\u0456\u0441\u0442\u044C \u0437\u0430\u043F\u0438\u0441\u0456\u0432", /* @__PURE__ */ React.createElement(
      "select",
      {
        className: "tile-count",
        value: c.count ?? (id === "tasks" ? 3 : 0),
        onChange: (e) => patch({ count: +e.target.value })
      },
      [0, 1, 2, 3, 4, 5, 6].map((n) => /* @__PURE__ */ React.createElement("option", { key: n, value: n }, n || "\u0423\u0441\u0456"))
    )),
    ["tasks", "schedule", "courses"].includes(id) && /* @__PURE__ */ React.createElement("label", { className: "tile-check" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: !c.hide,
        onChange: () => patch({ hide: !c.hide })
      }
    ), {
      tasks: "\u0417\u0430\u0433\u0430\u043B\u044C\u043D\u0438\u0439 \u043F\u0440\u043E\u0433\u0440\u0435\u0441",
      schedule: "\u041D\u0430\u0432\u0456\u0433\u0430\u0446\u0456\u044F \u0442\u0438\u0436\u043D\u0435\u043C",
      courses: "\u0412\u0438\u043A\u043B\u0430\u0434\u0430\u0447\u0456"
    }[id]),
    choices && !(id === "offers" && c.mode !== 1) && /* @__PURE__ */ React.createElement("details", { open: id === "quick" }, /* @__PURE__ */ React.createElement("summary", null, id === "quick" ? "\u0412\u0438\u0431\u0440\u0430\u0442\u0438 \u0434\u0456\u0457" : id === "offers" ? "\u0412\u0438\u0431\u0440\u0430\u0442\u0438 \u043F\u0440\u043E\u0433\u0440\u0430\u043C\u0438" : "\u0412\u0438\u0431\u0440\u0430\u0442\u0438 \u043F\u0440\u0435\u0434\u043C\u0435\u0442\u0438"), choices.map((s, i) => /* @__PURE__ */ React.createElement("label", { key: i, className: "tile-check" }, /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "checkbox",
        checked: !c.off?.includes(i),
        onChange: (e) => patch({
          off: e.target.checked ? c.off.filter((x) => x !== i) : [...c.off || [], i]
        })
      }
    ), s))),
    /* @__PURE__ */ React.createElement("div", { className: "bar" }, /* @__PURE__ */ React.createElement("button", { type: "button", className: "link", onClick: () => change({}) }, "\u0421\u0442\u0430\u043D\u0434\u0430\u0440\u0442\u043D\u043E"), /* @__PURE__ */ React.createElement("button", { className: "primary save-tile" }, "\u0417\u0430\u0441\u0442\u043E\u0441\u0443\u0432\u0430\u0442\u0438"))
  );
}
initDesks();
mountProductivity(null, true);
restoreRoute();
