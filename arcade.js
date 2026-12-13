const pick = s => document.querySelector(s);
const lobby = pick("dialog");
const games = [
  ["AI 游乐场", "home", ""],
  ["夜弧疾驰 2", "race", "race/"],
  ["晚安星海", "sea", "sea/"],
];
const address = pick("#link");
const statusLine = pick("#info");
const shareNative = pick(".send");
// 二维码指向正式站点，即使从离线副本打开也不会分享设备本地路径。
const base="https://zhuixunzhe.github.io/ai-playground/";
for (const button of document.querySelectorAll("[data-share]")) {
  button.onclick = () => {
    const [name, code, path] = games[button.dataset.share];
    pick("#dialogTitle").textContent = name;
    pick("#code").src = "assets/" + code + "-qr.png";
    address.value = base + path;
    shareNative.hidden = !navigator.share;
    statusLine.textContent = "";
    lobby.showModal();
  };
}
pick(".close").onclick = () => lobby.close();
lobby.addEventListener('click',e=>{
  if(e.target===lobby && !lobby.matches(':hover'))lobby.close()
});
function selectLink() {
  address.focus();
  address.select();
  address.setSelectionRange(0,address.value.length);
}
address.onclick = selectLink;
pick(".copy").onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.value);
    statusLine.textContent = "已复制，粘贴到微信就能分享。";
  } catch {
    selectLink();
    statusLine.textContent = "请长按复制选中的网址。";
  }
};
shareNative.onclick = async () => {
  try {
    await navigator.share({title:pick("#dialogTitle").textContent,url:address.value});
  } catch (error) {
    if(error.name !== "AbortError")statusLine.textContent = "请复制链接分享。";
  }
};
