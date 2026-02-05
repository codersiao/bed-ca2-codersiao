document.addEventListener("DOMContentLoaded", function () {
  const token = localStorage.getItem("token");
  const currentUrl = window.currentUrl || window.location.origin;
  
  // Check if token exists
  if (!token) {
    window.location.href = "login.html";
    return;
  }

  console.log("Profile page loaded");

  // DOM Elements
  const profileUsername = document.getElementById("profileUsername");
  const profileEmail = document.getElementById("profileEmail");
  const profileRole = document.getElementById("profileRole");
  const profilePoints = document.getElementById("profilePoints");
  const profileBadges = document.getElementById("profileBadges");
  const profileChallenges = document.getElementById("profileChallenges");
  const profilePets = document.getElementById("profilePets");
  const profileCreated = document.getElementById("profileCreated");
  const avatarInitial = document.getElementById("avatarInitial");
  const recentBadges = document.getElementById("recentBadges");
  const logoutBtn = document.getElementById("logoutBtn");

  // Load user profile data
  loadUserProfile();

  function loadUserProfile() {
    // Get user info from /api/player/me
    fetchMethod(currentUrl + "/api/player/me", function (status, data) {
      console.log("Player/me response:", status, data);
      
      if (status === 200 && data) {
        // Set info from player/me endpoint
        profileUsername.textContent = data.username || "User";
        profileEmail.textContent = data.email || "user@example.com";
        profileRole.textContent = data.role || "user";
        avatarInitial.textContent = (data.username || "User").charAt(0).toUpperCase();
        
        if (data.created_on) {
          profileCreated.textContent = new Date(data.created_on).toLocaleDateString();
        } else {
          profileCreated.textContent = new Date().toLocaleDateString();
        }
        
        // Store username for navbar
        localStorage.setItem("username", data.username || "User");
      } else {
        // Fallback: Extract from token
        extractUserFromToken();
      }
      
      // Load other data
      loadUserData();
    }, "GET", null, token);
  }

  // Extract user info from token as fallback
  function extractUserFromToken() {
    try {
      const tokenParts = token.split('.');
      if (tokenParts.length === 3) {
        const payload = JSON.parse(atob(tokenParts[1]));
        console.log("User info from token:", payload);
        
        // Set basic info from token
        profileUsername.textContent = payload.username || "User";
        profileEmail.textContent = payload.email || "user@example.com";
        profileRole.textContent = payload.role || "user";
        avatarInitial.textContent = (payload.username || "User").charAt(0).toUpperCase();
        profileCreated.textContent = new Date().toLocaleDateString();
        
        // Store username for navbar
        localStorage.setItem("username", payload.username || "User");
      }
    } catch (e) {
      console.error("Error decoding token:", e);
      // Default values
      profileUsername.textContent = "User";
      profileEmail.textContent = "user@example.com";
      profileRole.textContent = "user";
      avatarInitial.textContent = "U";
      profileCreated.textContent = new Date().toLocaleDateString();
    }
  }

  // Set default values
  profilePoints.textContent = "0";
  profileBadges.textContent = "0";
  profileChallenges.textContent = "0";
  profilePets.textContent = "0";

  // Load other user data
  function loadUserData() {
    // Get points
    fetchMethod(currentUrl + "/api/player/points", function (status, data) {
      if (status === 200 && data && data.points !== undefined) {
        profilePoints.textContent = data.points;
      }
    }, "GET", null, token);

    // Get badges
    fetchMethod(currentUrl + "/api/badges/me", function (status, data) {
      if (status === 200) {
        let badgesArray = [];
        if (Array.isArray(data)) {
          badgesArray = data;
        } else if (data && data.badges && Array.isArray(data.badges)) {
          badgesArray = data.badges;
        }
        
        profileBadges.textContent = badgesArray.length;
        if (badgesArray.length > 0) {
          displayRecentBadges(badgesArray.slice(0, 3));
        }
      }
    }, "GET", null, token);

    // Get pets
    fetchMethod(currentUrl + "/api/pets/my", function (status, data) {
      if (status === 200) {
        let petsArray = [];
        if (Array.isArray(data)) {
          petsArray = data;
        } else if (data && data.pets && Array.isArray(data.pets)) {
          petsArray = data.pets;
        } else if (data && data.has_pet && data.pets && Array.isArray(data.pets)) {
          petsArray = data.pets;
        }
        
        profilePets.textContent = petsArray.length;
      }
    }, "GET", null, token);

    // Get challenges count
    fetchMethod(currentUrl + "/api/completions/me", function (status, data) {
      if (status === 200) {
        let completionsArray = [];
        if (Array.isArray(data)) {
          completionsArray = data;
        } else if (data && Array.isArray(data.completions)) {
          completionsArray = data.completions;
        }
        profileChallenges.textContent = completionsArray.length;
      }
    }, "GET", null, token);
  }

  function displayRecentBadges(badges) {
    if (!badges || badges.length === 0) {
      recentBadges.innerHTML = `
        <div class="col-12">
          <div class="alert alert-info">
            <p class="mb-0">Complete challenges to earn badges!</p>
          </div>
        </div>
      `;
      return;
    }

    recentBadges.innerHTML = "";
    badges.forEach(function(badge) {
      const col = document.createElement("div");
      col.className = "col-md-4 mb-3";
      
      col.innerHTML = `
        <div class="card h-100">
          <div class="card-body text-center">
            <div class="display-6 mb-2">🏆</div>
            <h6 class="card-title">${escapeHtml(badge.name || badge.badge_name || 'Badge')}</h6>
            <p class="card-text small text-muted">${escapeHtml(badge.description || '')}</p>
            <div class="badge bg-warning">+${badge.points_reward || 0} pts</div>
          </div>
        </div>
      `;
      
      recentBadges.appendChild(col);
    });
  }

  // Logout button
  if (logoutBtn) {
    logoutBtn.addEventListener("click", function () {
      if (confirm("Are you sure you want to logout?")) {
        localStorage.removeItem("token");
        localStorage.removeItem("username");
        window.location.href = "login.html";
      }
    });
  }

  function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
  }
});