
const intro = document.getElementById("intro");
const content = document.getElementById("content");

window.addEventListener("load", () => {

    setTimeout(() => {
        intro.classList.add("hide");
        content.style.opacity = "1";
        document.body.style.overflow = "auto";
    }, 5200);

});
