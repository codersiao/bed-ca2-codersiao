document.addEventListener("DOMContentLoaded", function () {
  const signupForm = document.getElementById("signupForm");
  const warningCard = document.getElementById("warningCard");
  const warningText = document.getElementById("warningText");

  signupForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const username = document.getElementById("username").value;
    const email = document.getElementById("email").value;
    const password = document.getElementById("password").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    // Check password match
    if (password !== confirmPassword) {
      warningCard.classList.remove("d-none");
      warningText.innerText = "Passwords do not match";
      return;
    }

    warningCard.classList.add("d-none");

    const data = {
      username: username,
      email: email,
      password: password,
    };

    const callback = (responseStatus, responseData) => {
      console.log("responseStatus:", responseStatus);
      console.log("responseData:", responseData);

      // Success
      if (responseStatus === 200 || responseStatus === 201) {
        if (responseData && responseData.token) {
          localStorage.setItem("token", responseData.token);
          signupForm.reset();
          window.location.href = "profile.html";
          return;
        }
      }

      warningCard.classList.remove("d-none");
      
      if (responseStatus === 409) {
        warningText.innerText = "Username or email already exists. Please try different credentials.";
      } else {
        warningText.innerText = "Registration failed. Please try again.";
      }
    };

    fetchMethod(currentUrl + "/api/users/register", callback, "POST", data);
  });
});