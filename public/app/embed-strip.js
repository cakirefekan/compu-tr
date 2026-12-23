// A narrow embed (420 px or less): "compu.tr'de aç" leaves the top bar, where only "compu.tr" would
// fit, for a slim strip at the bottom of the frame (under the editor, and under the console when it
// is open), with its full text. The same element moves, so its handlers and its link stay. The page
// around (embed.js) grows the frame by the strip's height: computr:strip {height}.
export const NARROW = "(max-width: 420px)";

export function stripOpenButton(btn, tell) {
  const mq = matchMedia(NARROW);
  const home = btn.parentNode, next = btn.nextSibling;
  const foot = document.createElement("div");
  foot.className = "foot";
  foot.hidden = true;
  document.body.append(foot);
  let told = -1;
  function place() {
    const narrow = mq.matches;
    if (narrow) foot.append(btn);
    else home.insertBefore(btn, next && next.parentNode === home ? next : null);
    foot.hidden = !narrow;
    document.body.classList.toggle("narrow", narrow);
    const h = narrow ? foot.offsetHeight : 0;
    document.body.style.setProperty("--foot-h", h + "px");
    if (h !== told) { told = h; tell({ type: "computr:strip", height: h }); }
  }
  mq.addEventListener ? mq.addEventListener("change", place) : mq.addListener(place);
  place();
}
