// Original blobs stay in a separate store, never in the JSON settings.
const sessionClips = new Map();
let clipDatabase;
function openClips() {
  if (!clipDatabase)
    clipDatabase = new Promise((resolve, reject) => {
      const req = indexedDB.open("universe-canvas-media", 1);
      req.onupgradeneeded = () => req.result.createObjectStore("clips");
      req.onerror = () => reject(req.error);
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
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
        "clips",
        method === "get" ? "readonly" : "readwrite",
      ),
      store = tx.objectStore("clips");
    const req = method === "put" ? store.put(blob, key) : store[method](key);
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error);
  });
}
function forgetClip(key) {
  if (!key) return;
  sessionClips.delete(key);
  clipStore("delete", key).catch(() => {});
}
async function inspectClip(file) {
  if (!file.size || file.size > 64 * 1024 * 1024)
    throw Error("Виберіть непорожній файл до 64 МБ.");
  const ext = file.name.split(".").pop().toLowerCase();
  const type =
    file.type ||
    {
      gif: "image/gif",
      webp: "image/webp",
      mp4: "video/mp4",
      webm: "video/webm",
    }[ext];
  if (!["image/gif", "image/webp", "video/mp4", "video/webm"].includes(type))
    return null;
  const blob = file.slice(0, file.size, type);
  if (type.startsWith("video/")) {
    const video = document.createElement("video"),
      url = URL.createObjectURL(blob);
    try {
      await new Promise((resolve, reject) => {
        const timer = setTimeout(
          () => reject(Error("Не вдалося прочитати відео.")),
          15000,
        );
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.onloadeddata = () => {
          clearTimeout(timer);
          video.videoWidth
            ? resolve()
            : reject(Error("Файл не містить відео."));
        };
        video.onerror = () => {
          clearTimeout(timer);
          reject(
            Error(
              "Браузер не підтримує цей відеокодек. Спробуйте MP4 (H.264) або WebM.",
            ),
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
// Prefer composited WebCodecs frames. Otherwise use the browser's still-image
// decoder on isolated GIF/WebP frames and apply disposal on a backing canvas.
async function openSequence(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (window.ImageDecoder && (await ImageDecoder.isTypeSupported(blob.type))) {
    const decoder = new ImageDecoder({
      data: bytes,
      type: blob.type,
      preferAnimation: true,
    });
    try {
      await decoder.tracks.ready;
      const count = decoder.tracks.selectedTrack.frameCount;
      if (!count) throw Error("Немає кадрів");
      return {
        count,
        close: () => decoder.close(),
        async frame(i) {
          const { image } = await decoder.decode({ frameIndex: i });
          return {
            image,
            delay: Math.max(16, (image.duration || 100000) / 1000),
          };
        },
      };
    } catch (e) {
      decoder.close();
      throw e;
    }
  }
  return unpackSequence(bytes, blob.type);
}
function unpackSequence(b, type) {
  const frames = [],
    view = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const u16 = (p) => view.getUint16(p, true),
    u24 = (p) => u16(p) + b[p + 2] * 65536,
    u32 = (p) => view.getUint32(p, true);
  const str = (p, n) => String.fromCharCode(...b.subarray(p, p + n));
  const size = (f) => (f & 128 ? 6 << (f & 7) : 0);
  let width, height;
  if (type === "image/gif" && str(0, 3) === "GIF") {
    width = u16(6);
    height = u16(8);
    const start = 13 + size(b[10]);
    let p = start,
      gce = null;
    function blocks() {
      while (p < b.length && b[p]) p += 1 + b[p];
      if (p >= b.length) throw Error();
      p++;
    }
    while (p < b.length) {
      const marker = b[p++];
      if (marker === 59) break;
      if (marker === 33) {
        const label = b[p++],
          off = p;
        blocks();
        if (label === 249 && b[off] === 4) gce = b.slice(off - 2, p);
        continue;
      }
      if (marker !== 44) throw Error();
      const left = u16(p),
        top = u16(p + 2),
        w = u16(p + 4),
        h = u16(p + 6),
        desc = b.slice(p - 1, p + 9);
      desc.fill(0, 1, 5);
      const header = b.slice(0, start);
      header.set(desc.subarray(5, 9), 6);
      const data = p + 9;
      p = data + size(b[p + 8]) + 1;
      blocks();
      const delay = gce ? (gce[4] + 256 * gce[5]) * 10 : 100,
        dispose = gce ? (gce[3] >> 2) & 7 : 0;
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
          desc,
          b.subarray(data, p),
          new Uint8Array([59]),
        ],
      });
      gce = null;
    }
  } else if (type === "image/webp" && str(8, 4) === "WEBP") {
    for (let p = 12; p + 8 <= b.length;) {
      const tag = str(p, 4),
        n = u32(p + 4),
        a = p + 8;
      if (a + n > b.length) throw Error();
      if (tag === "VP8X") {
        width = u24(a + 4) + 1;
        height = u24(a + 7) + 1;
      }
      if (tag === "ANMF") {
        const w = u24(a + 6) + 1,
          h = u24(a + 9) + 1,
          flags = b[a + 15],
          payload = b.subarray(a + 16, a + n);
        const hdr = new Uint8Array(30),
          v = new DataView(hdr.buffer);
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
          parts: [hdr, payload],
        });
      }
      p = a + n + (n & 1);
    }
    if (!frames.length)
      return {
        count: 1,
        close() {},
        async frame() {
          return {
            image: await createImageBitmap(new Blob([b], { type })),
            delay: 100,
          };
        },
      };
  }
  if (!frames.length || !width || !height || width * height > 16777216)
    throw Error("Не вдалося прочитати кадри або завелика роздільність.");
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
    },
  };
}
function useCoverMotion() {
  const read = () =>
    !data.motion ||
    !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const [blocked, set] = useState(read);
  useEffect(() => {
    const update = () => set(read()),
      watch = new MutationObserver(update);
    watch.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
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
  const el = useRef(null),
    blocked = useCoverMotion(),
    [error, fail] = useState("");
  const video = cover.mediaType.startsWith("video/"),
    stopped = blocked || cover.paused;
  const control = useRef(null);
  const options = useRef({});
  options.current = { stopped, rate: cover.rate || 1 };
  useEffect(() => {
    control.current?.();
  }, [stopped, cover.rate]);
  useEffect(() => {
    let disposed = false,
      url,
      sequence,
      timer,
      seen = true,
      ready = false,
      index = 0,
      pending = false;
    const node = el.current;
    fail("");
    const canPlay = () =>
      !disposed && !document.hidden && seen && !options.current.stopped;
    async function advance() {
      if (disposed || pending) return;
      pending = true;
      try {
        const t = performance.now(),
          { image, delay } = await sequence.frame(index);
        try {
          if (disposed) return;
          const w = image.displayWidth || image.width,
            h = image.displayHeight || image.height;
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
            Math.max(4, delay / options.current.rate - (performance.now() - t)),
          );
      } catch {
        if (!disposed) fail("Не вдалося відтворити банер");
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
              fail("Браузер заблокував відтворення");
          });
        else node.pause();
      } else {
        clearTimeout(timer);
        if (canPlay() && sequence.count > 1 && !pending) advance();
      }
    }
    control.current = update;
    const obs = window.IntersectionObserver
      ? new IntersectionObserver((entries) => {
          seen = entries[0].isIntersecting;
          update();
        })
      : null;
    obs?.observe(node);
    document.addEventListener("visibilitychange", update);
    (async () => {
      const blob =
        cover.draftBlob ||
        sessionClips.get(cover.mediaKey) ||
        (await clipStore("get", cover.mediaKey));
      if (disposed) return;
      if (!blob) throw Error();
      if (video) {
        node.muted = true;
        node.onloadeddata = () => {
          ready = true;
          update();
        };
        node.onerror = () => fail("Відео недоступне");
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
      if (!disposed) fail("Медіа недоступне. Завантажте файл повторно.");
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
  return (
    <>
      {video ? (
        <video
          ref={el}
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          style={style}
        />
      ) : (
        <canvas ref={el} style={style} />
      )}
      {error && <span className="clip-error">{error}</span>}
    </>
  );
}
function PlaybackSettings({ v, patch }) {
  const blocked = useCoverMotion();
  return (
    <div className="clip-settings">
      <div className="bar">
        <b>{v.mediaType.split("/")[1].toUpperCase()} · Без звуку</b>
        <button
          className="pad clip-pause"
          aria-pressed={!!v.paused}
          disabled={blocked}
          onClick={() => patch({ paused: !v.paused })}
        >
          <Icon k={v.paused ? "play" : "pause"} size={15} />
          {v.paused ? "Відтворити" : "Пауза"}
        </button>
      </div>
      <div
        className="clip-speeds"
        role="group"
        aria-label="Швидкість відтворення"
      >
        {[0.25, 0.5, 0.75, 1, 1.5, 2].map((n) => (
          <button
            key={n}
            data-rate={n}
            aria-pressed={(v.rate || 1) === n}
            onClick={() => patch({ rate: n })}
          >
            {n}×
          </button>
        ))}
      </div>
      <small>
        {blocked
          ? "Анімації вимкнено в системі або у «Вигляд і рух»."
          : v.paused
            ? "Після збереження буде видно перший кадр."
            : "Швидкість і режим відтворення зберігаються з банером."}
      </small>
    </div>
  );
}
