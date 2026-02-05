document.addEventListener("DOMContentLoaded", function () {
  const loginForm = document.getElementById("loginForm");
  const warningCard = document.getElementById("warningCard");
  const warningText = document.getElementById("warningText");

  loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const password = document.getElementById("password").value;

    warningCard.classList.add("d-none");
    warningText.innerText = "";

    const data = { username, password };

    const callback = (responseStatus, responseData) => {
      console.log("login responseStatus:", responseStatus);
      console.log("login responseData:", responseData);

      // success
      if ((responseStatus === 200 || responseStatus === 201) && responseData && responseData.token) {
        localStorage.setItem("token", responseData.token);
        window.location.href = "profile.html";
        return;
      }

      warningCard.classList.remove("d-none");
      warningText.innerText = "Wrong username or password";
    };

    fetchMethod(currentUrl + "/api/users/login", callback, "POST", data);
  });
});