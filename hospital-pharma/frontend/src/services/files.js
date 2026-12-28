export async function upload(path, file, token) {
  if (!file || !file.size || file.size > 4194304)
    throw Error("Choose an image up to 4 MB.");
  const r = await fetch("/api/" + path, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": file.type },
    body: file,
  });
  if (!r.ok) throw Error((await r.json()).error || "Upload failed");
}
export async function download(path, name, token) {
  const r = await fetch("/api/" + path, {
    headers: { Authorization: "Bearer " + token },
  });
  if (!r.ok) throw Error("File unavailable. Verify access and try again.");
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(await r.blob());
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
