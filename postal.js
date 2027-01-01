// Las postales se giran al tocarlas y suenan al pulsar play. A la del cachorro se le cambia el sello.
const reducir = matchMedia("(prefers-reduced-motion: reduce)");

// 1. Girar las postales. "girada" significa que se ve el mensaje.
function girar(postal) {
  postal.classList.remove("asoma");
  const pista = postal.closest(".marco").parentElement.querySelector(".pista");
  const girada = postal.classList.toggle("girada");
  postal.setAttribute("aria-label", girada ? postal.dataset.dorso : postal.dataset.foto);
  pista.textContent = girada ? pista.dataset.foto : pista.dataset.dorso;
}
document.querySelectorAll(".postal").forEach((p) => p.addEventListener("click", () => girar(p)));

// La postal de la portada se inclina una sola vez, cuando ya se ve, para mostrar que se puede girar.
// Es una transición: si la tocan a medias, el giro sigue desde donde está.
const portada = document.querySelector(".portada .postal");
if (portada && !reducir.matches) {
  let tocada = false;
  portada.addEventListener("click", () => { tocada = true; }, { once: true });
  const foto = portada.querySelector("img");
  const vista = new IntersectionObserver(async ([entrada]) => {
    if (!entrada.isIntersecting) return;
    vista.disconnect();
    await foto.decode().catch(() => {});
    setTimeout(() => {
      if (tocada || document.hidden) return;
      portada.classList.add("asoma");
      setTimeout(() => portada.classList.remove("asoma"), 520);
    }, 1100);
  }, { threshold: 0.6 });
  vista.observe(portada);
}

// 2. Sonido. Nunca suena solo; la onda sigue el tiempo real del audio y solo suena una postal a la vez.
const audios = document.querySelectorAll(".sonido audio");
document.querySelectorAll(".sonido").forEach((reproductor) => {
  const boton = reproductor.querySelector(".play");
  const hecho = reproductor.querySelector(".hecho");
  const tiempo = reproductor.querySelector(".tiempo");
  const audio = reproductor.querySelector("audio");

  function pintar() {
    const total = audio.duration || Number(reproductor.dataset.segundos);
    const parte = Math.min(audio.currentTime / total, 1);
    hecho.style.clipPath = `inset(0 ${100 - parte * 100}% 0 0)`;
    const quedan = Math.ceil(total - audio.currentTime - 0.1);
    tiempo.textContent = `0:${String(Math.max(quedan, 0)).padStart(2, "0")}`;
    if (!audio.paused) requestAnimationFrame(pintar);
  }
  function estado() {
    const suena = !audio.paused;
    reproductor.classList.toggle("sonando", suena);
    boton.setAttribute("aria-label", suena ? boton.dataset.pausar : boton.dataset.escuchar);
    pintar();
  }
  boton.addEventListener("click", () => {
    if (!audio.paused) return audio.pause();
    audios.forEach((otro) => { if (otro !== audio) otro.pause(); });
    audio.play().catch(estado);
  });
  audio.addEventListener("play", estado);
  audio.addEventListener("pause", estado);
  audio.addEventListener("ended", () => { audio.currentTime = 0; estado(); });
});

// 3. Elegir sello. Con ratón o dedo, el sello se "pega"; con teclado cambia al instante.
const puesto = document.querySelector(".tarjeta .sello");
const opciones = document.querySelector(".opciones");
let conTeclado = false;
opciones.addEventListener("keydown", () => { conTeclado = true; });
opciones.addEventListener("pointerdown", () => { conTeclado = false; });
opciones.addEventListener("change", (e) => {
  puesto.src = e.target.parentElement.querySelector("img").src;
  puesto.getAnimations().forEach((a) => a.cancel());
  // Si se está viendo la foto, la postal vuelve al mensaje para enseñar el sello nuevo
  const postal = puesto.closest(".postal");
  if (!postal.classList.contains("girada")) return girar(postal);
  if (conTeclado) return;
  const desde = reducir.matches ? { opacity: 0 } : { opacity: 0, transform: "rotate(4deg) scale(1.12)" };
  puesto.animate([desde, {}], { duration: 200, easing: "cubic-bezier(0.23, 1, 0.32, 1)" });
});
