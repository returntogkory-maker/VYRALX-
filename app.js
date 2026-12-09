
const $ = (selector) => document.querySelector(selector);

// =====================================
// 1. SUPABASE CONNECTION
// =====================================

const SUPABASE_URL = "https://icdntwwdcmbnwwbhoobr.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_YWkwmyygghzUAlNwVoacRw_YNVZeV4J";

let db = null;
let currentUser = null;
let activeUserId = null;
let tasks = [];
let countdownInterval = null;
let recoveryMode = false;
let youtubeTokenStoreAttempted = false;
if (window.supabase &&
    SUPABASE_PUBLISHABLE_KEY !== "PASTE_YOUR_PUBLISHABLE_KEY_HERE") {

  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY,
    {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
        flowType: "pkce"
      }
    }
  );
}

// =====================================
// VYRALX SECURE API HEALTH CHECK
// =====================================


async function verifyVxApiHealth() {
  if (!db || !currentUser) return false;

  try {
    const { data, error } = await db.functions.invoke(
      "vx-api-health",
      {
        body: {},
      }
    );

    if (error) {
      console.error(
        "VYRALX API Health Check Failed:",
        error.message || error
      );
      return false;
    }

    if (data?.ok === true && data?.authenticated === true) {
      console.info(
        "VYRALX API Authentication Verified."
      );
      return true;
    }

    console.error(
      "VYRALX API returned an unexpected response."
    );
    return false;

  } catch (error) {
    console.error("VYRALX API Connection Error.");
    return false;
  }
}




async function testVxYouTubeApi() {
  const status = document.getElementById("liveChannelStatus");

  const subscribers = document.getElementById("liveChannelSubscribers");
  const views = document.getElementById("liveChannelViews");
  const videos = document.getElementById("liveChannelVideos");

  if (!db || !currentUser) {
    if (status) status.textContent = "YouTube connection unavailable.";
    return { ok: false, error: "User session unavailable" };
  }

  if (status) status.textContent = "Syncing YouTube channel data...";

  try {
    const { data, error } = await db.functions.invoke(
      "vx-youtube-api",
      { body: {} }
    );

    if (error || data?.ok !== true) {
      const message = data?.error || error?.message || "Unknown error";

      if (status) status.textContent = "YouTube sync failed: " + message;

      return { ok: false, error: message };
    }

    const channel = data.channel || {};

const liveSubscribers = Number(channel.subscribers) || 0;

// Update 100K Mission
const missionCount = document.getElementById("missionSubscribers");
const missionProgress = document.getElementById("currentMissionProgress");

if (missionCount) {
  missionCount.textContent = liveSubscribers.toLocaleString("en-IN");
}

if (missionProgress) {
  const progress = Math.min((liveSubscribers / 100000) * 100, 100);
  missionProgress.style.width = progress + "%";
}

// Update 10 Million Ultimate Mission
const mainMissionCount = document.getElementById("mainMissionSubscribers");
const mainMissionProgress = document.getElementById("mainMissionProgress");

if (mainMissionCount) {
  mainMissionCount.textContent = liveSubscribers.toLocaleString("en-IN");
}

if (mainMissionProgress) {
  const progress = Math.min((liveSubscribers / 10000000) * 100, 100);
  mainMissionProgress.style.width = progress + "%";
}

// Update Command Centre Milestones
const milestone100Count = document.getElementById("milestone100Count");
const milestone100Progress = document.getElementById("milestone100Progress");

const milestone100kCount = document.getElementById("milestone100kCount");
const milestone100kProgress = document.getElementById("milestone100kProgress");

if (milestone100Count) {
  milestone100Count.textContent =
    liveSubscribers.toLocaleString("en-IN") + " / 100";
}

if (milestone100Progress) {
  const progress = Math.min((liveSubscribers / 100) * 100, 100);
  milestone100Progress.style.width = progress + "%";
}

if (milestone100kCount) {
  milestone100kCount.textContent =
    liveSubscribers.toLocaleString("en-IN") + " / 100,000";
}

if (milestone100kProgress) {
  const progress = Math.min((liveSubscribers / 100000) * 100, 100);
  milestone100kProgress.style.width = progress + "%";
}
      
    if (subscribers) {
      subscribers.textContent =
        Number(channel.subscribers).toLocaleString("en-IN");
    }

    if (views) {
      views.textContent =
        Number(channel.views).toLocaleString("en-IN");
    }

    if (videos) {
      videos.textContent =
        Number(channel.videos).toLocaleString("en-IN");
    }

    if (status) {
      status.textContent =
        "LIVE DATA CONNECTED · " +
        (channel.title || "YouTube channel");
    }

    console.info("VYRALX live channel data updated.");

    return { ok: true, channel };

  } catch (error) {
    if (status) {
      status.textContent = "Could not sync YouTube channel data.";
    }

    console.error("YouTube channel sync failed.");

    return {
      ok: false,
      error: "YouTube API request failed"
    };
  }
}

async function testVxYouTubeShortsAnalytics() {
  if (!db || !currentUser) {
    alert("VYRALX login session unavailable.");
    return;
  }

  const { data, error } = await db.functions.invoke(
    "vx-youtube-shorts-analytics",
    { body: {} }
  );

  if (error || data?.ok !== true) {
    alert(
      "Shorts Analytics test failed:\n" +
      (data?.error || error?.message || "Unknown error")
    );
    console.error("Shorts Analytics:", error || data);
    return;
  }

  alert(
    "Shorts Analytics test successful!\n" +
    "Records synced: " + data.synced
  );

  console.info("Shorts Analytics result:", data);
    console.log("Shorts Analytics full response:", data);
}



// =====================================
// 2. PAGE NAVIGATION
// =====================================

const pages = {
  overview: "Overview",
  shorts: "Shorts Intelligence",
  longform: "Long-form Intelligence",
  unified: "Unified Intelligence",
  mission: "Mission 100K",
    challenges: "Challenges",
  tasks: "Task Manager",
  achievements: "Achievements",
  reports: "Reports"
};

function go(page) {
  if (!pages[page]) return;

  document.querySelectorAll(".page").forEach(section => {
    section.classList.toggle(
      "active",
      section.id === `page-${page}`
    );
  });

  document.querySelectorAll("[data-page]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  const title = $("#pageTitle");
  if (title) title.textContent = pages[page];

  $(".sidebar")?.classList.remove("open");
}

document.querySelectorAll("[data-page]").forEach(button => {
  button.addEventListener("click", () => go(button.dataset.page));
});

document.addEventListener("click", event => {
  const target = event.target.closest("[data-goto]");
  if (target) go(target.dataset.goto);
});

$("#menuBtn")?.addEventListener("click", () => {
  $(".sidebar")?.classList.toggle("open");
});

// =====================================
// 3. SECURITY
// =====================================

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

// =====================================
// 4. LOGIN SCREEN
// =====================================

function createAuthScreen() {
  if ($("#vxAuthOverlay")) return;

  const overlay = document.createElement("div");
  overlay.id = "vxAuthOverlay";

  overlay.innerHTML = `
    <style>
      #vxAuthOverlay {
        position:fixed;
        inset:0;
        z-index:99999;
        background:rgba(5,7,18,.97);
        display:flex;
        align-items:center;
        justify-content:center;
        padding:20px;
        font-family:Arial,sans-serif;
      }

      #vxAuthOverlay .vx-auth-card {
        width:100%;
        max-width:390px;
        padding:30px 24px;
        border:1px solid rgba(151,110,255,.35);
        border-radius:18px;
        background:#111326;
        color:white;
        box-shadow:0 15px 60px rgba(0,0,0,.4);
      }

      #vxAuthOverlay .vx-auth-brand {
        font-size:28px;
        font-weight:900;
        letter-spacing:3px;
        color:#a98aff;
      }

      #vxAuthOverlay .vx-auth-subtitle {
        color:#a6a8bd;
        font-size:13px;
        margin:8px 0 26px;
      }

      #vxAuthOverlay label {
        display:block;
        font-size:12px;
        color:#c4c5d6;
        margin:15px 0 7px;
      }

      #vxAuthOverlay input {
        width:100%;
        box-sizing:border-box;
        padding:13px;
        border-radius:9px;
        border:1px solid #343650;
        background:#090b19;
        color:white;
        outline:none;
        font-size:14px;
      }

      #vxAuthOverlay button {
        width:100%;
        margin-top:18px;
        padding:14px;
        border:0;
        border-radius:9px;
        background:#8865ed;
        color:white;
        font-weight:800;
        cursor:pointer;
      }

      #vxAuthOverlay button:disabled {
        opacity:.6;
      }

      #vxForgotPassword {
        background:transparent !important;
        color:#b9a4ff !important;
        margin-top:8px !important;
      }

      #vxAuthMessage {
        margin-top:14px;
        min-height:18px;
        color:#ffb5b5;
        font-size:12px;
        line-height:1.5;
        overflow-wrap:anywhere;
      }

      #vxLogoutButton {
        position:fixed;
        z-index:1000;
        top:12px;
        right:12px;
        padding:9px 13px;
        border:1px solid #51466f;
        border-radius:8px;
        background:#17152a;
        color:white;
        font-size:12px;
        cursor:pointer;
      }
    </style>

    <div class="vx-auth-card">
      <div class="vx-auth-brand">VYRALX</div>

      <div class="vx-auth-subtitle">
        CREATOR COMMAND CENTRE · SECURE LOGIN
      </div>

      <form id="vxLoginForm">

        <label>EMAIL ADDRESS</label>
        <input
          id="vxEmail"
          type="email"
          autocomplete="username"
          placeholder="Enter your email"
          required
        >

        <label>PASSWORD</label>
        <input
          id="vxPassword"
          type="password"
          autocomplete="current-password"
          placeholder="Enter your password"
          required
        >

        <button id="vxLoginButton" type="submit">
          LOGIN TO VYRALX
        </button>

        <button id="vxForgotPassword" type="button">
          FORGOT PASSWORD?
        </button>

        <div id="vxAuthMessage" role="status"></div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  $("#vxLoginForm").addEventListener("submit", async event => {
    event.preventDefault();

    const email = $("#vxEmail").value.trim();
    const password = $("#vxPassword").value;
    const button = $("#vxLoginButton");
    const message = $("#vxAuthMessage");

    button.disabled = true;
    button.textContent = "SIGNING IN...";
    message.textContent = "";

    try {
      const { error } = await db.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
      button.textContent = "LOGIN TO VYRALX";
    }
  });

  $("#vxForgotPassword").addEventListener("click", async () => {
    const email = $("#vxEmail").value.trim();
    const message = $("#vxAuthMessage");
    const button = $("#vxForgotPassword");

    if (!email) {
      message.textContent = "Enter your email address first.";
      return;
    }

    button.disabled = true;
    button.textContent = "SENDING EMAIL...";
    message.textContent = "";

    try {
      const redirectTo =
        window.location.origin + window.location.pathname;

      const { error } = await db.auth.resetPasswordForEmail(
        email,
        { redirectTo }
      );

      if (error) throw error;

      message.style.color = "#9ce6b0";
      message.textContent =
        "If the account exists, a password reset email has been sent. Check your inbox.";

    } catch (error) {
      message.style.color = "#ffb5b5";
      message.textContent = error.message;

    } finally {
      button.disabled = false;
      button.textContent = "FORGOT PASSWORD?";
    }
  });
}

function showLogin() {
  $("#vxLogoutButton")?.remove();
  createAuthScreen();
}


function showWorkspace() {
  $("#vxAuthOverlay")?.remove();
  $("#vxRecoveryOverlay")?.remove();

  if ($("#vxLogoutButton")) return;

  // Google Connect Button
  const googleButton = document.createElement("button");
  googleButton.id = "vxGoogleConnectButton";
  googleButton.type = "button";
  googleButton.textContent = "CONNECT GOOGLE ACCOUNT";

  

googleButton.addEventListener("click", async () => {
  if (!currentUser || !db) {
    alert("Please log in first.");
    return;
  }

  googleButton.disabled = true;
  googleButton.textContent = "CONNECTING...";

  try {
    const { error } = await db.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: window.location.origin +
          window.location.pathname,
        scopes: "openid email profile https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly",
        queryParams: {
          access_type: "offline",
          prompt: "consent"
        }
      }
    });

    if (error) throw error;

  } catch (error) {
    alert("Google connection failed: " + error.message);
    googleButton.disabled = false;
    googleButton.textContent = "CONNECT GOOGLE ACCOUNT";
  }
});
    
    

  document.body.appendChild(googleButton);

  // Existing Logout Button
  const button = document.createElement("button");
  button.id = "vxLogoutButton";
  button.type = "button";
  button.textContent = "LOG OUT";

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "LOGGING OUT...";

    const { error } = await db.auth.signOut();

    if (error) {
      alert("Logout failed: " + error.message);
      button.disabled = false;
      button.textContent = "LOG OUT";
    }
  });

  document.body.appendChild(button);
}


// =====================================
// 5. TASK MANAGER
// =====================================

const defaultTasks = [
  { title: "Plan next YouTube Short", task_type: "Shorts" },
  { title: "Work on long-form video", task_type: "Long-form" },
  { title: "Review channel performance", task_type: "Channel" }
];

function renderTasks() {
  const completed = tasks.filter(task => task.is_completed).length;

  const count = $("#taskCount");

  if (count) {
    count.textContent = `${completed} / ${tasks.length} COMPLETE`;
  }

  const list = $("#taskList");

  if (list) {
    list.innerHTML = tasks.length
      ? tasks.map(task => `
        <div class="task-item">
          <input
            type="checkbox"
            data-task-check="${escapeHTML(task.id)}"
            ${task.is_completed ? "checked" : ""}
          >

          <span class="${task.is_completed ? "done" : ""}">
            ${escapeHTML(task.title)}
          </span>

          <small>${escapeHTML(task.task_type || "General")}</small>

          <button
            type="button"
            data-task-delete="${escapeHTML(task.id)}"
            aria-label="Delete task"
          >✕</button>
        </div>
      `).join("")
      : '<p class="no-tasks">No tasks yet. Add your first task above.</p>';
  }

  const preview = $("#overviewTasks");

  if (preview) {
    const pending = tasks
      .filter(task => !task.is_completed)
      .slice(0, 4);

    preview.innerHTML = pending.length
      ? pending.map(task => `
        <div class="task-preview">
          <input
            type="checkbox"
            data-task-check="${escapeHTML(task.id)}"
          >
          <span>${escapeHTML(task.title)}</span>
          <small>${escapeHTML(task.task_type || "General")}</small>
        </div>
      `).join("")
      : '<p class="no-tasks">All caught up. Great work!</p>';
  }
}

async function loadTasks() {
  if (!currentUser || !db) return;

  const { data, error } = await db
    .from("vx_tasks")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Task loading error:", error);
    alert("Could not load tasks: " + error.message);
    return;
  }

  tasks = data || [];

  if (tasks.length === 0) {
    const initialTasks = defaultTasks.map(task => ({
      ...task,
      user_id: currentUser.id
    }));

    const { data: inserted, error: insertError } = await db
      .from("vx_tasks")
      .insert(initialTasks)
      .select();

    if (insertError) {
      console.error("Default task creation error:", insertError);
    } else {
      tasks = inserted || [];
    }
  }

  renderTasks();
}

const taskForm = $("#taskForm");

if (taskForm) {
  taskForm.addEventListener("submit", async event => {
    event.preventDefault();

    if (!currentUser) {
      alert("Please log in first.");
      return;
    }

    const input = $("#taskInput");
    const type = $("#taskType");
    const title = input?.value.trim();

    if (!title) return;

    const submitButton = taskForm.querySelector(
      'button[type="submit"], button:not([type])'
    );

    if (submitButton) submitButton.disabled = true;

    const { data, error } = await db
      .from("vx_tasks")
      .insert({
        user_id: currentUser.id,
        title,
        task_type: type?.value || "General",
challenge_id: $("#taskChallenge")?.value || null,
is_completed: false
      })
      .select()
      .single();

    if (submitButton) submitButton.disabled = false;

    if (error) {
      alert("Could not save task: " + error.message);
      return;
    }

    tasks.unshift(data);
    input.value = "";
    renderTasks();
  });
}
// =====================================
// SHORTS INTELLIGENCE DASHBOARD
// =====================================

async function loadShortsIntelligence() {
  const summary = $("#shortsIntelligenceSummary");
  const history = $("#shortsPerformanceHistory");

  if (!currentUser || !db || !summary || !history) return;

  summary.innerHTML = "<p>Loading Shorts Intelligence...</p>";
  history.innerHTML = "";

  try {
    const { data, error } = await db
  .from("vx_analytics_snapshots")
  .select("video_title, video_id, views, likes, comments, average_view_duration, recorded_at")
  .eq("user_id", currentUser.id)
  .eq("content_type", "shorts")
  .eq("data_source", "youtube_api")
  .order("recorded_at", { ascending: false })
  .limit(200);

if (error) throw error;

const seenVideoIds = new Set();

const shorts = (data || []).filter((item) => {
  if (!item.video_id || seenVideoIds.has(item.video_id)) {
    return false;
  }

  seenVideoIds.add(item.video_id);
  return true;
});
if (!shorts.length) {
  summary.innerHTML = "<p>No Shorts analytics recorded yet. Sync your YouTube data first.</p>";
  history.innerHTML = "";
  return;
}


    const totalViews = shorts.reduce(
      (sum, item) => sum + Number(item.views || 0), 0
    );

    const totalLikes = shorts.reduce(
      (sum, item) => sum + Number(item.likes || 0), 0
    );

    const totalComments = shorts.reduce(
      (sum, item) => sum + Number(item.comments || 0), 0
    );

    const averageAVD = shorts.reduce(
      (sum, item) => sum + Number(item.average_view_duration || 0), 0
    ) / shorts.length;

    const engagementRate = totalViews > 0
      ? ((totalLikes + totalComments) / totalViews) * 100
      : 0;

    const rankedShorts = [...shorts].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    );

    const best = rankedShorts[0];
    const lowest = rankedShorts[rankedShorts.length - 1];

    summary.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-top:18px;">

        <div class="panel">
          <small>TOTAL VIEWS</small>
          <h2>${totalViews.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>TOTAL LIKES</small>
          <h2>${totalLikes.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>TOTAL COMMENTS</small>
          <h2>${totalComments.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>AVERAGE AVD</small>
          <h2>${averageAVD.toFixed(2)}s</h2>
        </div>

        <div class="panel">
          <small>ENGAGEMENT RATE</small>
          <h2>${engagementRate.toFixed(2)}%</h2>
        </div>

        <div class="panel">
          <small>SHORTS TRACKED</small>
          <h2>${shorts.length}</h2>
        </div>

      </div>

      <div class="panel" style="margin-top:14px;">
        <h3>Performance Leaders</h3>

        <p>
          <strong>Best-performing:</strong>
          ${escapeHTML(best.video_title)}
          — ${Number(best.views || 0).toLocaleString("en-IN")} views
        </p>

        <p>
          <strong>Lowest-performing:</strong>
          ${escapeHTML(lowest.video_title)}
          — ${Number(lowest.views || 0).toLocaleString("en-IN")} views
        </p>

        <small class="muted">
          Ranking is based on views among the latest ${shorts.length} saved records.
        </small>
      </div>
    `;

    history.innerHTML = `
      <h3 style="margin-top:24px;">Shorts Performance History</h3>

      ${shorts.slice(0, 10).map(item => `
        <div style="padding:14px 0;border-bottom:1px solid #343650;">

          <strong>${escapeHTML(item.video_title)}</strong>

          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px;">
            <small>Views<br><strong>${Number(item.views || 0).toLocaleString("en-IN")}</strong></small>
            <small>Likes<br><strong>${Number(item.likes || 0).toLocaleString("en-IN")}</strong></small>
            <small>Comments<br><strong>${Number(item.comments || 0).toLocaleString("en-IN")}</strong></small>
          </div>

          <small class="muted" style="display:block;margin-top:8px;">
            AVD: ${Number(item.average_view_duration || 0).toFixed(2)}s
            · ${new Date(item.recorded_at).toLocaleString("en-IN")}
          </small>

        </div>
      `).join("")}
    `;

  } catch (error) {
    console.error("Shorts Intelligence error:", error);
    summary.innerHTML = "<p>Could not load Shorts Intelligence.</p>";
  }
}
// =====================================
// LONG-FORM INTELLIGENCE DASHBOARD
// =====================================

