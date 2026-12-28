export const hindi = localStorage.getItem("language") === "hi";
export const t = (english, translation) => (hindi ? translation : english);
export function switchLanguage() {
  localStorage.setItem("language", hindi ? "en" : "hi");
  location.reload();
}
