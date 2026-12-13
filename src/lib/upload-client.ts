// Runs in the browser only.

// Sends the file straight to Cloudflare R2 using the one-time link from the server. It uses
// XMLHttpRequest because that is the only browser tool that reports upload progress.
export function putFile(url: string, file: File, onProgress: (loaded: number) => void, register: (xhr: XMLHttpRequest) => void) {
  return new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    register(xhr);
    xhr.open("PUT", url);
    xhr.setRequestHeader("Content-Type", "application/pdf");
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress(event.loaded);
    };
    xhr.onload = () =>
      xhr.status >= 200 && xhr.status < 300 ? resolve() : reject(new Error(`Storage answered ${xhr.status}`));
    xhr.onerror = () => reject(new Error("Network error"));
    xhr.onabort = () => reject(new Error("Cancelled"));
    xhr.send(file);
  });
}

// "Lecture_01-intro.pdf" becomes "Lecture 01 intro".
export function titleFromFileName(name: string) {
  const title = name
    .replace(/\.pdf$/i, "")
    .replace(/[_\-.]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (title || "Untitled").slice(0, 200);
}

export function megabytes(bytes: number) {
  return (bytes / (1024 * 1024)).toFixed(1);
}
