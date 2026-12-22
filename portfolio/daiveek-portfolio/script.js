// Personal links and settings.
const CONFIG = {
  github: "https://github.com/DaiveekP89",
  discordUserId: "1313091726356906014",
  lanyardEndpoint: "https://api.lanyard.rest/v1/users/1313091726356906014",
  discordProfile: "https://discord.com/users/1313091726356906014",
  refreshInterval: 45000
};

// Mobile navigation
const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

menuButton.addEventListener("click", () => {
  const isOpen = navLinks.classList.toggle("open");
  menuButton.setAttribute("aria-expanded", String(isOpen));
});

navLinks.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    navLinks.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });
});

// Reveal sections as they enter the viewport.
const revealObserver = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      observer.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });

document.querySelectorAll(".reveal").forEach(element => revealObserver.observe(element));

// Discord presence via Lanyard.
// The same Discord avatar is used in BOTH the hero portrait and Discord card.
const discordStatus = document.getElementById("discord-status");
const discordDot = document.getElementById("discord-dot");
const avatarStatus = document.getElementById("discord-avatar-status");
const discordAvatar = document.getElementById("discord-avatar");
const mainAvatar = document.getElementById("main-avatar");
const discordName = document.getElementById("discord-name");
const discordActivity = document.getElementById("discord-activity");
const discordUpdated = document.getElementById("discord-updated");

const statusStyles = {
  online: { label: "ONLINE", color: "#43b581" },
  idle: { label: "IDLE", color: "#faa61a" },
  dnd: { label: "DO NOT DISTURB", color: "#f04747" },
  offline: { label: "OFFLINE", color: "#747474" }
};

function setDiscordUnavailable(message = "PRESENCE UNAVAILABLE") {
  discordStatus.textContent = "UNAVAILABLE";
  discordDot.style.background = "#747474";
  avatarStatus.style.background = "#747474";
  discordActivity.textContent = message;
  discordUpdated.textContent = "COULD NOT REFRESH";
}

function getAvatarUrl(user) {
  if (!user || !user.id || !user.avatar) return null;
  const extension = user.avatar.startsWith("a_") ? "gif" : "png";
  return `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${extension}?size=512`;
}

function describeActivity(data) {
  if (data.listening_to_spotify && data.spotify) {
    const track = data.spotify.song || "a track";
    const artist = data.spotify.artist ? ` by ${data.spotify.artist}` : "";
    return `Listening to ${track}${artist}`;
  }

  const activities = Array.isArray(data.activities) ? data.activities : [];
  const activity = activities.find(item => item.type !== 4 && item.name);
  if (activity) {
    if (activity.details) return `${activity.name} · ${activity.details}`;
    return `Playing ${activity.name}`;
  }
  return "Not showing an activity";
}

function renderDiscordPresence(data) {
  const user = data.discord_user || {};
  const currentStatus = statusStyles[data.discord_status] || statusStyles.offline;

  discordStatus.textContent = currentStatus.label;
  discordDot.style.background = currentStatus.color;
  avatarStatus.style.background = currentStatus.color;
  discordName.textContent = user.global_name || user.username || "Daiveek";
  discordActivity.textContent = describeActivity(data);

  const avatarUrl = getAvatarUrl(user);
  if (avatarUrl) {
    // Avatar hash changes when the Discord profile picture changes.
    discordAvatar.src = avatarUrl;
    mainAvatar.src = avatarUrl;
  }

  discordUpdated.textContent = `UPDATED ${new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  })}`;
}

async function fetchDiscordPresence() {
  try {
    const response = await fetch(CONFIG.lanyardEndpoint, { cache: "no-store" });
    if (!response.ok) throw new Error(`API responded with ${response.status}`);
    const result = await response.json();
    if (!result.success || !result.data) throw new Error("No presence data returned");
    renderDiscordPresence(result.data);
  } catch (error) {
    console.warn("Discord presence could not be loaded:", error);
    setDiscordUnavailable("Join the Lanyard server or try again later");
  }
}

// WebSocket gives faster presence changes than polling. REST refresh is kept
// as a fallback in case the live connection cannot be established.
let heartbeatTimer = null;
let reconnectTimer = null;
let discordSocket = null;

function connectDiscordLive() {
  try {
    discordSocket = new WebSocket("wss://api.lanyard.rest/socket");

    discordSocket.addEventListener("message", event => {
      let packet;
      try {
        packet = JSON.parse(event.data);
      } catch {
        return;
      }

      // Hello packet: start the required heartbeat and subscribe to this user.
      if (packet.op === 1 && packet.d?.heartbeat_interval) {
        clearInterval(heartbeatTimer);
        heartbeatTimer = setInterval(() => {
          if (discordSocket?.readyState === WebSocket.OPEN) {
            discordSocket.send(JSON.stringify({ op: 3 }));
          }
        }, packet.d.heartbeat_interval);

        discordSocket.send(JSON.stringify({
          op: 2,
          d: { subscribe_to_id: CONFIG.discordUserId }
        }));
      }

      // Initial state and subsequent presence updates.
      if (packet.op === 0 && packet.d) {
        if (packet.t === "INIT_STATE") {
          const userData = packet.d[CONFIG.discordUserId];
          if (userData) renderDiscordPresence(userData);
        } else if (packet.t === "PRESENCE_UPDATE") {
          renderDiscordPresence(packet.d);
        }
      }
    });

    discordSocket.addEventListener("close", () => {
      clearInterval(heartbeatTimer);
      clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(connectDiscordLive, 10000);
    });

    discordSocket.addEventListener("error", () => {
      discordSocket.close();
    });
  } catch (error) {
    console.warn("Discord live connection unavailable:", error);
  }
}

discordAvatar.addEventListener("error", () => {
  discordAvatar.src = "assets/profile-placeholder.svg";
});
mainAvatar.addEventListener("error", () => {
  mainAvatar.src = "assets/profile-placeholder.svg";
});

// Fetch immediately, then keep a REST fallback refresh and live WebSocket.
fetchDiscordPresence();
setInterval(fetchDiscordPresence, CONFIG.refreshInterval);
connectDiscordLive();
