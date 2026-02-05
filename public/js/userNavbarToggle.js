document.addEventListener("DOMContentLoaded", function () {
  // Navbar buttons
  const loginButton = document.getElementById("loginButton");
  const registerButton = document.getElementById("registerButton");
  const profileButton = document.getElementById("profileButton");
  const logoutButton = document.getElementById("logoutButton");

  // Hero buttons (homepage only)
  const getStartedBtn = document.getElementById("getStartedBtn");
  const dashboardBtn = document.getElementById("dashboardBtn");

  // Check auth
  const token = localStorage.getItem("token");

  /* =======================
     ACTIVE NAV LINK
  ======================= */
  const currentPage =
    window.location.pathname.split("/").pop() || "index.html";

  // Remove active & bold from all nav links
  document.querySelectorAll(".navbar-nav .nav-link").forEach(link => {
    link.classList.remove("active", "fw-bold");
  });

  const navLinks = {
    "index.html": document.querySelector('a[href="index.html"]'),
    "wellnesschallenge.html": document.querySelector(
      'a[href="wellnesschallenge.html"]'
    ),
    "pets.html": document.querySelector('a[href="pets.html"]'),
    "shop.html": document.querySelector('a[href="shop.html"]'),
    "badges.html": document.querySelector('a[href="badges.html"]'),
    "profile.html": document.querySelector('a[href="profile.html"]'),
    "login.html": document.querySelector('a[href="login.html"]'),
    "register.html": document.querySelector('a[href="register.html"]')
  };

  if (navLinks[currentPage]) {
    navLinks[currentPage].classList.add("active", "fw-bold");
  }

  /* =======================
     AUTH VISIBILITY
  ======================= */
  if (token) {
    // Logged in
    loginButton?.classList.add("d-none");
    registerButton?.classList.add("d-none");
    profileButton?.classList.remove("d-none");
    logoutButton?.classList.remove("d-none");

    // Hero buttons
    getStartedBtn?.classList.add("d-none");
    dashboardBtn?.classList.remove("d-none");
  } else {
    // Logged out
    loginButton?.classList.remove("d-none");
    registerButton?.classList.remove("d-none");
    profileButton?.classList.add("d-none");
    logoutButton?.classList.add("d-none");

    // Hero buttons
    getStartedBtn?.classList.remove("d-none");
    dashboardBtn?.classList.add("d-none");
  }

  /* =======================
     CLEAR USER STORAGE FUNCTION
  ======================= */
  function clearAllUserData() {
    // Store keys to keep (if any)
    const keysToKeep = ["theme", "language", "settings"]; // Example: keep app settings
    
    // Get all keys
    const allKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      allKeys.push(localStorage.key(i));
    }
    
    // Remove user-specific keys
    allKeys.forEach(key => {
      const isUserData = 
        key === "token" ||
        key === "username" ||
        key === "currentUserId" ||
        key === "userRole" ||
        key.includes("user_") ||
        key.includes("challenge_") ||
        key.includes("cooldown") ||
        key.includes("completed") ||
        key.includes("pet_") ||
        key.includes("badge_");
      
      const shouldKeep = keysToKeep.includes(key);
      
      if (isUserData && !shouldKeep) {
        localStorage.removeItem(key);
      }
    });
    
    console.log("All user data cleared from localStorage");
  }

  /* =======================
     LOGOUT
  ======================= */
  logoutButton?.addEventListener("click", function (e) {
    e.preventDefault();

    if (confirm("Are you sure you want to logout? All your local data will be cleared.")) {
      // Clear ALL user data
      clearAllUserData();
      
      // Optional: Clear sessionStorage too
      sessionStorage.clear();
      
      // Redirect to home
      window.location.href = "index.html";
    }
  });
});