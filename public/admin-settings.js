(() => {
  const form = document.querySelector("#admin-password-form");
  const status = document.querySelector("#admin-password-status");
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button");
    button.disabled = true;
    try {
      await museumApi("admin/password", Object.fromEntries(new FormData(form)));
      form.reset();
      location.replace("/admin?password=changed");
    } catch (error) {
      status.textContent = error.message;
      button.disabled = false;
    }
  });
})();
