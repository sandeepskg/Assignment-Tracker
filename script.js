const button = document.querySelector("#demo-button");
const message = document.querySelector("#message");

button.addEventListener("click", () => {
  message.textContent = "Your demo app is working!";
  button.textContent = "Demo complete";
});