async function loadLongformIntelligence() {
  const summary = $("#longformIntelligenceSummary");
  const history = $("#longformPerformanceHistory");

  if (!currentUser || !db || !summary || !history) return;

  summary.innerHTML = "<p>Loading Long-form Intelligence...</p>";
  history.innerHTML = "";

  try {
    const { data, error } = await db
      .from("vx_analytics_snapshots")
      .select(`
        video_title,
        video_id,
        views,
        likes,
        comments,
        watch_time_hours,
        average_view_duration,
        impressions,
        click_through_rate,
        recorded_at
      `)
      .eq("user_id", currentUser.id)
      .eq("content_type", "long_form")
      .order("recorded_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const videos = data || [];

    if (!videos.length) {
      summary.innerHTML =
        "<p>No Long-form analytics recorded yet. Add your first video above.</p>";
      history.innerHTML = "";
      return;
    }

    const totalViews = videos.reduce(
      (sum, item) => sum + Number(item.views || 0), 0
    );

    const totalLikes = videos.reduce(
      (sum, item) => sum + Number(item.likes || 0), 0
    );

    const totalComments = videos.reduce(
      (sum, item) => sum + Number(item.comments || 0), 0
    );

    const totalWatchTime = videos.reduce(
      (sum, item) => sum + Number(item.watch_time_hours || 0), 0
    );

    const totalImpressions = videos.reduce(
      (sum, item) => sum + Number(item.impressions || 0), 0
    );

    const averageAVD = videos.reduce(
      (sum, item) => sum + Number(item.average_view_duration || 0), 0
    ) / videos.length;
      
const avdWarnings = videos
  .filter(item =>
    Number(item.views || 0) > 0 &&
    Number(item.watch_time_hours || 0) > 0 &&
    Number(item.average_view_duration || 0) > 0
  )
  .map(item => {
    const calculatedAVD =
      (Number(item.watch_time_hours) * 3600) /
      Number(item.views);

    const enteredAVD =
      Number(item.average_view_duration);

    const difference = Math.abs(calculatedAVD - enteredAVD);

    return {
      title: item.video_title || "Untitled video",
      enteredAVD,
      calculatedAVD,
      difference
    };
  })
  .filter(item =>
    item.difference > Math.max(5, item.calculatedAVD * 0.20)
  );
      

    const averageCTR = videos.reduce(
      (sum, item) => sum + Number(item.click_through_rate || 0), 0
    ) / videos.length;

    const engagementRate = totalViews > 0
      ? ((totalLikes + totalComments) / totalViews) * 100
      : 0;

    const rankedVideos = [...videos].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    );

    const best = rankedVideos[0];
    const lowest = rankedVideos[rankedVideos.length - 1];

    summary.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-top:18px;">

        <div class="panel">
          <small>TOTAL VIEWS</small>
          <h2>${totalViews.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>TOTAL LIKES</small>
          <h2>${totalLikes.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>TOTAL COMMENTS</small>
          <h2>${totalComments.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>TOTAL WATCH TIME</small>
          <h2>${totalWatchTime.toFixed(2)}h</h2>
        </div>

        <div class="panel">
          <small>AVERAGE AVD</small>
          <h2>${averageAVD.toFixed(2)}s</h2>
        </div>

        <div class="panel">
          <small>AVERAGE CTR</small>
          <h2>${averageCTR.toFixed(2)}%</h2>
        </div>

        <div class="panel">
          <small>TOTAL IMPRESSIONS</small>
          <h2>${totalImpressions.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>ENGAGEMENT RATE</small>
          <h2>${engagementRate.toFixed(2)}%</h2>
        </div>

        <div class="panel">
          <small>VIDEOS TRACKED</small>
          <h2>${videos.length}</h2>
        </div>

      </div>

      ${avdWarnings.length ? `
        <div class="panel" style="margin-top:14px;border:1px solid #f59e0b;">
          <h3>⚠️ AVD Consistency Warning</h3>

          <p>
            Manually entered AVD and calculated AVD do not closely match.
            Please review the saved analytics values.
          </p>

          ${avdWarnings.map(item => `
            <div style="padding:12px 0;border-bottom:1px solid #343650;">
              <strong>${escapeHTML(item.title)}</strong>

              <p>
                Entered AVD:
                ${item.enteredAVD.toFixed(2)}s
              </p>

              <p>
                Calculated AVD:
                ${item.calculatedAVD.toFixed(2)}s
              </p>

              <small class="muted">
                Difference: ${item.difference.toFixed(2)}s
              </small>
            </div>
          `).join("")}

          <small class="muted">
            This is a consistency check, not an automatic correction.
            Differences may also occur when metrics use different reporting periods.
          </small>
        </div>
      ` : ""}
      
      <div class="panel" style="margin-top:14px;">
        <h3>Performance Leaders</h3>

        <p>
          <strong>Best-performing:</strong>
          ${escapeHTML(best.video_title)}
          — ${Number(best.views || 0).toLocaleString("en-IN")} views
        </p>

        <p>
          <strong>Lowest-performing:</strong>
          ${escapeHTML(lowest.video_title)}
          — ${Number(lowest.views || 0).toLocaleString("en-IN")} views
        </p>

        <small class="muted">
          Ranking is based on views among the latest ${videos.length} saved records.
        </small>
      </div>
    `;

    history.innerHTML = `
      <h3 style="margin-top:24px;">Long-form Performance History</h3>

      ${videos.slice(0, 10).map(item => `
        <div style="padding:14px 0;border-bottom:1px solid #343650;">

          <strong>${escapeHTML(item.video_title)}</strong>

          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;margin-top:10px;">

            <small>
              Views<br>
              <strong>${Number(item.views || 0).toLocaleString("en-IN")}</strong>
            </small>

            <small>
              Likes<br>
              <strong>${Number(item.likes || 0).toLocaleString("en-IN")}</strong>
            </small>

            <small>
              Comments<br>
              <strong>${Number(item.comments || 0).toLocaleString("en-IN")}</strong>
            </small>

            <small>
              Watch Time<br>
              <strong>${Number(item.watch_time_hours || 0).toFixed(2)}h</strong>
            </small>

            <small>
              CTR<br>
              <strong>${Number(item.click_through_rate || 0).toFixed(2)}%</strong>
            </small>

          </div>

          <small class="muted" style="display:block;margin-top:8px;">
            AVD: ${Number(item.average_view_duration || 0).toFixed(2)}s
            · ${new Date(item.recorded_at).toLocaleString("en-IN")}
          </small>

        </div>
      `).join("")}
    `;

  } catch (error) {
    console.error("Long-form Intelligence error:", error);
    summary.innerHTML = "<p>Could not load Long-form Intelligence.</p>";
  }
              }
// =====================================
// UNIFIED CHANNEL INTELLIGENCE
// =====================================

async function loadUnifiedIntelligence() {
  const summary = $("#unifiedIntelligenceSummary");
  const comparison = $("#unifiedFormatComparison");

  if (!currentUser || !db || !summary || !comparison) return;

  summary.innerHTML = "<p>Loading Unified Intelligence...</p>";
  comparison.innerHTML = "";

  try {
    const { data, error } = await db
      .from("vx_analytics_snapshots")
      .select(`
        video_title,
        content_type,
        views,
        likes,
        comments,
        average_view_duration,
        recorded_at
      `)
      .eq("user_id", currentUser.id)
      .in("content_type", ["shorts", "long_form"])
      .order("recorded_at", { ascending: false })
      .limit(200);

    if (error) throw error;

    const records = data || [];

    if (!records.length) {
      summary.innerHTML =
        "<p>No analytics recorded yet. Add Shorts or Long-form analytics first.</p>";
      comparison.innerHTML = "";
      return;
    }

    const shorts = records.filter(
      item => item.content_type === "shorts"
    );

    const longform = records.filter(
      item => item.content_type === "long_form"
    );

    const getTotal = (items, field) =>
      items.reduce(
        (sum, item) => sum + Number(item[field] || 0), 0
      );

    const totalViews = getTotal(records, "views");
    const totalLikes = getTotal(records, "likes");
    const totalComments = getTotal(records, "comments");

    const engagementRate = totalViews > 0
      ? ((totalLikes + totalComments) / totalViews) * 100
      : 0;

    const averageAVD = records.reduce(
      (sum, item) => sum + Number(item.average_view_duration || 0), 0
    ) / records.length;

    const bestShort = [...shorts].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    )[0];

    const bestLongform = [...longform].sort(
      (a, b) => Number(b.views || 0) - Number(a.views || 0)
    )[0];

    summary.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:12px;margin-top:18px;">

        <div class="panel">
          <small>COMBINED VIEWS</small>
          <h2>${totalViews.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>COMBINED LIKES</small>
          <h2>${totalLikes.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>COMBINED COMMENTS</small>
          <h2>${totalComments.toLocaleString("en-IN")}</h2>
        </div>

        <div class="panel">
          <small>ENGAGEMENT RATE</small>
          <h2>${engagementRate.toFixed(2)}%</h2>
        </div>

        <div class="panel">
          <small>AVERAGE AVD</small>
          <h2>${averageAVD.toFixed(2)}s</h2>
        </div>

        <div class="panel">
          <small>ANALYTICS RECORDS</small>
          <h2>${records.length}</h2>
        </div>

      </div>

      <div class="panel" style="margin-top:14px;">
        <h3>Performance Leaders</h3>

        ${
          bestShort
            ? `<p><strong>Top Short:</strong> ${escapeHTML(bestShort.video_title)} — ${Number(bestShort.views || 0).toLocaleString("en-IN")} views</p>`
            : "<p>No Shorts records available yet.</p>"
        }

        ${
          bestLongform
            ? `<p><strong>Top Long-form:</strong> ${escapeHTML(bestLongform.video_title)} — ${Number(bestLongform.views || 0).toLocaleString("en-IN")} views</p>`
            : "<p>No Long-form records available yet.</p>"
        }
      </div>
    `;

    const shortsViews = getTotal(shorts, "views");
    const longformViews = getTotal(longform, "views");

    const shortsEngagement = shortsViews > 0
      ? ((getTotal(shorts, "likes") + getTotal(shorts, "comments")) / shortsViews) * 100
      : 0;

    const longformEngagement = longformViews > 0
      ? ((getTotal(longform, "likes") + getTotal(longform, "comments")) / longformViews) * 100
      : 0;

    comparison.innerHTML = `
      <div class="panel" style="margin-top:14px;">
        <h3>Shorts vs Long-form</h3>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:16px;">

          <div>
            <h4>SHORTS</h4>
            <p><strong>${shortsViews.toLocaleString("en-IN")}</strong> views</p>
            <p>${shorts.length} analytics records</p>
            <p>${shortsEngagement.toFixed(2)}% engagement</p>
          </div>

          <div>
            <h4>LONG-FORM</h4>
            <p><strong>${longformViews.toLocaleString("en-IN")}</strong> views</p>
            <p>${longform.length} analytics records</p>
            <p>${longformEngagement.toFixed(2)}% engagement</p>
          </div>

        </div>

        <small class="muted">
          Comparison uses saved analytics records. Different video formats
          should be evaluated separately for retention and performance.
        </small>
      </div>
    `;

  } catch (error) {
    console.error("Unified Intelligence error:", error);
    summary.innerHTML =
      "<p>Could not load Unified Intelligence.</p>";
  }
}

// =====================================
// PHASE 5 - STEP 5
// UNIFIED CHANNEL AI RECOMMENDATIONS
// =====================================

let currentUnifiedAIRecommendations = [];

function generateUnifiedAIRecommendations(analytics) {
  const records = (analytics || []).filter(video =>
    ["shorts", "long_form"].includes(video.content_type) &&
    Number(video.views) > 0
  );

  const groups = {
    shorts: records.filter(video =>
      video.content_type === "shorts"
    ),
    long_form: records.filter(video =>
      video.content_type === "long_form"
    )
  };

  function median(values) {
    const sorted = values
      .filter(value => Number.isFinite(value))
      .sort((a, b) => a - b);

    if (!sorted.length) return null;

    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  const recommendations = [];
  let eligibleFormats = 0;

  Object.entries(groups).forEach(([format, videos]) => {
    if (videos.length < 3) return;

    eligibleFormats++;

    const medianViews = median(
      videos.map(video => Number(video.views || 0))
    );

    const medianEngagement = median(
      videos.map(video => {
        const views = Number(video.views || 0);

        return (
          Number(video.likes || 0) +
          Number(video.comments || 0)
        ) / views;
      })
    );

    const avdVideos = videos.filter(video =>
      Number(video.average_view_duration || 0) > 0
    );

    const medianAVD = median(
      avdVideos.map(video =>
        Number(video.average_view_duration)
      )
    );

    const ctrVideos = videos.filter(video =>
      Number(video.impressions || 0) > 0 &&
      Number(video.click_through_rate || 0) > 0
    );

    const medianCTR = median(
      ctrVideos.map(video =>
        Number(video.click_through_rate)
      )
    );

    const confidence = Math.min(
      0.85,
      0.45 + videos.length * 0.05
    );

    videos.forEach(video => {
      const title = video.video_title || "Untitled video";

      const identity =
        video.video_id || video.video_title || "untitled";

      const views = Number(video.views || 0);
      const avd = Number(video.average_view_duration || 0);
      const impressions = Number(video.impressions || 0);
      const ctr = Number(video.click_through_rate || 0);

      const engagement =
        (
          Number(video.likes || 0) +
          Number(video.comments || 0)
        ) / views;

      const formatLabel =
        format === "shorts" ? "Shorts" : "Long-form";

      if (views < medianViews * 0.5) {
        recommendations.push({
          key: `unified_${format}_${identity}_reach`,
          format,
          videoTitle: title,
          videoId: video.video_id || null,
          title: `${formatLabel}: investigate below-median reach`,
          priority: "high",
          explanation:
            `"${title}" has less than half the median views of the tracked ${formatLabel} videos. This does not establish the cause.`,
          action:
            "Review topic, upload age, opening, distribution and traffic sources. Compare with similar videos in the same format.",
          confidence,
          canSave: true
        });
      }

      if (engagement < medianEngagement * 0.65) {
        recommendations.push({
          key: `unified_${format}_${identity}_engagement`,
          format,
          videoTitle: title,
          videoId: video.video_id || null,
          title: `${formatLabel}: investigate audience engagement`,
          priority: "medium",
          explanation:
            `"${title}" has lower like-and-comment engagement per view than the median of tracked ${formatLabel} videos.`,
          action:
            "Review the story, payoff and ending. Compare it with stronger videos of the same format.",
          confidence,
          canSave: true
        });
      }

      if (
        medianAVD !== null &&
        avd > 0 &&
        avd < medianAVD * 0.65
      ) {
        recommendations.push({
          key: `unified_${format}_${identity}_avd`,
          format,
          videoTitle: title,
          videoId: video.video_id || null,
          title: `${formatLabel}: investigate average view duration`,
          priority: "high",
          explanation:
            `"${title}" has AVD below the median of tracked ${formatLabel} videos with valid AVD data.`,
          action:
            "Review pacing, opening and story progression. Use the actual retention graph when available.",
          confidence,
          canSave: true
        });
      }

      if (
        format === "long_form" &&
        medianCTR !== null &&
        impressions > 0 &&
        ctr > 0 &&
        ctr < medianCTR * 0.65
      ) {
        recommendations.push({
          key: `unified_${format}_${identity}_ctr`,
          format,
          videoTitle: title,
          videoId: video.video_id || null,
          title: "Long-form: investigate title and thumbnail",
          priority: "high",
          explanation:
            `"${title}" has CTR below the median of tracked Long-form videos with valid impression data.`,
          action:
            "Review title and thumbnail performance by traffic source before changing the packaging.",
          confidence,
          canSave: true
        });
      }

      if (avd <= 0) {
        recommendations.push({
          key: `unified_${format}_${identity}_missing_avd`,
          format,
          videoTitle: title,
          videoId: video.video_id || null,
          title: `${formatLabel}: complete missing AVD data`,
          priority: "medium",
          explanation:
            `"${title}" has no valid average view duration recorded.`,
          action:
            "Add the actual AVD before making retention decisions.",
          confidence: 1,
          canSave: true
        });
      }
    });
  });

  if (eligibleFormats === 0) {
    return [{
      key: "unified_insufficient_data",
      title: "Build format-specific channel history",
      priority: "medium",
      explanation:
        "At least 3 Shorts or 3 Long-form videos with recorded views are needed to build a basic format-specific comparison.",
      action:
        "Continue recording actual analytics. VYRALX will compare each format against its own channel history.",
      confidence: 0.4,
      canSave: false
    }];
  }

  if (!recommendations.length) {
    recommendations.push({
      key: "unified_maintain_testing",
      title: "Continue monitoring both formats",
      priority: "low",
      explanation:
        "No major weakness was identified in the available format-specific comparisons.",
      action:
        "Continue testing stories and packaging. Monitor future Shorts and Long-form results separately.",
      confidence: 0.5,
      canSave: true
    });
  }

  return recommendations.slice(0, 10);
}


// =====================================
// LOAD + DISPLAY UNIFIED CHANNEL AI
// =====================================

async function loadUnifiedAIRecommendations() {
  const container = $("#unifiedAIRecommendations");

  if (!currentUser || !db || !container) return;

  container.innerHTML =
    "<p>Loading Unified Channel AI Recommendations...</p>";

  if (!container.dataset.bound) {
    container.dataset.bound = "true";

    container.addEventListener("click", async event => {
      const button = event.target.closest(
        "[data-unified-ai-save]"
      );

      if (!button) return;

      const index = Number(button.dataset.unifiedAiSave);

      const recommendation =
        currentUnifiedAIRecommendations[index];

      if (!recommendation || !recommendation.canSave) return;

      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const { data: existing, error: checkError } = await db
          .from("vx_ai_recommendations")
          .select("id, recommendation_data")
          .eq("user_id", currentUser.id)
          .eq("recommendation_type", "strategy")
          .eq("status", "pending")
          .limit(100);

        if (checkError) throw checkError;

        const duplicate = (existing || []).some(item =>
          item.recommendation_data?.dedupe_key ===
          recommendation.key
        );

        if (duplicate) {
          alert("This recommendation is already saved.");
          await loadUnifiedAIRecommendations();
          return;
        }

        await saveAIRecommendation({
          type: "strategy",

          inputData: {
            format: "unified",
            video_format: recommendation.format || null,
            video_title: recommendation.videoTitle || null,
            video_id: recommendation.videoId || null
          },

          recommendationData: {
            format: "unified",
            video_format: recommendation.format || null,
            dedupe_key: recommendation.key,
            title: recommendation.title,
            priority: recommendation.priority,
            action: recommendation.action
          },

          explanation: recommendation.explanation,

          confidence: recommendation.confidence
        });

        alert("Unified recommendation saved successfully!");

        await loadUnifiedAIRecommendations();

      } catch (error) {
        console.error("Unified AI save error:", error);

        alert(
          "Could not save recommendation: " + error.message
        );

        button.disabled = false;
        button.textContent = "Save Recommendation";
      }
    });
  }

  try {
    const analytics = await getLatestAnalyticsForAI();

    currentUnifiedAIRecommendations =
      generateUnifiedAIRecommendations(analytics);

    const { data: saved, error } = await db
      .from("vx_ai_recommendations")
      .select(`
        id,
        recommendation_data,
        explanation,
        confidence,
        status,
        created_at
      `)
      .eq("user_id", currentUser.id)
      .eq("recommendation_type", "strategy")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const savedUnified = (saved || []).filter(item =>
      item.recommendation_data?.format === "unified"
    );

    const savedKeys = new Set(
      savedUnified.map(item =>
        item.recommendation_data?.dedupe_key
      )
    );

    const pending = currentUnifiedAIRecommendations.filter(item =>
      item.canSave && !savedKeys.has(item.key)
    );

    const shortsCount = analytics.filter(item =>
      item.content_type === "shorts"
    ).length;

    const longformCount = analytics.filter(item =>
      item.content_type === "long_form"
    ).length;

    container.innerHTML = `
      <div class="panel" style="margin-top:18px;">

        <h3>⚡ Unified Channel AI Intelligence</h3>

        <p class="muted">
          Cross-format channel overview with separate historical
          comparisons for Shorts and Long-form. Raw format metrics
          are not treated as directly interchangeable.
        </p>

        <button type="button" id="refreshUnifiedAI">
          Refresh Recommendations
        </button>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px;margin-top:14px;">

          <div>
            <small class="muted">SHORTS ANALYSED</small>
            <h3>${shortsCount}</h3>
          </div>

          <div>
            <small class="muted">LONG-FORM ANALYSED</small>
            <h3>${longformCount}</h3>
          </div>

        </div>

        <h3 style="margin-top:20px;">New Recommendations</h3>

        ${
          pending.length
            ? pending.map(item => {
                const index =
                  currentUnifiedAIRecommendations.indexOf(item);

                return `
                  <div style="padding:14px 0;border-bottom:1px solid #343650;">

                    <strong>${escapeHTML(item.title)}</strong>

                    <p>
                      <small>
                        Priority: ${escapeHTML(item.priority)}
                      </small>
                    </p>

                    ${
                      item.videoTitle
                        ? `<p>${escapeHTML(item.videoTitle)}</p>`
                        : ""
                    }

                    <p>${escapeHTML(item.explanation)}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(item.action)}
                    </p>

                    <p class="muted">
                      Confidence: ${(item.confidence * 100).toFixed(0)}%
                    </p>

                    <button type="button"
                      data-unified-ai-save="${index}">
                      Save Recommendation
                    </button>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                ${
                  shortsCount < 3 && longformCount < 3
                    ? "More actual video analytics are needed for format-specific comparisons."
                    : "No new recommendations available right now."
                }
              </p>
            `
        }

        <h3 style="margin-top:22px;">Saved Recommendations</h3>

        ${
          savedUnified.length
            ? savedUnified.map(item => {
                const data = item.recommendation_data || {};

                return `
                  <div style="padding:12px 0;border-bottom:1px solid #343650;">

                    <strong>
                      ${escapeHTML(data.title || "Saved recommendation")}
                    </strong>

                    <p>${escapeHTML(item.explanation || "")}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(data.action || "Review this recommendation.")}
                    </p>

                    <small class="muted">
                      Confidence:
                      ${(Number(item.confidence || 0) * 100).toFixed(0)}%
                      · Saved:
                      ${
                        item.created_at
                          ? new Date(item.created_at).toLocaleDateString("en-IN")
                          : "Date unavailable"
                      }
                    </small>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                No Unified recommendations saved yet.
              </p>
            `
        }

      </div>
    `;

    const refreshButton = $("#refreshUnifiedAI");

    if (refreshButton) {
      refreshButton.addEventListener("click", () => {
        loadUnifiedAIRecommendations();
      });
    }

  } catch (error) {
    console.error("Unified AI Recommendations error:", error);

    container.innerHTML = `
      <div class="panel">
        <h3>Unified AI temporarily unavailable</h3>
        <p>Could not load recommendations.</p>
        <small class="muted">
          ${escapeHTML(error.message)}
        </small>
        <button type="button" id="retryUnifiedAI">
          Try Again
        </button>
      </div>
    `;

    const retryButton = $("#retryUnifiedAI");

    if (retryButton) {
      retryButton.addEventListener("click", () => {
        loadUnifiedAIRecommendations();
      });
    }
  }
            }
                          
// =====================================
// PERFORMANCE TRENDS & COMPARISONS
// =====================================

async function loadPerformanceTrends() {
  const container = $("#performanceTrendsDashboard");

  if (!currentUser || !db || !container) return;

  container.innerHTML = "<p>Loading Performance Trends...</p>";

  try {
    const { data, error } = await db
      .from("vx_analytics_snapshots")
      .select(`
        video_title,
        content_type,
        views,
        likes,
        comments,
        recorded_at
      `)
      .eq("user_id", currentUser.id)
      .in("content_type", ["shorts", "long_form"])
      .order("recorded_at", { ascending: false })
      .limit(200);

    if (error) throw error;

    const records = data || [];

    if (!records.length) {
      container.innerHTML =
        "<p>No performance data available yet.</p>";
      return;
    }

    // Group records by recorded date
    const dailyData = {};

    records.forEach(item => {
      if (!item.recorded_at) return;

      const date = item.recorded_at.slice(0, 10);

      if (!dailyData[date]) {
        dailyData[date] = {
          views: 0,
          likes: 0,
          records: 0
        };
      }

      dailyData[date].views += Number(item.views || 0);
      dailyData[date].likes += Number(item.likes || 0);
      dailyData[date].records += 1;
    });

    const dates = Object.keys(dailyData)
      .sort()
      .slice(-7);

    const maxViews = Math.max(
      1,
      ...dates.map(date => dailyData[date].views)
    );

    const maxLikes = Math.max(
      1,
      ...dates.map(date => dailyData[date].likes)
    );

    const shorts = records.filter(
      item => item.content_type === "shorts"
    );

    const longform = records.filter(
      item => item.content_type === "long_form"
    );

    const getViews = items => items.reduce(
      (sum, item) => sum + Number(item.views || 0), 0
    );

    const shortsViews = getViews(shorts);
    const longformViews = getViews(longform);

    const totalFormatViews = shortsViews + longformViews;

    const shortsShare = totalFormatViews > 0
      ? (shortsViews / totalFormatViews) * 100
      : 0;

    const longformShare = totalFormatViews > 0
      ? (longformViews / totalFormatViews) * 100
      : 0;

    const renderBars = (field, maximum, suffix) => {
      return dates.map(date => {
        const value = dailyData[date][field];
        const width = (value / maximum) * 100;

        return `
          <div style="margin:14px 0;">

            <div style="display:flex;justify-content:space-between;gap:10px;margin-bottom:6px;">
              <small>${new Date(date + "T12:00:00").toLocaleDateString("en-IN")}</small>
              <strong>${value.toLocaleString("en-IN")}${suffix}</strong>
            </div>

            <div style="height:9px;background:#25283a;border-radius:20px;overflow:hidden;">
              <div style="height:100%;width:${width}%;background:#8b7cff;border-radius:20px;"></div>
            </div>

          </div>
        `;
      }).join("");
    };

    container.innerHTML = `
      <div class="panel" style="margin-top:18px;">

        <h3>Daily Recorded Views Trend</h3>

        ${renderBars("views", maxViews, "")}

        <small class="muted">
          Based on up to seven recent dates containing saved analytics.
        </small>

      </div>

      <div class="panel" style="margin-top:14px;">

        <h3>Daily Recorded Likes Trend</h3>

        ${renderBars("likes", maxLikes, "")}

      </div>

      <div class="panel" style="margin-top:14px;">

        <h3>Format Performance Comparison</h3>

        <p>
          <strong>Shorts:</strong>
          ${shortsViews.toLocaleString("en-IN")} views
          (${shortsShare.toFixed(2)}%)
        </p>

        <div style="height:10px;background:#25283a;border-radius:20px;overflow:hidden;">
          <div style="height:100%;width:${shortsShare}%;background:#8b7cff;"></div>
        </div>

        <p style="margin-top:18px;">
          <strong>Long-form:</strong>
          ${longformViews.toLocaleString("en-IN")} views
          (${longformShare.toFixed(2)}%)
        </p>

        <div style="height:10px;background:#25283a;border-radius:20px;overflow:hidden;">
          <div style="height:100%;width:${longformShare}%;background:#38bdf8;"></div>
        </div>

      </div>

      <div class="panel" style="margin-top:14px;">

        <h3>Recent Analytics Records</h3>

        ${records.slice(0, 10).map(item => `
          <div style="padding:12px 0;border-bottom:1px solid #343650;">

            <strong>${escapeHTML(item.video_title)}</strong>

            <div style="display:flex;flex-wrap:wrap;gap:14px;margin-top:7px;">

              <small>
                ${item.content_type === "shorts" ? "Shorts" : "Long-form"}
              </small>

              <small>
                ${Number(item.views || 0).toLocaleString("en-IN")} views
              </small>

              <small>
                ${Number(item.likes || 0).toLocaleString("en-IN")} likes
              </small>

              <small>
                ${Number(item.comments || 0).toLocaleString("en-IN")} comments
              </small>

            </div>

          </div>
        `).join("")}

      </div>

      <p class="muted" style="margin-top:12px;">
        These charts show saved snapshot values, not daily view gains.
        Repeated snapshots can count the same video's cumulative views more than once.
      </p>
    `;

  } catch (error) {
    console.error("Performance Trends error:", error);

    container.innerHTML =
      "<p>Could not load Performance Trends.</p>";
  }
}

// =====================================
// PHASE 5 - AI RECOMMENDATION ENGINE
// STEP 2: FOUNDATION
// =====================================

// Get latest analytics snapshot per video
async function getLatestAnalyticsForAI() {
  if (!currentUser || !db) {
    throw new Error("User session or database unavailable.");
  }

  const { data, error } = await db
    .from("vx_analytics_snapshots")
    .select(`
      video_id,
      video_title,
      content_type,
      views,
      likes,
      comments,
      watch_time_hours,
      average_view_duration,
      impressions,
      click_through_rate,
      recorded_at
    `)
    .eq("user_id", currentUser.id)
    .in("content_type", ["shorts", "long_form"])
    .order("recorded_at", { ascending: false })
    .limit(200);

  if (error) throw error;

  const records = data || [];
  const latestVideos = new Map();

  records.forEach(item => {
    const videoKey = [
      item.content_type,
      item.video_id || item.video_title || "untitled"
    ].join("_");

    if (!latestVideos.has(videoKey)) {
      latestVideos.set(videoKey, item);
    }
  });

  return Array.from(latestVideos.values());
}


// Save a recommendation to Supabase
async function saveAIRecommendation({
  type,
  inputData,
  recommendationData,
  explanation,
  confidence
}) {
  if (!currentUser || !db) {
    throw new Error("Please log in first.");
  }

  const allowedTypes = [
    "target",
    "deadline",
    "strategy"
  ];

  if (!allowedTypes.includes(type)) {
    throw new Error("Invalid recommendation type.");
  }

  const safeConfidence = Number(confidence);

  if (
    !Number.isFinite(safeConfidence) ||
    safeConfidence < 0 ||
    safeConfidence > 1
  ) {
    throw new Error("Confidence must be between 0 and 1.");
  }

  const { data, error } = await db
    .from("vx_ai_recommendations")
    .insert({
      user_id: currentUser.id,
      recommendation_type: type,
      input_data: inputData || {},
      recommendation_data: recommendationData || {},
      explanation: explanation || null,
      confidence: safeConfidence,
      status: "pending"
    })
    .select()
    .single();

  if (error) throw error;

  return data;
}

// =====================================
// PHASE 5 - STEP 3
// SHORTS AI RECOMMENDATIONS
// =====================================

let currentShortsAIRecommendations = [];

function generateShortsAIRecommendations(analytics) {
  const shorts = (analytics || []).filter(video =>
    video.content_type === "shorts" &&
    Number(video.views) > 0
  );

  if (shorts.length < 3) {
    return [{
      key: "shorts_insufficient_data",
      title: "Build a reliable performance baseline",
      priority: "medium",
      explanation:
        "At least 3 Shorts with recorded views are needed for a basic comparison.",
      action:
        "Continue recording actual Shorts analytics before making performance decisions.",
      confidence: 0.4,
      canSave: false
    }];
  }

  const sortedViews = shorts
    .map(video => Number(video.views || 0))
    .sort((a, b) => a - b);

  const middle = Math.floor(sortedViews.length / 2);

  const medianViews = sortedViews.length % 2
    ? sortedViews[middle]
    : (sortedViews[middle - 1] + sortedViews[middle]) / 2;

  const engagementRates = shorts.map(video => {
    const views = Number(video.views || 0);
    return (
      (Number(video.likes || 0) +
       Number(video.comments || 0)) / views
    );
  });

  const averageEngagement =
    engagementRates.reduce((sum, value) => sum + value, 0) /
    engagementRates.length;

  const confidence = Math.min(
    0.85,
    0.45 + shorts.length * 0.05
  );

  const recommendations = [];

  shorts.forEach(video => {
    const views = Number(video.views || 0);
    const likes = Number(video.likes || 0);
    const comments = Number(video.comments || 0);
    const avd = Number(video.average_view_duration || 0);

    const engagement = (likes + comments) / views;

    const identity = video.video_id ||
      video.video_title ||
      "untitled";

    const title = video.video_title || "Untitled Short";

    if (views < medianViews * 0.5) {
      recommendations.push({
        key: `${identity}_views_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate below-median reach",
        priority: "high",
        explanation:
          `"${title}" has less than half the median views of the Shorts currently tracked. This does not prove the content or hook is weak.`,
        action:
          "Review its topic, opening hook, upload age and distribution. Compare it with similar Shorts.",
        confidence,
        canSave: true
      });
    }

    if (engagement < averageEngagement * 0.65) {
      recommendations.push({
        key: `${identity}_engagement_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate audience engagement",
        priority: "medium",
        explanation:
          `"${title}" has lower like-and-comment engagement per view than the current Shorts average.`,
        action:
          "Review whether the story, payoff and ending give viewers a reason to react.",
        confidence,
        canSave: true
      });
    }

    if (avd <= 0) {
      recommendations.push({
        key: `${identity}_avd_missing`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Complete missing AVD data",
        priority: "medium",
        explanation:
          `"${title}" has no valid average view duration recorded.`,
        action:
          "Add its actual average view duration before making retention decisions.",
        confidence: 1,
        canSave: true
      });
    }
  });

  if (!recommendations.length) {
    recommendations.push({
      key: "shorts_maintain_testing",
      title: "Continue testing and monitoring",
      priority: "low",
      explanation:
        "No major weakness was identified using the currently available metrics.",
      action:
        "Keep testing different story openings and monitor how future Shorts perform.",
      confidence: 0.5,
      canSave: true
    });
  }

  return recommendations.slice(0, 10);
}


// =====================================
// LOAD + DISPLAY SHORTS AI
// =====================================

async function loadShortsAIRecommendations() {
  const container = $("#shortsAIRecommendations");

  if (!currentUser || !db || !container) return;

  container.innerHTML =
    "<p>Loading Shorts AI Recommendations...</p>";

  if (!container.dataset.bound) {
    container.dataset.bound = "true";

    container.addEventListener("click", async event => {
      const button = event.target.closest(
        "[data-short-ai-save]"
      );

      if (!button) return;

      const index = Number(button.dataset.shortAiSave);
      const recommendation =
        currentShortsAIRecommendations[index];

      if (!recommendation || !recommendation.canSave) return;

      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const { data: existing, error: checkError } = await db
          .from("vx_ai_recommendations")
          .select("id, recommendation_data")
          .eq("user_id", currentUser.id)
          .eq("recommendation_type", "strategy")
          .eq("status", "pending")
          .limit(100);

        if (checkError) throw checkError;

        const duplicate = (existing || []).some(item =>
          item.recommendation_data?.dedupe_key ===
          recommendation.key
        );

        if (duplicate) {
          alert("This recommendation is already saved.");
          await loadShortsAIRecommendations();
          return;
        }

        await saveAIRecommendation({
          type: "strategy",

          inputData: {
            format: "shorts",
            video_title: recommendation.videoTitle || null,
            video_id: recommendation.videoId || null
          },

          recommendationData: {
            format: "shorts",
            dedupe_key: recommendation.key,
            title: recommendation.title,
            priority: recommendation.priority,
            action: recommendation.action
          },

          explanation: recommendation.explanation,

          confidence: recommendation.confidence
        });

        alert("Shorts recommendation saved successfully!");

        await loadShortsAIRecommendations();

      } catch (error) {
        console.error("Shorts AI save error:", error);

        alert(
          "Could not save recommendation: " + error.message
        );

        button.disabled = false;
        button.textContent = "Save Recommendation";
      }
    });
  }

  try {
    const analytics = await getLatestAnalyticsForAI();

    const shorts = analytics.filter(video =>
      video.content_type === "shorts"
    );

    currentShortsAIRecommendations =
      generateShortsAIRecommendations(shorts);

    const { data: saved, error } = await db
      .from("vx_ai_recommendations")
      .select(`
        id,
        recommendation_data,
        explanation,
        confidence,
        status,
        created_at
      `)
      .eq("user_id", currentUser.id)
      .eq("recommendation_type", "strategy")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const savedShorts = (saved || []).filter(item =>
      item.recommendation_data?.format === "shorts"
    );

    const savedKeys = new Set(
      savedShorts.map(item =>
        item.recommendation_data?.dedupe_key
      )
    );

    const pending = currentShortsAIRecommendations
      .filter(item =>
        item.canSave && !savedKeys.has(item.key)
      );

    container.innerHTML = `
      <div class="panel" style="margin-top:18px;">

        <h3>⚡ Shorts AI Intelligence</h3>

        <p class="muted">
          Rule-based recommendations from your latest saved Shorts analytics.
          These are investigation suggestions, not guaranteed explanations.
        </p>

        <button type="button"
          id="refreshShortsAI">
          Refresh Recommendations
        </button>

        <p class="muted" style="margin-top:10px;">
          Shorts analysed: ${shorts.length}
        </p>

        <h3 style="margin-top:20px;">
          New Recommendations
        </h3>

        ${
          pending.length
            ? pending.map(item => {
                const index =
                  currentShortsAIRecommendations.indexOf(item);

                return `
                  <div style="padding:14px 0;border-bottom:1px solid #343650;">

                    <strong>${escapeHTML(item.title)}</strong>

                    <p>
                      <small>
                        Priority: ${escapeHTML(item.priority)}
                      </small>
                    </p>

                    ${
                      item.videoTitle
                        ? `<p>${escapeHTML(item.videoTitle)}</p>`
                        : ""
                    }

                    <p>${escapeHTML(item.explanation)}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(item.action)}
                    </p>

                    <p class="muted">
                      Confidence: ${(item.confidence * 100).toFixed(0)}%
                    </p>

                    <button type="button"
                      data-short-ai-save="${index}">
                      Save Recommendation
                    </button>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                ${
                  shorts.length < 3
                    ? "More Shorts analytics are needed for meaningful comparisons."
                    : "No new recommendations available right now."
                }
              </p>
            `
        }

        <h3 style="margin-top:22px;">
          Saved Recommendations
        </h3>

        ${
          savedShorts.length
            ? savedShorts.map(item => {
                const data = item.recommendation_data || {};

                return `
                  <div style="padding:12px 0;border-bottom:1px solid #343650;">

                    <strong>
                      ${escapeHTML(data.title || "Saved recommendation")}
                    </strong>

                    <p>${escapeHTML(item.explanation || "")}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(data.action || "Review this recommendation.")}
                    </p>

                    <small class="muted">
                      Confidence:
                      ${(Number(item.confidence || 0) * 100).toFixed(0)}%
                      · Saved:
                      ${new Date(item.created_at).toLocaleDateString("en-IN")}
                    </small>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                No Shorts recommendations saved yet.
              </p>
            `
        }

      </div>
    `;

    const refreshButton = $("#refreshShortsAI");

    if (refreshButton) {
      refreshButton.addEventListener("click", () => {
        loadShortsAIRecommendations();
      });
    }

  } catch (error) {
    console.error("Shorts AI Recommendations error:", error);

    container.innerHTML = `
      <div class="panel">
        <h3>Shorts AI temporarily unavailable</h3>
        <p>Could not load recommendations.</p>
        <small class="muted">
          ${escapeHTML(error.message)}
        </small>
        <button type="button" id="retryShortsAI">
          Try Again
        </button>
      </div>
    `;

    const retryButton = $("#retryShortsAI");

    if (retryButton) {
      retryButton.addEventListener("click", () => {
        loadShortsAIRecommendations();
      });
    }
  }
          }

