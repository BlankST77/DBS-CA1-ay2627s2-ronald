document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const dialog = document.getElementById("deleteDialog");
  document.getElementById("deleteBtn").addEventListener("click", () => {
    dialog.returnValue = "cancel";
    dialog.showModal();
  });
});
