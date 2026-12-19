const timeStr = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") +
  ":" +
  String(m % 60).padStart(2, "0");
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const nextUID = () =>
  Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