// =====================================
// PHASE 5 - STEP 4
// LONG-FORM AI RECOMMENDATIONS
// =====================================

let currentLongformAIRecommendations = [];

function generateLongformAIRecommendations(analytics) {
  const videos = (analytics || []).filter(video =>
    video.content_type === "long_form" &&
    Number(video.views) > 0
  );

  if (videos.length < 3) {
    return [{
      key: "longform_insufficient_data",
      title: "Build a reliable Long-form baseline",
      priority: "medium",
      explanation:
        "At least 3 Long-form videos with recorded views are needed for a basic comparison.",
      action:
        "Continue recording actual Long-form analytics before making performance decisions.",
      confidence: 0.4,
      canSave: false
    }];
  }

  function median(values) {
    const sorted = values
      .filter(value => Number.isFinite(value))
      .sort((a, b) => a - b);

    if (!sorted.length) return null;

    const middle = Math.floor(sorted.length / 2);

    return sorted.length % 2
      ? sorted[middle]
      : (sorted[middle - 1] + sorted[middle]) / 2;
  }

  const medianViews = median(
    videos.map(video => Number(video.views || 0))
  );

  const ctrVideos = videos.filter(video =>
    Number(video.impressions || 0) > 0 &&
    Number(video.click_through_rate || 0) > 0
  );

  const avdVideos = videos.filter(video =>
    Number(video.average_view_duration || 0) > 0
  );

  const engagementVideos = videos.filter(video => {
    const views = Number(video.views || 0);
    return views > 0;
  });

  const medianCTR = median(
    ctrVideos.map(video =>
      Number(video.click_through_rate)
    )
  );

  const medianAVD = median(
    avdVideos.map(video =>
      Number(video.average_view_duration)
    )
  );

  const medianEngagement = median(
    engagementVideos.map(video => {
      const views = Number(video.views || 0);
      const reactions =
        Number(video.likes || 0) +
        Number(video.comments || 0);

      return reactions / views;
    })
  );

  const confidence = Math.min(
    0.85,
    0.45 + videos.length * 0.05
  );

  const recommendations = [];

  videos.forEach(video => {
    const title = video.video_title || "Untitled video";

    const identity =
      video.video_id || video.video_title || "untitled";

    const views = Number(video.views || 0);
    const impressions = Number(video.impressions || 0);
    const ctr = Number(video.click_through_rate || 0);
    const avd = Number(video.average_view_duration || 0);

    const engagement =
      (Number(video.likes || 0) +
       Number(video.comments || 0)) / views;

    if (views < medianViews * 0.5) {
      recommendations.push({
        key: `${identity}_views_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate below-median reach",
        priority: "high",
        explanation:
          `"${title}" has less than half the median views of the Long-form videos currently tracked. This alone does not identify the cause.`,
        action:
          "Review impressions, traffic sources, topic demand and upload age before changing the video.",
        confidence,
        canSave: true
      });
    }

    if (
      medianCTR !== null &&
      impressions > 0 &&
      ctr > 0 &&
      ctr < medianCTR * 0.65
    ) {
      recommendations.push({
        key: `${identity}_ctr_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate title and thumbnail packaging",
        priority: "high",
        explanation:
          `"${title}" has a CTR substantially below the median of the tracked Long-form videos with valid impression data.`,
        action:
          "Compare its title and thumbnail with stronger videos. Check CTR by traffic source before making changes.",
        confidence,
        canSave: true
      });
    }

    if (
      medianAVD !== null &&
      avd > 0 &&
      avd < medianAVD * 0.65
    ) {
      recommendations.push({
        key: `${identity}_avd_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate audience watch duration",
        priority: "high",
        explanation:
          `"${title}" has an AVD substantially below the median of tracked Long-form videos with valid AVD data.`,
        action:
          "Review the opening, pacing, story progression and payoff. Use the actual audience retention graph when available.",
        confidence,
        canSave: true
      });
    }

    if (
      medianEngagement !== null &&
      engagement < medianEngagement * 0.65
    ) {
      recommendations.push({
        key: `${identity}_engagement_review`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Investigate audience engagement",
        priority: "medium",
        explanation:
          `"${title}" has lower like-and-comment engagement per view than the median of the tracked Long-form videos.`,
        action:
          "Review whether the story, emotional payoff and ending give viewers a natural reason to react.",
        confidence,
        canSave: true
      });
    }

    if (avd <= 0) {
      recommendations.push({
        key: `${identity}_avd_missing`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Complete missing AVD data",
        priority: "medium",
        explanation:
          `"${title}" has no valid average view duration recorded.`,
        action:
          "Add the actual average view duration before making retention decisions.",
        confidence: 1,
        canSave: true
      });
    }

    if (impressions <= 0 || ctr <= 0) {
      recommendations.push({
        key: `${identity}_ctr_missing`,
        videoTitle: title,
        videoId: video.video_id || null,
        title: "Complete missing discovery data",
        priority: "medium",
        explanation:
          `"${title}" is missing valid impressions or CTR data.`,
        action:
          "Record actual impressions and click-through rate to assess video packaging.",
        confidence: 1,
        canSave: true
      });
    }
  });

  if (!recommendations.length) {
    recommendations.push({
      key: "longform_maintain_testing",
      title: "Continue monitoring performance",
      priority: "low",
      explanation:
        "No major weakness was identified using the currently available metrics.",
      action:
        "Continue testing storytelling and packaging while monitoring future results.",
      confidence: 0.5,
      canSave: true
    });
  }

  return recommendations.slice(0, 10);
}


// =====================================
// LOAD + DISPLAY LONG-FORM AI
// =====================================

async function loadLongformAIRecommendations() {
  const container = $("#longformAIRecommendations");

  if (!currentUser || !db || !container) return;

  container.innerHTML =
    "<p>Loading Long-form AI Recommendations...</p>";

  if (!container.dataset.bound) {
    container.dataset.bound = "true";

    container.addEventListener("click", async event => {
      const button = event.target.closest(
        "[data-long-ai-save]"
      );

      if (!button) return;

      const index = Number(button.dataset.longAiSave);

      const recommendation =
        currentLongformAIRecommendations[index];

      if (!recommendation || !recommendation.canSave) return;

      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const { data: existing, error: checkError } = await db
          .from("vx_ai_recommendations")
          .select("id, recommendation_data")
          .eq("user_id", currentUser.id)
          .eq("recommendation_type", "strategy")
          .eq("status", "pending")
          .limit(100);

        if (checkError) throw checkError;

        const duplicate = (existing || []).some(item =>
          item.recommendation_data?.dedupe_key ===
          recommendation.key
        );

        if (duplicate) {
          alert("This recommendation is already saved.");
          await loadLongformAIRecommendations();
          return;
        }

        await saveAIRecommendation({
          type: "strategy",

          inputData: {
            format: "long_form",
            video_title: recommendation.videoTitle || null,
            video_id: recommendation.videoId || null
          },

          recommendationData: {
            format: "long_form",
            dedupe_key: recommendation.key,
            title: recommendation.title,
            priority: recommendation.priority,
            action: recommendation.action
          },

          explanation: recommendation.explanation,

          confidence: recommendation.confidence
        });

        alert("Long-form recommendation saved successfully!");

        await loadLongformAIRecommendations();

      } catch (error) {
        console.error("Long-form AI save error:", error);

        alert(
          "Could not save recommendation: " + error.message
        );

        button.disabled = false;
        button.textContent = "Save Recommendation";
      }
    });
  }

  try {
    const analytics = await getLatestAnalyticsForAI();

    const videos = analytics.filter(video =>
      video.content_type === "long_form"
    );

    currentLongformAIRecommendations =
      generateLongformAIRecommendations(videos);

    const { data: saved, error } = await db
      .from("vx_ai_recommendations")
      .select(`
        id,
        recommendation_data,
        explanation,
        confidence,
        status,
        created_at
      `)
      .eq("user_id", currentUser.id)
      .eq("recommendation_type", "strategy")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const savedLongform = (saved || []).filter(item =>
      item.recommendation_data?.format === "long_form"
    );

    const savedKeys = new Set(
      savedLongform.map(item =>
        item.recommendation_data?.dedupe_key
      )
    );

    const pending = currentLongformAIRecommendations.filter(item =>
      item.canSave && !savedKeys.has(item.key)
    );

    container.innerHTML = `
      <div class="panel" style="margin-top:18px;">

        <h3>⚡ Long-form AI Intelligence</h3>

        <p class="muted">
          Rule-based recommendations from your latest saved Long-form analytics.
          These are investigation suggestions, not guaranteed explanations.
        </p>

        <button type="button" id="refreshLongformAI">
          Refresh Recommendations
        </button>

        <p class="muted" style="margin-top:10px;">
          Long-form videos analysed: ${videos.length}
        </p>

        <h3 style="margin-top:20px;">New Recommendations</h3>

        ${
          pending.length
            ? pending.map(item => {
                const index =
                  currentLongformAIRecommendations.indexOf(item);

                return `
                  <div style="padding:14px 0;border-bottom:1px solid #343650;">

                    <strong>${escapeHTML(item.title)}</strong>

                    <p>
                      <small>
                        Priority: ${escapeHTML(item.priority)}
                      </small>
                    </p>

                    ${
                      item.videoTitle
                        ? `<p>${escapeHTML(item.videoTitle)}</p>`
                        : ""
                    }

                    <p>${escapeHTML(item.explanation)}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(item.action)}
                    </p>

                    <p class="muted">
                      Confidence: ${(item.confidence * 100).toFixed(0)}%
                    </p>

                    <button type="button"
                      data-long-ai-save="${index}">
                      Save Recommendation
                    </button>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                ${
                  videos.length < 3
                    ? "More Long-form analytics are needed for meaningful comparisons."
                    : "No new recommendations available right now."
                }
              </p>
            `
        }

        <h3 style="margin-top:22px;">Saved Recommendations</h3>

        ${
          savedLongform.length
            ? savedLongform.map(item => {
                const data = item.recommendation_data || {};

                return `
                  <div style="padding:12px 0;border-bottom:1px solid #343650;">

                    <strong>
                      ${escapeHTML(data.title || "Saved recommendation")}
                    </strong>

                    <p>${escapeHTML(item.explanation || "")}</p>

                    <p>
                      <strong>Next action:</strong>
                      ${escapeHTML(data.action || "Review this recommendation.")}
                    </p>

                    <small class="muted">
                      Confidence:
                      ${(Number(item.confidence || 0) * 100).toFixed(0)}%
                      · Saved:
                      ${item.created_at
                        ? new Date(item.created_at).toLocaleDateString("en-IN")
                        : "Date unavailable"}
                    </small>

                  </div>
                `;
              }).join("")
            : `
              <p class="muted">
                No Long-form recommendations saved yet.
              </p>
            `
        }

      </div>
    `;

    const refreshButton = $("#refreshLongformAI");

    if (refreshButton) {
      refreshButton.addEventListener("click", () => {
        loadLongformAIRecommendations();
      });
    }

  } catch (error) {
    console.error("Long-form AI Recommendations error:", error);

    container.innerHTML = `
      <div class="panel">
        <h3>Long-form AI temporarily unavailable</h3>
        <p>Could not load recommendations.</p>
        <small class="muted">
          ${escapeHTML(error.message)}
        </small>
        <button type="button" id="retryLongformAI">
          Try Again
        </button>
      </div>
    `;

    const retryButton = $("#retryLongformAI");

    if (retryButton) {
      retryButton.addEventListener("click", () => {
        loadLongformAIRecommendations();
      });
    }
  }
          }
        
// =====================================
// ANALYTICS FORM - SUPABASE SAVE
// =====================================


async function saveAnalyticsForm(event, contentType, fields) {
  event.preventDefault();

  if (!currentUser || !db) {
    alert("Please log in first.");
    return;
  }

  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');

  if (button) button.disabled = true;

  const payload = {
    user_id: currentUser.id,
    content_type: contentType,
    video_title: $(fields.title).value.trim(),
    video_id: $(fields.videoId).value.trim() || null,
    views: Number($(fields.views).value || 0),
    likes: Number($(fields.likes).value || 0),
    comments: Number($(fields.comments).value || 0),
    watch_time_hours: Number(
      fields.watchTime ? $(fields.watchTime).value || 0 : 0
    ),
    average_view_duration: Number($(fields.avd).value || 0),
    impressions: Number(
      fields.impressions ? $(fields.impressions).value || 0 : 0
    ),
    click_through_rate: Number(
      fields.ctr ? $(fields.ctr).value || 0 : 0
    )
  };

  try {
    const { error } = await db
      .from("vx_analytics_snapshots")
      .insert(payload);

    if (error) {
      alert("Could not save analytics: " + error.message);
      return;
    }

    if (contentType === "shorts") {
      await loadShortsIntelligence();
      await loadShortsAIRecommendations();
    }

    if (contentType === "long_form") {
  await loadLongformIntelligence();
  await loadLongformAIRecommendations();
    }
    await loadUnifiedIntelligence();
await loadUnifiedAIRecommendations();
    form.reset();

    alert("Analytics saved successfully!");

  } catch (error) {
    console.error("Analytics save error:", error);

    alert("Something went wrong: " + error.message);

  } finally {
    if (button) button.disabled = false;
  }
}



// SHORTS ANALYTICS

const shortAnalyticsForm = $("#shortAnalyticsForm");

if (shortAnalyticsForm) {
  shortAnalyticsForm.addEventListener("submit", event => {
    saveAnalyticsForm(event, "shorts", {
      title: "#shortVideoTitle",
      videoId: "#shortVideoId",
      views: "#shortViews",
      likes: "#shortLikes",
      comments: "#shortComments",
      avd: "#shortAVD"
    });
  });
}


// LONG-FORM ANALYTICS

const longAnalyticsForm = $("#longAnalyticsForm");

if (longAnalyticsForm) {
  longAnalyticsForm.addEventListener("submit", event => {
    saveAnalyticsForm(event, "long_form", {
      title: "#longVideoTitle",
      videoId: "#longVideoId",
      views: "#longViews",
      likes: "#longLikes",
      comments: "#longComments",
      watchTime: "#longWatchTime",
      avd: "#longAVD",
      impressions: "#longImpressions",
      ctr: "#longCTR"
    });
  });
}
// =====================================
// SUBSCRIBER GROWTH ANALYTICS
// =====================================

async function loadSubscriberGrowth() {
  const summary = $("#subscriberGrowthSummary");
  const history = $("#subscriberHistory");

  if (!currentUser || !db || !summary || !history) return;

  summary.innerHTML = "<p>Loading subscriber analytics...</p>";
  history.innerHTML = "";

  try {
    const { data, error } = await db
      .from("vx_subscriber_snapshots")
      .select("subscriber_count, source, recorded_at")
      .eq("user_id", currentUser.id)
      .order("recorded_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    const snapshots = data || [];

    if (!snapshots.length) {
      summary.innerHTML = "<p>No subscriber snapshots recorded yet.</p>";
      history.innerHTML = "";
      return;
    }

    const latest = snapshots[0];
    const latestDate = new Date(latest.recorded_at);

    function calculateGrowth(days) {
      const cutoff = latestDate.getTime() - days * 24 * 60 * 60 * 1000;

      const previous = snapshots.find(snapshot =>
        new Date(snapshot.recorded_at).getTime() <= cutoff
      );

      if (!previous) return "Need more history";

      const difference =
        Number(latest.subscriber_count) -
        Number(previous.subscriber_count);

      return `${difference > 0 ? "+" : ""}${difference}`;
    }

    summary.innerHTML = `
      <div style="margin-top:20px;padding:16px;border:1px solid #51466f;border-radius:12px;">
        <small>CURRENT SUBSCRIBERS</small>
        <h2>${Number(latest.subscriber_count).toLocaleString("en-IN")}</h2>
        <small>Latest recorded snapshot</small>
      </div>

      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;margin-top:12px;">
        <div class="panel">
          <small>24-HOUR GROWTH</small>
          <h3>${calculateGrowth(1)}</h3>
        </div>

        <div class="panel">
          <small>7-DAY GROWTH</small>
          <h3>${calculateGrowth(7)}</h3>
        </div>

        <div class="panel">
          <small>30-DAY GROWTH</small>
          <h3>${calculateGrowth(30)}</h3>
        </div>
      </div>

      <small style="display:block;margin-top:10px;color:#a6a8bd;">
        Growth is calculated against the latest snapshot at least 24 hours, 7 days or 30 days older.
      </small>
    `;

    history.innerHTML = `
      <h3 style="margin-top:24px;">Subscriber History</h3>

      ${snapshots.slice(0, 10).map(snapshot => `
        <div style="display:flex;justify-content:space-between;gap:12px;padding:12px 0;border-bottom:1px solid #343650;">
          <div>
            <strong>${Number(snapshot.subscriber_count).toLocaleString("en-IN")}</strong>
            <small style="display:block;color:#a6a8bd;">
              ${escapeHTML(snapshot.source || "manual")}
            </small>
          </div>

          <small style="text-align:right;color:#a6a8bd;">
            ${new Date(snapshot.recorded_at).toLocaleString("en-IN")}
          </small>
        </div>
      `).join("")}
    `;

  } catch (error) {
    console.error("Subscriber analytics error:", error);
    summary.innerHTML = "<p>Could not load subscriber analytics.</p>";
  }
}
// =====================================
// SUBSCRIBER SNAPSHOT - SUPABASE SAVE
// =====================================

const subscriberSnapshotForm = $("#subscriberSnapshotForm");

if (subscriberSnapshotForm) {
  subscriberSnapshotForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!currentUser || !db) {
      alert("Please log in first.");
      return;
    }

    const button = subscriberSnapshotForm.querySelector('button[type="submit"]');
    const subscriberCount = Number($("#subscriberCount").value);

    if (!Number.isInteger(subscriberCount) || subscriberCount < 0) {
      alert("Enter a valid subscriber count.");
      return;
    }

    button.disabled = true;

    try {
      const { error } = await db
        .from("vx_subscriber_snapshots")
        .insert({
          user_id: currentUser.id,
          subscriber_count: subscriberCount,
          source: "manual"
        });

      if (error) {
        alert("Could not save snapshot: " + error.message);
        return;
      }

      subscriberSnapshotForm.reset();

await loadSubscriberGrowth();

alert("Subscriber snapshot saved successfully!");
    } catch (error) {
      alert("Something went wrong: " + error.message);

    } finally {
      button.disabled = false;
    }
  });
}
document.addEventListener("change", async event => {
  const checkbox = event.target.closest("[data-task-check]");
  if (!checkbox || !currentUser) return;

  const id = checkbox.dataset.taskCheck;
  const isCompleted = checkbox.checked;
  const task = tasks.find(item => item.id === id);

  if (!task) return;

  checkbox.disabled = true;

  const { error } = await db
    .from("vx_tasks")
    .update({ is_completed: isCompleted })
    .eq("id", id)
    .eq("user_id", currentUser.id);

  checkbox.disabled = false;

  if (error) {
    alert("Could not update task: " + error.message);
    checkbox.checked = !isCompleted;
    return;
  }

  task.is_completed = isCompleted;

  // UPDATE LINKED CHALLENGE PROGRESS
  if (task.challenge_id) {
    const challenge = challenges.find(
      item => item.id === task.challenge_id
    );

    if (
      challenge &&
      challenge.tracking_mode === "task_linked" &&
      ["active", "completed"].includes(challenge.status)
    ) {
      const completedTasks = tasks.filter(
        item =>
          item.challenge_id === challenge.id &&
          item.is_completed
      ).length;

      const newStatus =
        completedTasks >= Number(challenge.target_value)
          ? "completed"
          : "active";

      const { error: progressError } = await db
        .from("vx_challenges")
        .update({
          achieved_value: completedTasks,
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq("id", challenge.id)
        .eq("user_id", currentUser.id);

      if (progressError) {
        console.error("Linked challenge progress error:", progressError);
        alert("Task saved, but challenge progress could not update.");
      } else {
        await loadChallenges();
      }
    }
  }

  renderTasks();
});
document.addEventListener("click", async event => {
  const deleteButton = event.target.closest("[data-task-delete]");

  if (!deleteButton || !currentUser) return;

  const id = deleteButton.dataset.taskDelete;

  if (!confirm("Delete this task?")) return;

  deleteButton.disabled = true;

  const { error } = await db
    .from("vx_tasks")
    .delete()
    .eq("id", id)
    .eq("user_id", currentUser.id);

  if (error) {
    alert("Could not delete task: " + error.message);
    deleteButton.disabled = false;
    return;
  }

  tasks = tasks.filter(task => task.id !== id);
  renderTasks();
});

// =====================================
// 6. PASSWORD RECOVERY
// =====================================

function createRecoveryScreen() {
  $("#vxAuthOverlay")?.remove();
  $("#vxRecoveryOverlay")?.remove();

  const overlay = document.createElement("div");
  overlay.id = "vxRecoveryOverlay";

  overlay.innerHTML = `
    <div style="
      position:fixed;
      inset:0;
      z-index:100000;
      background:#080a18;
      display:flex;
      align-items:center;
      justify-content:center;
      padding:20px;
      font-family:Arial;
    ">
      <form id="vxRecoveryForm" style="
        width:100%;
        max-width:390px;
        padding:28px;
        background:#111326;
        border:1px solid #51466f;
        border-radius:16px;
        color:white;
      ">
        <h2 style="color:#a98aff">VYRALX</h2>
        <h3>Reset Password</h3>

        <label>NEW PASSWORD</label>
        <input
          id="vxNewPassword"
          type="password"
          minlength="8"
          autocomplete="new-password"
          required
          style="width:100%;box-sizing:border-box;padding:13px;margin:10px 0;background:#090b19;color:white"
        >

        <label>CONFIRM PASSWORD</label>
        <input
          id="vxConfirmPassword"
          type="password"
          minlength="8"
          autocomplete="new-password"
          required
          style="width:100%;box-sizing:border-box;padding:13px;margin:10px 0;background:#090b19;color:white"
        >

        <button
          id="vxRecoveryButton"
          type="submit"
          style="width:100%;padding:14px;margin-top:15px;background:#8865ed;color:white;border:0;border-radius:8px"
        >
          UPDATE PASSWORD
        </button>

        <p id="vxRecoveryMessage" role="status"></p>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);

  $("#vxRecoveryForm").addEventListener("submit", async event => {
    event.preventDefault();

    const password = $("#vxNewPassword").value;
    const confirm = $("#vxConfirmPassword").value;
    const message = $("#vxRecoveryMessage");
    const button = $("#vxRecoveryButton");

    if (password !== confirm) {
      message.textContent = "Passwords do not match.";
      return;
    }

    if (password.length < 8) {
      message.textContent = "Use at least 8 characters.";
      return;
    }

    button.disabled = true;
    button.textContent = "UPDATING...";
    message.textContent = "";

    try {
      const { data: sessionData, error: sessionError } =
        await db.auth.getSession();

      if (sessionError) throw sessionError;

      if (!sessionData.session) {
        throw new Error(
          "Recovery session is missing. Request a fresh password reset email."
        );
      }

      const { data, error } = await db.auth.updateUser({
        password
      });

      if (error) throw error;

      currentUser = data.user || sessionData.session.user;
      activeUserId = currentUser.id;
      recoveryMode = false;

      overlay.remove();

      history.replaceState(
        null,
        document.title,
        window.location.pathname
      );

      showWorkspace();
      await loadTasks();

      alert("Password updated successfully!");

    } catch (error) {
      message.textContent = error.message;
      button.disabled = false;
      button.textContent = "UPDATE PASSWORD";
    }
  });
}

// =====================================
// 7. AUTHENTICATION INITIALIZATION
// =====================================

// =====================================
// VYRALX — ACHIEVEMENT NOTIFICATION
// =====================================

let achievementQueue = [];
let achievementPopupOpen = false;

function showNextAchievement() {
  if (achievementPopupOpen || achievementQueue.length === 0) {
    return;
  }

  const overlay = $("#achievementOverlay");
  const title = $("#achievementTitle");
  const description = $("#achievementDescription");

  if (!overlay || !title || !description) {
    return;
  }

  const milestone = achievementQueue.shift();

  title.textContent = milestone.title + " UNLOCKED";

  description.textContent =
    Number(milestone.target_subscribers).toLocaleString("en-IN") +
    " subscribers reached. A new level has been achieved!";

  overlay.hidden = false;
  achievementPopupOpen = true;
}

function queueAchievementNotifications(milestones) {
  if (!milestones || milestones.length === 0) return;

  achievementQueue.push(...milestones);
  showNextAchievement();
}

const closeAchievement = $("#closeAchievement");

if (closeAchievement) {
  closeAchievement.addEventListener("click", () => {
    const overlay = $("#achievementOverlay");

    if (overlay) {
      overlay.hidden = true;
    }

    achievementPopupOpen = false;
    showNextAchievement();
  });
}

async function loadMissionData() {
  if (!currentUser || !db) return;

  const userId = currentUser.id;

  // 1. Load missions
  const { data: missions, error: missionError } = await db
    .from("vx_missions")
    .select("*")
    .eq("user_id", userId);

  if (missionError) {
    console.error("Mission loading error:", missionError);
    alert("Could not load missions: " + missionError.message);
    return;
  }

  // 2. Load latest subscriber count
  const { data: snapshot, error: snapshotError } = await db
    .from("vx_subscriber_snapshots")
    .select("subscriber_count, recorded_at")
    .eq("user_id", userId)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (snapshotError) {
    console.error("Subscriber loading error:", snapshotError);
    alert("Could not load subscriber count: " + snapshotError.message);
    return;
  }

  const subscribers = Number(snapshot?.subscriber_count || 0);

  // 3. Load milestones
  const { data: milestones, error: milestoneError } = await db
    .from("vx_milestones")
    .select("*")
    .eq("user_id", userId)
    .order("target_subscribers", { ascending: true });

  if (milestoneError) {
    console.error("Milestone loading error:", milestoneError);
    alert("Could not load milestones: " + milestoneError.message);
    return;
  }

  // Record newly achieved milestones
  const newlyAchieved = milestones.filter(milestone =>
    subscribers >= Number(milestone.target_subscribers) &&
    !milestone.achieved_at
  );

  if (newlyAchieved.length > 0) {
    const achievedIds = newlyAchieved.map(milestone => milestone.id);

    const achievedAt = new Date().toISOString();

    const { error: achievementError } = await db
      .from("vx_milestones")
      .update({ achieved_at: achievedAt })
      .eq("user_id", userId)
      .in("id", achievedIds)
      .is("achieved_at", null);

    if (achievementError) {
      console.error("Achievement date error:", achievementError);
    } else {
      newlyAchieved.forEach(milestone => {
        milestone.achieved_at = achievedAt;
      });
        queueAchievementNotifications(newlyAchieved);
    }
  }
    
  // 4. Find both missions
  const mainMission = missions.find(
    mission => mission.mission_type === "main"
  );

  const currentMission = missions.find(
    mission => mission.mission_type === "current"
  );
// CHECK MISSION COMPLETION
const completedMissions = missions.filter(mission =>
  mission.status === "active" &&
  subscribers >= Number(mission.target_subscribers)
);

if (completedMissions.length > 0) {
  const completedAt = new Date().toISOString();

  const completedIds = completedMissions.map(
    mission => mission.id
  );

  const { error: completionError } = await db
    .from("vx_missions")
    .update({
      status: "completed",
      completed_at: completedAt,
      updated_at: completedAt
    })
    .eq("user_id", userId)
    .in("id", completedIds)
    .eq("status", "active");

  if (completionError) {
    console.error("Mission completion error:", completionError);
  } else {
    completedMissions.forEach(mission => {
      mission.status = "completed";
      mission.completed_at = completedAt;
    });

    queueAchievementNotifications(
      completedMissions.map(mission => ({
        title: mission.title,
        target_subscribers: mission.target_subscribers
      }))
    );
  }
}
  // 5. Update subscriber displays
  const mainCount = $("#mainMissionSubscribers");
  const currentCount = $("#missionSubscribers");

  if (mainCount) {
    mainCount.textContent = subscribers.toLocaleString("en-IN");
  }

  if (currentCount) {
    currentCount.textContent = subscribers.toLocaleString("en-IN");
  }

  // 6. Calculate progress
  if (mainMission) {
    const progress = Math.min(
      100,
      (subscribers / Number(mainMission.target_subscribers)) * 100
    );

    const bar = $("#mainMissionProgress");

    if (bar) {
      bar.style.width = `${progress}%`;
    }
  }

  if (currentMission) {
    const progress = Math.min(
      100,
      (subscribers / Number(currentMission.target_subscribers)) * 100
    );

    const bar = $("#currentMissionProgress");

    if (bar) {
      bar.style.width = `${progress}%`;
    }
  }

  // 7. Update milestone levels
  const milestoneList = $("#milestoneList");

  if (milestoneList) {
milestoneList.innerHTML = milestones.map((milestone, index) => {
  const target = Number(milestone.target_subscribers);

  const progress = Math.min(
    100,
    (subscribers / target) * 100
  );

  const achieved = subscribers >= target;

  return `
    <div class="milestone-item ${achieved ? "achieved" : ""}"
         data-target="${target}">

      <span>LEVEL ${String(index + 1).padStart(2, "0")}</span>

      <strong>${escapeHTML(milestone.title)}</strong>

      <small>
        ${subscribers.toLocaleString("en-IN")} /
        ${target.toLocaleString("en-IN")} subscribers
      </small>

      <div class="milestone-progress">
        <i style="width:${progress}%"></i>
      </div>

      <small>
        ${achieved ? "✓ ACHIEVED" : `${progress.toFixed(1)}% COMPLETE`}
      </small>

    </div>
  `;
}).join("");
      ;
  }

  console.log("VYRALX mission data loaded:", {
    subscribers,
    missions,
    milestones
  });
                            }

// =====================================
// VYRALX CHALLENGE DATA LOADER
// =====================================

let challenges = [];

async function loadChallenges() {
    // =====================================
// TASK CHALLENGE DROPDOWN
// =====================================

function renderTaskChallengeOptions() {
  const select = $("#taskChallenge");
  if (!select) return;

  const activeChallenges = challenges.filter(
  challenge =>
    challenge.status === "active" &&
    challenge.tracking_mode === "task_linked"
);

  select.innerHTML =
    '<option value="">No linked challenge</option>' +
    activeChallenges.map(challenge => `
      <option value="${escapeHTML(challenge.id)}">
        ${escapeHTML(challenge.title)}
      </option>
    `).join("");
}
  if (!currentUser || !db) return;

  const { data, error } = await db
    .from("vx_challenges")
    .select("*")
    .eq("user_id", currentUser.id)
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Challenge loading error:", error);
    return;
  }

const now = new Date();
const todayString = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, "0"),
  String(now.getDate()).padStart(2, "0")
].join("-");

const overdueChallenges = (data || []).filter(challenge =>
  challenge.status === "active" &&
  challenge.due_date < todayString &&
  Number(challenge.achieved_value) < Number(challenge.target_value)
);

if (overdueChallenges.length > 0) {
  const overdueIds = overdueChallenges.map(challenge => challenge.id);

  const { error: expiryError } = await db
    .from("vx_challenges")
    .update({
      status: "missed",
      updated_at: new Date().toISOString()
    })
    .eq("user_id", currentUser.id)
    .in("id", overdueIds);

  if (expiryError) {
    console.error("Challenge expiry error:", expiryError);
  } else {
    overdueChallenges.forEach(challenge => {
      challenge.status = "missed";
    });
  }
}
    
  challenges = data || [];
renderChallenges();
    renderChallengeHistory();
    renderTaskChallengeOptions();
  console.log("VYRALX challenges loaded:", challenges);
}

function renderChallenges() {
  const monthly = challenges.filter(c => c.challenge_type === "monthly");
  const weekly = challenges.filter(c => c.challenge_type === "weekly");
  const daily = challenges.filter(c => c.challenge_type === "daily");

  const completed = challenges.filter(c => c.status === "completed");

  const monthlyTarget = $("#monthlyTarget");
  const weeklyCount = $("#weeklyCount");
  const dailyCount = $("#dailyCount");
  const completedCount = $("#challengeCompleted");

  if (monthlyTarget) {
    monthlyTarget.textContent = monthly.length
      ? Number(monthly[0].target_value).toLocaleString("en-IN")
      : "Not set";
  }

  if (weeklyCount) {
    weeklyCount.textContent = weekly.filter(c => c.status === "active").length;
  }

  if (dailyCount) {
    dailyCount.textContent = daily.filter(c => c.status === "active").length;
  }

  if (completedCount) {
    completedCount.textContent = completed.length;
  }

  function createChallengeCard(challenge) {
    const target = Number(challenge.target_value);
    const achieved = Number(challenge.achieved_value);

    const progress = target > 0
      ? Math.min(100, (achieved / target) * 100)
      : 0;

    return `
      <article class="challenge-card">
        <h4>${escapeHTML(challenge.title)}</h4>

        <small>Metric: ${escapeHTML(challenge.metric_type || "custom")}</small>

        <p>
          ${achieved.toLocaleString("en-IN")} /
          ${target.toLocaleString("en-IN")}
        </p>

        <div class="milestone-progress">
          <i style="width:${progress}%"></i>
        </div>

        <small>${progress.toFixed(1)}% complete</small>
        <small>Status: ${escapeHTML(challenge.status)}</small>
        <small>Due: ${escapeHTML(challenge.due_date)}</small>

        <div class="challenge-progress-update">
          <label>Update Achieved Value</label>

          <input
            type="number"
            min="0"
            step="1"
            value="${achieved}"
            data-progress-input="${escapeHTML(challenge.id)}"
          >

          <button
            type="button"
            class="update-challenge-progress"
            data-challenge-id="${escapeHTML(challenge.id)}"
          >
            UPDATE PROGRESS
          </button>
        </div>
      </article>
    `;
  }

  const monthlyContent = $("#monthlyChallengeContent");
  const weeklyList = $("#weeklyChallengeList");
  const dailyList = $("#dailyChallengeList");

  if (monthlyContent) {
    monthlyContent.innerHTML = monthly.length
      ? monthly.map(createChallengeCard).join("")
      : '<p class="muted">No monthly target created yet.</p>';
  }

  if (weeklyList) {
    weeklyList.innerHTML = weekly.length
      ? weekly.map(createChallengeCard).join("")
      : '<p class="muted">No weekly challenges yet.</p>';
  }

  if (dailyList) {
    dailyList.innerHTML = daily.length
      ? daily.map(createChallengeCard).join("")
      : '<p class="muted">No daily goals yet.</p>';
  }
}

// =====================================
// VYRALX CHALLENGE HISTORY
// =====================================

function renderChallengeHistory() {
  const active = [];
  const completed = [];
  const missed = [];
  const cancelled = [];

  const today = new Date();
  const todayString =
    `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  challenges.forEach(challenge => {
    let status = challenge.status;

    if (
      status === "active" &&
      challenge.due_date < todayString &&
      Number(challenge.achieved_value) < Number(challenge.target_value)
    ) {
      status = "missed";
    }

    const item = { ...challenge, displayStatus: status };

    if (status === "completed") completed.push(item);
    else if (status === "missed") missed.push(item);
    else if (status === "cancelled") cancelled.push(item);
    else if (status === "active") active.push(item);
  });

  const setCount = (id, value) => {
    const element = $("#" + id);
    if (element) element.textContent = value;
  };

  setCount("historyActiveCount", active.length);
  setCount("historyCompletedCount", completed.length);
  setCount("historyMissedCount", missed.length);
  setCount("historyCancelledCount", cancelled.length);

  const historyList = $("#challengeHistoryList");
  if (!historyList) return;

  const allHistory = [
    ...active,
    ...completed,
    ...missed,
    ...cancelled
  ];

  if (allHistory.length === 0) {
    historyList.innerHTML =
      '<p class="muted">No challenge history yet.</p>';
    return;
  }

  historyList.innerHTML = allHistory.map(challenge => `
    <article class="challenge-card">
      <h4>${escapeHTML(challenge.title)}</h4>
      <p>
        ${Number(challenge.achieved_value).toLocaleString("en-IN")} /
        ${Number(challenge.target_value).toLocaleString("en-IN")}
      </p>
      <small>Type: ${escapeHTML(challenge.challenge_type)}</small>
      <small>Status: ${escapeHTML(challenge.displayStatus)}</small>
      <small>Due: ${escapeHTML(challenge.due_date)}</small>
      ${challenge.displayStatus === "active" ? `
  <button
    type="button"
    class="cancel-challenge-btn"
    data-challenge-id="${escapeHTML(challenge.id)}"
  >
    CANCEL CHALLENGE
  </button>
` : ""}
    </article>
  `).join("");
           }

// =====================================
// VYRALX CHALLENGE CREATION
// =====================================

// =====================================
// VYRALX CHALLENGE PROGRESS UPDATE
// =====================================

async function updateChallengeProgress(challengeId, newValue) {
  if (!currentUser || !db) return;

  const challenge = challenges.find(c => c.id === challengeId);

  if (!challenge) {
    alert("Challenge not found.");
    return;
  }

  const value = Number(newValue);

  if (!Number.isSafeInteger(value) || value < 0) {
    alert("Please enter a valid progress value.");
    return;
  }

  const now = new Date().toISOString();

  const newStatus = value >= Number(challenge.target_value)
    ? "completed"
    : "active";

  const { error } = await db
    .from("vx_challenges")
    .update({
      achieved_value: value,
      status: newStatus,
      updated_at: now
    })
    .eq("id", challengeId)
    .eq("user_id", currentUser.id);

  if (error) {
    console.error("Progress update error:", error);
    alert("Progress update failed: " + error.message);
    return;
  }

  await loadChallenges();
  alert("Challenge progress updated successfully!");
}

// Challenge progress button listener
document.addEventListener("click", event => {
  const button = event.target.closest(".update-challenge-progress");
  if (!button) return;

  const challengeId = button.dataset.challengeId;

  const input = document.querySelector(
    `[data-progress-input="${challengeId}"]`
  );

  if (!input) return;

  updateChallengeProgress(challengeId, input.value);
});

document.addEventListener("click", async event => {
  const button = event.target.closest(".cancel-challenge-btn");
  if (!button) return;
  const challengeId = button.dataset.challengeId;

  if (!currentUser || !db) return;
  const confirmed = confirm(
    "Are you sure you want to cancel this challenge?"
  );

  if (!confirmed) return;

  const { error } = await db
    .from("vx_challenges")
    .update({
      status: "cancelled",
      updated_at: new Date().toISOString()
    })
    .eq("id", challengeId)
    .eq("user_id", currentUser.id)
    .eq("status", "active");

  if (error) {
    console.error("Challenge cancellation error:", error);
    alert("Challenge cancellation failed.");
    return;
  }

  await loadChallenges();

  alert("Challenge cancelled successfully!");
});


// =====================================
// CHALLENGE FORM SETUP
// =====================================
// =====================================
// VYRALX CHALLENGE PRESETS
// =====================================

function setupChallengePresets() {
  const presets = {
    monthly_shorts: {
      title: "Upload 30 Shorts",
      target: 30,
      metric: "shorts"
    },
    monthly_long: {
      title: "Upload 12 Long Videos",
      target: 12,
      metric: "long_videos"
    },
    monthly_views: {
      title: "Reach 100K Views",
      target: 100000,
      metric: "views"
    },

    weekly_shorts: {
      title: "Upload 5 Shorts",
      target: 5,
      metric: "shorts"
    },
    weekly_long: {
      title: "Upload 2 Long Videos",
      target: 2,
      metric: "long_videos"
    },
    weekly_scripts: {
      title: "Write 5 Scripts",
      target: 5,
      metric: "custom"
    },

    daily_script: {
      title: "Write 1 Script",
      target: 1,
      metric: "custom"
    },
    daily_animation: {
      title: "Animate 1 Scene",
      target: 1,
      metric: "custom"
    },
    daily_edit: {
      title: "Edit 1 Video",
      target: 1,
      metric: "custom"
    },
    daily_idea: {
      title: "Generate 3 Ideas",
      target: 3,
      metric: "custom"
    }
  };

  ["monthly", "weekly", "daily"].forEach(type => {
    const presetSelect = $("#" + type + "Preset");

    if (!presetSelect) return;

    presetSelect.addEventListener("change", () => {
      const preset = presets[presetSelect.value];

      if (!preset) return;

      $("#" + type + "Title").value = preset.title;
      $("#" + type + "TargetValue").value = preset.target;
      $("#" + type + "Metric").value = preset.metric;
      $("#" + type + "TrackingMode").value = "manual";
    });
  });
}
function setupChallengeForms() {

  const formConfigs = [
    {
      formId: "monthlyChallengeForm",
      titleId: "monthlyTitle",
      targetId: "monthlyTargetValue",
      metricId: "monthlyMetric",
      trackingModeId: "monthlyTrackingMode",
      startId: "monthlyStartDate",
      dueId: "monthlyDueDate",
      type: "monthly"
    },
    {
      formId: "weeklyChallengeForm",
      titleId: "weeklyTitle",
      targetId: "weeklyTargetValue",
      metricId: "weeklyMetric",
      trackingModeId: "weeklyTrackingMode",
      startId: "weeklyStartDate",
      dueId: "weeklyDueDate",
      type: "weekly"
    },
    {
      formId: "dailyChallengeForm",
      titleId: "dailyTitle",
      targetId: "dailyTargetValue",
      metricId: "dailyMetric",
      trackingModeId: "dailyTrackingMode",
      startId: "dailyStartDate",
      dueId: "dailyDueDate",
      type: "daily"
    }
  ];

  formConfigs.forEach(config => {

    const form = $("#" + config.formId);

    if (!form || form.dataset.connected === "true") return;

    form.dataset.connected = "true";

    form.addEventListener("submit", async event => {
      event.preventDefault();

      if (!currentUser || !db) {
        alert("Please login first.");
        return;
      }

      const title = $("#" + config.titleId).value.trim();
      const target = Number($("#" + config.targetId).value);
      const startDate = $("#" + config.startId).value;
      const dueDate = $("#" + config.dueId).value;
      const metric = $("#" + config.metricId).value;
      const trackingMode = $("#" + config.trackingModeId).value;

      if (
        !title ||
        !Number.isSafeInteger(target) ||
        target < 0 ||
        !startDate ||
        !dueDate ||
        dueDate < startDate
      ) {
        alert("Please enter valid challenge details and dates.");
        return;
      }

      const challenge = {
        user_id: currentUser.id,
        challenge_type: config.type,
        metric_type: metric,
        tracking_mode: trackingMode,
        title: title,
        target_value: target,
        achieved_value: 0,
        start_date: startDate,
        due_date: dueDate,
        status: "active"
      };

      const { error } = await db
        .from("vx_challenges")
        .insert([challenge]);

      if (error) {
        console.error("Challenge save error:", error);
        alert("Challenge could not be saved. Check the console.");
        return;
      }

      form.reset();

      await loadChallenges();

      alert("Challenge saved successfully!");
    });
  });
}


// =====================================
// APPLY AUTHENTICATED SESSION
// =====================================



async function applySession(session) {

  const user = session?.user || null;

  if (!user) {
    activeUserId = null;

async function applySession(session) {
  const user = session?.user || null;

  if (!user) {
    activeUserId = null;
    currentUser = null;
    tasks = [];

    renderTasks();
    showLogin();
    return;
  }

  const hasGoogleIdentity = user.identities?.some(
    identity => identity.provider === "google"
  );

  if (
    hasGoogleIdentity &&
    !youtubeTokenStoreAttempted &&
    typeof session?.provider_refresh_token === "string" &&
    session.provider_refresh_token.length > 0
  ) {
    youtubeTokenStoreAttempted = true;

    try {
      const { data, error } = await db.functions.invoke(
        "vx-youtube-token-store",
        {
          body: {
            refresh_token: session.provider_refresh_token
          }
        }
      );

      if (error || data?.ok !== true) {
        youtubeTokenStoreAttempted = false;
        console.error(
          "YouTube token storage failed:",
          error?.message || data?.error || "Unknown error"
        );
      } else {
        console.info("YouTube token securely stored.");
      }
    } catch (error) {
      youtubeTokenStoreAttempted = false;
      console.error("YouTube token storage failed:", error);
    }
  }

  if (activeUserId === user.id) return;

  activeUserId = user.id;
  currentUser = user;

  showWorkspace();

  void verifyVxApiHealth();

  await loadTasks();
  await loadMissionData();
  await loadChallenges();
  await loadSubscriberGrowth();
  await loadShortsIntelligence();
  await loadShortsAIRecommendations();
  await loadLongformIntelligence();
  await loadLongformAIRecommendations();
  await loadUnifiedIntelligence();
  await loadUnifiedAIRecommendations();
  await loadPerformanceTrends();

  void testVxYouTubeApi();
}
      


// =====================================
// PASSWORD RECOVERY MARKER
// =====================================

function hasRecoveryMarker() {

  const hash = new URLSearchParams(
    window.location.hash.replace(/^#/, "")
  );

  return (
    hash.get("type") === "recovery" ||
    query.get("type") === "recovery"
  );
}


// =====================================
// AUTH INITIALIZATION
// =====================================

async function initializeAuth() {

  if (!window.supabase) {
    alert("Supabase library not found. Check index.html.");
    return;
  }

  if (!db) {
    alert("Supabase Publishable Key is missing in app.js.");
    return;
  }

  showLogin();

  db.auth.onAuthStateChange((event, session) => {

    if (event === "PASSWORD_RECOVERY") {

      recoveryMode = true;
      currentUser = session?.user || null;
      activeUserId = currentUser?.id || null;

      if (currentUser) {
        createRecoveryScreen();
      } else {
        showLogin();
      }

      return;
    }

    if (event === "SIGNED_OUT") {

      recoveryMode = false;

      queueMicrotask(() => applySession(null));

      return;
    }

    queueMicrotask(() => {
      if (!recoveryMode) {
        applySession(session);
      }
    });

  });

  const { data, error } = await db.auth.getSession();

  if (error) {
    console.error("Session error:", error);
    showLogin();
    return;
  }

  if (hasRecoveryMarker()) {

    if (data.session?.user) {

      recoveryMode = true;
      currentUser = data.session.user;
      activeUserId = currentUser.id;

      createRecoveryScreen();

    } else {

      showLogin();

      const message = $("#vxAuthMessage");

      if (message) {
        message.textContent =
          "Recovery session could not be verified. Please request a fresh reset email.";
      }

      return;
    }
  }

  if (!recoveryMode) {
    await applySession(data.session);
  }
}


// =====================================
// MISSION 100K COUNTDOWN
// =====================================

function startMissionCountdown() {

  const display = $("#missionCountdown");

  if (!display) return;

  const targetTime = new Date(
    "2027-01-01T00:00:00+05:30"
  ).getTime();

  function updateCountdown() {

    const remaining = Math.max(0, targetTime - Date.now());

    const days = Math.floor(
      remaining / (1000 * 60 * 60 * 24)
    );

    const hours = Math.floor(
      (remaining / (1000 * 60 * 60)) % 24
    );

    const minutes = Math.floor(
      (remaining / (1000 * 60)) % 60
    );

    const seconds = Math.floor(
      (remaining / 1000) % 60
    );

    display.textContent =
      `${days} DAYS  ${String(hours).padStart(2, "0")} HOURS  ` +
      `${String(minutes).padStart(2, "0")} MINUTES  ` +
      `${String(seconds).padStart(2, "0")} SECONDS`;

    if (remaining <= 0) {

      clearInterval(countdownInterval);

      display.textContent =
        "0 DAYS  00 HOURS  00 MINUTES  00 SECONDS";
    }
  }

  updateCountdown();

  countdownInterval = setInterval(updateCountdown, 1000);
}


// =====================================
// REPORT EXPORT
// =====================================

const exportBtn = $("#exportBtn");

if (exportBtn) {

  exportBtn.addEventListener("click", () => {

    const report = [
      "VYRALX — CREATOR COMMAND CENTRE",
      "TASK REPORT",
      `Generated: ${new Date().toLocaleString("en-IN")}`,
      "",
      ...tasks.map(task =>
        `${task.is_completed ? "[x]" : "[ ]"} ${task.title} — ${task.task_type || "General"}`
      )
    ].join("\n");

    const blob = new Blob(
      [report],
      { type: "text/plain;charset=utf-8" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "VYRALX-report.txt";

    document.body.appendChild(link);

    link.click();

    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

    const status = $("#exportStatus");

    if (status) {
      status.textContent = "Report exported successfully.";
    }

  });
}


// =====================================
// START VYRALX
// =====================================

renderTasks();
startMissionCountdown();
setupChallengePresets();
setupChallengeForms();
initializeAuth();



      
