export function toast(text: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<string>("dbc:toast", { detail: text }));
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function shareSite() {
  const url = `${window.location.origin}/`;
  const data = { title: "电波长城", text: "一条会滚的红色通信史诗 · 1930 — 2026", url };
  try {
    if (typeof navigator.share === "function") {
      await navigator.share(data);
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "cancelled";
  }
  const ok = await copyText(url);
  toast(ok ? "链接已复制，去粘贴给朋友吧" : "复制没成功，手动复制地址栏吧");
  return ok ? "copied" : "failed";
}

export async function shareCanvas(cvs: HTMLCanvasElement, filename: string, title: string, text: string) {
  const blob = await new Promise<Blob | null>((res) => cvs.toBlob((b) => res(b), "image/png"));
  const file = blob ? new File([blob], filename, { type: "image/png" }) : null;
  try {
    const shareData: ShareData = { title, text };
    if (file) shareData.files = [file];
    if (file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] }) && typeof navigator.share === "function") {
      await navigator.share(shareData);
      return "shared";
    }
  } catch (e) {
    if ((e as Error)?.name === "AbortError") return "cancelled";
  }
  const a = document.createElement("a");
  a.href = cvs.toDataURL("image/png");
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  toast("已保存图片（这个浏览器不支持直接分享文件）");
  return "downloaded";
}
