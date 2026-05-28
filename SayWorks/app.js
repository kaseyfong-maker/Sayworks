const STORAGE_KEY = "saywork-internal-pilot-v1";
const UI_STORAGE_KEY = "saywork-ui-preferences-v1";
const TODAY = "2026-05-26";
const config = typeof window !== "undefined" ? (window.SAYWORK_CONFIG || {}) : {};
const liveConfigured = Boolean(config.supabaseUrl && config.supabasePublishableKey);

const demoPeople = {
  ak: { name: "Ava Kim", initials: "AK", color: "#5d2a62", online: true },
  sl: { name: "Sarah Lim", initials: "SL", color: "#d36a57", online: true },
  jr: { name: "Jason Reed", initials: "JR", color: "#347f94", online: true },
  mt: { name: "Mia Tan", initials: "MT", color: "#4c8064", online: true },
  dc: { name: "Daniel Cho", initials: "DC", color: "#c18432", online: false },
  pr: { name: "Priya Rao", initials: "PR", color: "#845b96", online: true }
};
let people = { ...demoPeople };

const eventTypes = {
  meeting: { label: "Meeting", icon: "M" },
  deadline: { label: "Deadline", icon: "D" },
  task: { label: "Task due", icon: "T" },
  milestone: { label: "Milestone", icon: "R" },
  leave: { label: "Availability", icon: "A" },
  reminder: { label: "Reminder", icon: "!" }
};

const initialState = {
  mainView: "calendar",
  calendarMode: "month",
  calendarDate: "2026-05-01",
  focusDate: TODAY,
  selectedEventId: "e2",
  role: "Admin",
  current: { type: "channel", id: "product-launch" },
  panelMode: "project",
  threadId: null,
  starred: ["product-launch"],
  channels: [
    { id: "general", name: "general", topic: "Company updates and shared availability", members: ["ak", "sl", "jr", "mt", "dc", "pr"], unread: 0 },
    { id: "product-launch", name: "product-launch", topic: "Planning and updates for the Q3 release", members: ["ak", "sl", "jr", "mt"], unread: 3 },
    { id: "design-feedback", name: "design-feedback", topic: "Review work in progress", members: ["ak", "sl", "mt"], unread: 0 },
    { id: "marketing", name: "marketing", topic: "Campaigns and content", members: ["ak", "pr"], unread: 0 },
    { id: "random", name: "random", topic: "Non-work conversation", members: ["ak", "sl", "jr"], unread: 0 }
  ],
  dms: [
    { id: "sl", unread: 2 },
    { id: "jr", unread: 0 },
    { id: "mt", unread: 0 },
    { id: "dc", unread: 0 }
  ],
  messages: {
    "channel:product-launch": [
      {
        id: "m1",
        author: "sl",
        time: "10:24 AM",
        text: "Morning team! I've finalized the launch timeline. Can everyone review their tasks by EOD?",
        reactions: [{ emoji: "👍", count: 4, mine: true }, { emoji: "✅", count: 2, mine: false }],
        replies: [
          { author: "jr", text: "Engineering dates look good from my side.", time: "10:29 AM" },
          { author: "ak", text: "Reviewing communications this afternoon.", time: "10:33 AM" }
        ]
      },
      {
        id: "m2",
        author: "jr",
        time: "11:03 AM",
        text: "Updated the staging environment with the latest build. Feel free to test the new onboarding flow.",
        reactions: [{ emoji: "🚀", count: 3, mine: false }],
        replies: []
      },
      {
      id: "m3",
        author: "mt",
        time: "11:45 AM",
        text: "@Ava Kim, could you review the updated brand assets before the stakeholder sync?",
        reactions: [],
        replies: []
      }
    ],
    "channel:general": [
      { id: "g1", author: "pr", time: "9:12 AM", text: "Welcome to SAYWork. Weekly updates go here every Monday.", reactions: [{ emoji: "👋", count: 6, mine: false }], replies: [] }
    ],
    "channel:design-feedback": [
      { id: "d1", author: "mt", time: "Yesterday", text: "New onboarding mockups are ready for review. Please add notes today.", reactions: [], replies: [] }
    ],
    "channel:marketing": [],
    "channel:random": [],
    "dm:sl": [
      { id: "dm1", author: "sl", time: "10:01 AM", text: "Could we sync about launch owners after lunch?", reactions: [], replies: [] }
    ],
    "dm:jr": [],
    "dm:mt": [],
    "dm:dc": []
  },
  tasks: [
    { id: "t1", channelId: "product-launch", title: "Finalize launch timeline", assignee: "sl", dueDate: "2026-05-26", status: "done", priority: "High", dependency: "", comments: [], checklist: [] },
    { id: "t2", channelId: "product-launch", title: "Review brand assets", assignee: "ak", dueDate: "2026-05-27", status: "progress", priority: "High", dependency: "Finalize launch timeline", comments: [], checklist: ["Verify logo exports", "Approve color variants"] },
    { id: "t3", channelId: "product-launch", title: "Test onboarding flow", assignee: "jr", dueDate: "2026-05-28", status: "todo", priority: "Medium", dependency: "", comments: [], checklist: [] },
    { id: "t4", channelId: "design-feedback", title: "Approve landing page visuals", assignee: "ak", dueDate: "2026-05-29", status: "todo", priority: "Medium", dependency: "", comments: [], checklist: [] },
    { id: "t5", channelId: "marketing", title: "Prepare launch email", assignee: "pr", dueDate: "2026-06-02", status: "progress", priority: "High", dependency: "", comments: [], checklist: [] }
  ],
  events: [
    {
      id: "e1", channelId: "product-launch", title: "Daily launch stand-up", type: "meeting", date: "2026-05-26", time: "9:00 AM",
      recurrence: "Weekdays", visibility: "project", owner: "sl", participants: ["ak", "sl", "jr", "mt"],
      reminder: "10 minutes before", checklist: ["Share blockers"], comments: []
    },
    {
      id: "e2", channelId: "product-launch", title: "Stakeholder launch review", type: "meeting", date: "2026-05-27", time: "2:00 PM",
      recurrence: "Does not repeat", visibility: "project", owner: "ak", participants: ["ak", "sl", "mt"],
      reminder: "30 minutes before", checklist: ["Present timeline", "Confirm release owner"],
      comments: [{ author: "sl", time: "Yesterday", text: "The final timeline is ready for review." }]
    },
    {
      id: "e3", channelId: "product-launch", title: "Q3 release candidate", type: "milestone", date: "2026-05-29", time: "All day",
      recurrence: "Does not repeat", visibility: "project", owner: "sl", participants: ["ak", "sl", "jr"],
      reminder: "1 day before", checklist: ["QA sign-off", "Release notes"], comments: []
    },
    {
      id: "e4", channelId: "product-launch", title: "Campaign copy freeze", type: "deadline", date: "2026-05-28", time: "5:00 PM",
      recurrence: "Does not repeat", visibility: "project", owner: "pr", participants: ["ak", "pr"],
      reminder: "1 hour before", checklist: [], comments: []
    },
    {
      id: "e5", channelId: "product-launch", title: "Ava unavailable - appointment", type: "leave", date: "2026-05-28", time: "1:00 PM",
      recurrence: "Does not repeat", visibility: "private", owner: "ak", participants: ["ak"],
      reminder: "None", checklist: [], comments: []
    },
    {
      id: "e6", channelId: "product-launch", title: "Send beta reminder", type: "reminder", date: "2026-05-26", time: "4:30 PM",
      recurrence: "Does not repeat", visibility: "project", owner: "ak", participants: ["ak"],
      reminder: "At time of event", checklist: [], comments: []
    },
    {
      id: "e7", channelId: "general", title: "Leadership monthly planning", type: "meeting", date: "2026-05-27", time: "11:00 AM",
      recurrence: "Monthly", visibility: "management", owner: "sl", participants: ["sl", "ak"],
      reminder: "30 minutes before", checklist: [], comments: []
    },
    {
      id: "e8", channelId: "design-feedback", title: "Design critique", type: "meeting", date: "2026-05-29", time: "3:00 PM",
      recurrence: "Weekly", visibility: "project", owner: "mt", participants: ["ak", "mt"],
      reminder: "10 minutes before", checklist: [], comments: []
    }
  ]
};

let state = loadState();
let modalMode = null;
let toastTimer;
let supabaseClient = null;
let authUser = null;
let workspaceId = null;
let realtimeSubscription = null;
let refreshTimer = null;

const $ = (id) => document.getElementById(id);
const els = {
  channelList: $("channelList"),
  dmList: $("dmList"),
  calendarView: $("calendarView"),
  calendarTitle: $("calendarTitle"),
  calendarDescription: $("calendarDescription"),
  calendarMembers: $("calendarMembers"),
  calendarPeriod: $("calendarPeriod"),
  calendarContent: $("calendarContent"),
  calendarLegend: $("calendarLegend"),
  projectView: $("projectView"),
  projectTitle: $("projectTitle"),
  projectDescription: $("projectDescription"),
  projectContent: $("projectContent"),
  chatView: $("chatView"),
  viewTitle: $("viewTitle"),
  viewDescription: $("viewDescription"),
  memberAvatars: $("memberAvatars"),
  messageStream: $("messageStream"),
  messageInput: $("messageInput"),
  composerForm: $("composerForm"),
  focusPanel: $("focusPanel"),
  panelContent: $("panelContent"),
  panelEyebrow: $("panelEyebrow"),
  panelTitle: $("panelTitle"),
  searchInput: $("searchInput"),
  searchResults: $("searchResults"),
  modal: $("itemModal"),
  modalTitle: $("modalTitle"),
  modalFields: $("modalFields"),
  saveModal: $("saveModal"),
  sidebar: $("sidebar"),
  scrim: $("sidebarScrim"),
  star: $("starButton"),
  roleLabel: $("roleLabel"),
  pilotBadge: $("pilotBadge"),
  appShell: $("appShell"),
  authScreen: $("authScreen"),
  authForm: $("authForm"),
  authError: $("authError"),
  signOutButton: $("signOutButton")
};

function loadState() {
  try {
    if (liveConfigured) return structuredClone(initialState);
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || structuredClone(initialState);
  } catch (error) {
    return structuredClone(initialState);
  }
}

function saveState() {
  if (supabaseClient) {
    localStorage.setItem(UI_STORAGE_KEY, JSON.stringify({
      mainView: state.mainView,
      calendarMode: state.calendarMode,
      calendarDate: state.calendarDate,
      focusDate: state.focusDate,
      current: state.current,
      panelMode: state.panelMode
    }));
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function currentUserKey() {
  return authUser?.id || "ak";
}

function currentProfile() {
  return people[currentUserKey()] || people.ak;
}

function roleLabel(role) {
  return { admin: "Admin", project_manager: "Project Manager", member: "Member" }[role] || role;
}

function setAuthError(message = "") {
  els.authError.textContent = message;
  els.authError.classList.toggle("hidden", !message);
}

function setLiveScreen(signedIn) {
  els.authScreen.classList.toggle("hidden", signedIn || !liveConfigured);
  els.appShell.classList.toggle("hidden", !signedIn && liveConfigured);
}

async function loadSupabaseLibrary() {
  if (window.supabase) return;
  await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    script.onload = resolve;
    script.onerror = () => reject(new Error("Unable to load the secure sign-in library."));
    document.head.appendChild(script);
  });
}

function backendParticipantKeys() {
  if (!supabaseClient) return Object.keys(people);
  return [currentUserKey(), ...state.dms.map((dm) => dm.id)];
}

function userIdsFromKeys(keys) {
  return keys.filter((key) => people[key]?.userId);
}

function hydrateBackendPeople(members, messages) {
  people = { ...demoPeople };
  members.forEach((member) => {
    people[member.user_id] = {
      userId: member.user_id,
      name: member.display_name || member.email,
      initials: member.initials || member.email.slice(0, 2).toUpperCase(),
      color: member.color || "#126777",
      online: true
    };
  });
  messages.forEach((message) => {
    if (!people[message.author_key]) {
      people[message.author_key] = {
        name: message.author_name,
        initials: message.author_initials,
        color: message.author_color,
        online: false
      };
    }
  });
}

function mapBackendTask(row) {
  return {
    id: row.id,
    channelId: row.channel_id,
    title: row.title,
    assignee: row.assignee_key,
    dueDate: row.due_date,
    status: row.status,
    priority: row.priority,
    dependency: row.dependency || "",
    comments: row.comments || [],
    checklist: row.checklist || []
  };
}

function mapBackendEvent(row) {
  return {
    id: row.id,
    channelId: row.channel_id,
    title: row.title,
    type: row.event_type,
    date: row.event_date,
    time: row.event_time,
    recurrence: row.recurrence,
    visibility: row.visibility,
    owner: row.owner_key,
    participants: row.participant_keys || [],
    reminder: row.reminder,
    checklist: row.checklist || [],
    comments: row.comments || [],
    linkedTaskId: row.linked_task_id
  };
}

function mapBackendMessage(row) {
  return {
    id: row.id,
    author: row.author_key,
    time: row.sent_label || "Now",
    text: row.body,
    reactions: row.reactions || [],
    replies: row.replies || []
  };
}

async function loadSharedWorkspace() {
  const workspaceResponse = await supabaseClient.from("workspaces").select("id, name").eq("slug", "saywork").single();
  if (workspaceResponse.error) throw new Error("Your account is not authorized for the SAYWork pilot.");
  workspaceId = workspaceResponse.data.id;

  const [membershipResult, membersResult, channelsResult, tasksResult, eventsResult, messagesResult] = await Promise.all([
    supabaseClient.from("workspace_members").select("role").eq("workspace_id", workspaceId).eq("user_id", authUser.id).single(),
    supabaseClient.from("workspace_members").select("user_id, email, display_name, initials, color, role").eq("workspace_id", workspaceId),
    supabaseClient.from("channels").select("*").eq("workspace_id", workspaceId).order("sort_order"),
    supabaseClient.from("tasks").select("*").eq("workspace_id", workspaceId).order("due_date"),
    supabaseClient.from("events").select("*").eq("workspace_id", workspaceId).order("event_date"),
    supabaseClient.from("messages").select("*").eq("workspace_id", workspaceId).order("sent_at")
  ]);
  const failed = [membershipResult, membersResult, channelsResult, tasksResult, eventsResult, messagesResult].find((result) => result.error);
  if (failed) throw new Error(failed.error.message);

  hydrateBackendPeople(membersResult.data, messagesResult.data);
  const preferences = JSON.parse(localStorage.getItem(UI_STORAGE_KEY) || "{}");
  const channels = channelsResult.data.map((channel) => ({
    id: channel.id,
    name: channel.name,
    topic: channel.topic,
    members: membersResult.data.map((member) => member.user_id),
    unread: 0
  }));
  const messages = {};
  channels.forEach((channel) => { messages[`channel:${channel.id}`] = []; });
  messagesResult.data.forEach((message) => {
    if (!messages[message.conversation_key]) messages[message.conversation_key] = [];
    messages[message.conversation_key].push(mapBackendMessage(message));
  });
  const dms = membersResult.data
    .filter((member) => member.user_id !== authUser.id)
    .map((member) => ({ id: member.user_id, unread: 0 }));
  dms.forEach((dm) => {
    const key = `dm:${[authUser.id, dm.id].sort().join(":")}`;
    if (!messages[key]) messages[key] = [];
  });
  const currentChannel = channels.some((channel) => channel.id === preferences.current?.id)
    ? preferences.current.id
    : (channels[0]?.id || "general");
  state = {
    ...structuredClone(initialState),
    ...preferences,
    role: roleLabel(membershipResult.data.role),
    current: { type: "channel", id: currentChannel },
    channels,
    dms,
    messages,
    tasks: tasksResult.data.map(mapBackendTask),
    events: eventsResult.data.map(mapBackendEvent),
    selectedEventId: null
  };
  ensureSelectedItem();
}

async function persistBackend(operation) {
  if (!supabaseClient) return;
  const result = await operation;
  if (result.error) {
    showToast(`Update was not saved: ${result.error.message}`);
    await loadSharedWorkspace();
    renderAll();
  }
}

function subscribeToWorkspace() {
  if (!supabaseClient || !workspaceId) return;
  if (realtimeSubscription) supabaseClient.removeChannel(realtimeSubscription);
  realtimeSubscription = supabaseClient.channel(`saywork:${workspaceId}`);
  ["channels", "tasks", "events", "messages"].forEach((table) => {
    realtimeSubscription.on("postgres_changes", { event: "*", schema: "public", table, filter: `workspace_id=eq.${workspaceId}` }, () => {
      clearTimeout(refreshTimer);
      refreshTimer = setTimeout(async () => {
        await loadSharedWorkspace();
        renderAll();
      }, 150);
    });
  });
  realtimeSubscription.subscribe();
}

async function beginLiveSession(session) {
  authUser = session.user;
  try {
    await loadSharedWorkspace();
    setLiveScreen(true);
    els.pilotBadge.textContent = "Live beta";
    els.signOutButton.classList.remove("hidden");
    $("resetDemoButton").classList.add("hidden");
    renderAll();
    subscribeToWorkspace();
  } catch (error) {
    setLiveScreen(false);
    setAuthError(error.message);
    await supabaseClient.auth.signOut();
  }
}

async function initializeApplication() {
  if (!liveConfigured) {
    els.pilotBadge.textContent = "Demo preview";
    renderAll();
    return;
  }
  setLiveScreen(false);
  try {
    await loadSupabaseLibrary();
    supabaseClient = window.supabase.createClient(config.supabaseUrl, config.supabasePublishableKey);
    const sessionResult = await supabaseClient.auth.getSession();
    if (sessionResult.data.session) await beginLiveSession(sessionResult.data.session);
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      if (session && (!authUser || session.user.id !== authUser.id)) beginLiveSession(session);
      if (!session) {
        authUser = null;
        setLiveScreen(false);
      }
    });
  } catch (error) {
    setAuthError(error.message);
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function formatText(text) {
  return escapeHtml(text).replace(/@([A-Z][A-Za-z]+(?:\s[A-Z][A-Za-z]+)?)/g, '<span class="mention">@$1</span>');
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function avatar(userId, className = "avatar") {
  const user = people[userId] || { name: "Member", initials: "TM", color: "#126777" };
  return `<span class="${className}" style="background:${user.color}">${user.initials}</span>`;
}

function parseDate(iso) {
  return new Date(`${iso}T12:00:00Z`);
}

function dateISO(date) {
  return date.toISOString().slice(0, 10);
}

function addDays(iso, count) {
  const date = parseDate(iso);
  date.setUTCDate(date.getUTCDate() + count);
  return dateISO(date);
}

function formatDate(iso, options = { month: "short", day: "numeric" }) {
  return new Intl.DateTimeFormat("en-US", { ...options, timeZone: "UTC" }).format(parseDate(iso));
}

function monthTitle(iso) {
  return formatDate(iso, { month: "long", year: "numeric" });
}

function activeChannel() {
  return state.channels.find((channel) => channel.id === state.current.id) || state.channels[1];
}

function activeKey() {
  if (state.current.type === "dm" && supabaseClient && authUser) {
    return `dm:${[authUser.id, state.current.id].sort().join(":")}`;
  }
  return `${state.current.type}:${state.current.id}`;
}

function dueLabel(date) {
  if (date === TODAY) return "Today";
  if (date === addDays(TODAY, 1)) return "Tomorrow";
  return formatDate(date);
}

function taskEntry(task) {
  return {
    id: `task:${task.id}`,
    taskId: task.id,
    channelId: task.channelId,
    title: task.title,
    type: "task",
    date: task.dueDate,
    time: "Due date",
    recurrence: "Does not repeat",
    visibility: "project",
    owner: task.assignee,
    participants: [task.assignee],
    reminder: "On due date",
    checklist: task.checklist || [],
    comments: task.comments || [],
    source: "task"
  };
}

function eventOccurrences(event) {
  if (event.recurrence === "Does not repeat") return [event];
  const occurrences = [];
  for (let offset = 0; offset <= 70; offset += 1) {
    const iso = addDays(event.date, offset);
    const date = parseDate(iso);
    const weekday = date.getUTCDay();
    const matches =
      (event.recurrence === "Weekdays" && weekday >= 1 && weekday <= 5) ||
      (event.recurrence === "Weekly" && offset % 7 === 0) ||
      (event.recurrence === "Monthly" && date.getUTCDate() === parseDate(event.date).getUTCDate());
    if (matches) {
      occurrences.push({
        ...event,
        id: offset === 0 ? event.id : `${event.id}@${iso}`,
        baseId: event.id,
        date: iso
      });
    }
  }
  return occurrences;
}

function baseCalendarItems(channelId = activeChannel().id) {
  return [
    ...state.events.filter((event) => event.channelId === channelId),
    ...state.tasks.filter((task) => task.channelId === channelId).map(taskEntry)
  ];
}

function calendarItems(channelId = activeChannel().id) {
  return [
    ...state.events.filter((event) => event.channelId === channelId).flatMap(eventOccurrences),
    ...state.tasks.filter((task) => task.channelId === channelId).map(taskEntry)
  ].sort((left, right) => left.date.localeCompare(right.date) || left.time.localeCompare(right.time));
}

function getSelectedItem() {
  return calendarItems().find((item) => item.id === state.selectedEventId);
}

function ensureSelectedItem() {
  const items = calendarItems();
  if (!items.some((item) => item.id === state.selectedEventId)) {
    state.selectedEventId = items[0]?.id || null;
  }
}

function canViewItem(item) {
  if (!item) return false;
  if (item.visibility === "management") return state.role === "Admin" || state.role === "Project Manager";
  if (item.visibility === "private") return item.owner === currentUserKey() || state.role === "Admin";
  return true;
}

function canManageSchedule() {
  return state.role === "Admin" || state.role === "Project Manager";
}

function itemTitle(item) {
  return canViewItem(item) ? item.title : "Private event";
}

function renderNavigation() {
  els.channelList.innerHTML = state.channels.map((channel) => `
    <button class="channel-item ${state.current.type === "channel" && state.current.id === channel.id ? "active" : ""}" data-channel="${channel.id}">
      <span class="channel-prefix">▦</span>
      <span>${escapeHtml(channel.name)}</span>
      ${channel.unread ? `<span class="unread">${channel.unread}</span>` : ""}
    </button>
  `).join("");
  els.dmList.innerHTML = state.dms.map((dm) => {
    const user = people[dm.id];
    return `
      <button class="channel-item ${state.current.type === "dm" && state.current.id === dm.id ? "active" : ""}" data-dm="${dm.id}">
        <span class="status-dot ${user.online ? "" : "away"}"></span>
        <span>${user.name}</span>
        ${dm.unread ? `<span class="unread">${dm.unread}</span>` : ""}
      </button>
    `;
  }).join("");
  const online = supabaseClient
    ? [[currentUserKey(), currentProfile()], ...state.dms.map((dm) => [dm.id, people[dm.id]])]
    : Object.entries(people).filter(([id, person]) => id !== "ak" && person.online);
  $("onlineCount").textContent = online.length;
  $("teamSizeLabel").textContent = supabaseClient ? `of ${online.length} pilot member${online.length === 1 ? "" : "s"}` : "of 14 teammates";
  $("presenceStack").innerHTML = online.slice(0, 3).map(([id]) => avatar(id, "tiny-avatar")).join("");
  $("activityCount").textContent = unreadCount() || "";
  $("taskCount").textContent = state.tasks.filter((task) => task.assignee === "ak" && task.status !== "done").length;
  els.roleLabel.textContent = state.role;
  document.querySelectorAll(".quick-item").forEach((button) => {
    const selected = button.dataset.view === state.mainView ||
      (button.dataset.view === "tasks" && state.mainView === "projects" && state.panelMode === "mine");
    button.classList.toggle("active", selected);
  });
}

function unreadCount() {
  return state.channels.reduce((sum, channel) => sum + channel.unread, 0) +
    state.dms.reduce((sum, dm) => sum + dm.unread, 0);
}

function renderViewVisibility() {
  els.calendarView.classList.toggle("hidden", state.mainView !== "calendar");
  els.projectView.classList.toggle("hidden", state.mainView !== "projects");
  els.chatView.classList.toggle("hidden", state.mainView !== "activity");
}

function renderCalendar() {
  const channel = activeChannel();
  const typeTotals = baseCalendarItems().reduce((totals, item) => {
    totals[item.type] = (totals[item.type] || 0) + 1;
    return totals;
  }, {});
  els.calendarTitle.textContent = `# ${channel.name}`;
  els.calendarDescription.textContent = `${channel.topic} - one shared schedule for this project`;
  els.calendarMembers.innerHTML = channel.members.slice(0, 4).map((id) => avatar(id)).join("");
  els.calendarPeriod.textContent = state.calendarMode === "week"
    ? `${formatDate(weekStart(state.focusDate), { month: "short", day: "numeric" })} - ${formatDate(addDays(weekStart(state.focusDate), 6), { month: "short", day: "numeric", year: "numeric" })}`
    : monthTitle(state.calendarDate);
  document.querySelectorAll("[data-calendar-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.calendarMode === state.calendarMode);
  });
  els.calendarLegend.innerHTML = Object.entries(eventTypes).map(([key, type]) => `
    <span class="legend-item type-${key}"><b></b>${type.label}${typeTotals[key] ? ` (${typeTotals[key]})` : ""}</span>
  `).join("");
  if (state.calendarMode === "month") renderMonthCalendar();
  if (state.calendarMode === "week") renderWeekCalendar();
  if (state.calendarMode === "agenda") renderAgendaCalendar();
}

function eventPill(item) {
  const locked = !canViewItem(item);
  const recurring = item.recurrence !== "Does not repeat" ? " ↻" : "";
  return `
    <button class="calendar-event type-${item.type} ${locked ? "locked" : ""} ${state.selectedEventId === item.id ? "selected" : ""}"
      data-event-id="${item.id}" aria-label="${escapeHtml(itemTitle(item))}">
      <b>${eventTypes[item.type].icon}</b><span>${escapeHtml(itemTitle(item))}${recurring}</span>
    </button>
  `;
}

function renderMonthCalendar() {
  const start = parseDate(state.calendarDate);
  const dayOffset = (start.getUTCDay() + 6) % 7;
  const gridStart = addDays(dateISO(start), -dayOffset);
  const items = calendarItems();
  const weekdays = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const cells = Array.from({ length: 42 }, (_, index) => {
    const iso = addDays(gridStart, index);
    const date = parseDate(iso);
    const sameMonth = date.getUTCMonth() === start.getUTCMonth();
    const dayItems = items.filter((item) => item.date === iso);
    return `
      <div class="calendar-day ${sameMonth ? "" : "outside"} ${iso === TODAY ? "today" : ""}">
        <span class="day-number">${date.getUTCDate()}</span>
        ${dayItems.slice(0, 3).map(eventPill).join("")}
        ${dayItems.length > 3 ? `<span class="more-events">+${dayItems.length - 3} more</span>` : ""}
      </div>
    `;
  }).join("");
  els.calendarContent.innerHTML = `
    <div class="month-grid">
      ${weekdays.map((day) => `<div class="weekday">${day}</div>`).join("")}
      ${cells}
    </div>
  `;
}

function weekStart(iso) {
  const date = parseDate(iso);
  const offset = (date.getUTCDay() + 6) % 7;
  return addDays(iso, -offset);
}

function renderWeekCalendar() {
  const firstDay = weekStart(state.focusDate);
  const items = calendarItems();
  const days = Array.from({ length: 7 }, (_, index) => addDays(firstDay, index));
  els.calendarContent.innerHTML = `
    <div class="week-grid">
      ${days.map((iso) => `
        <section class="week-day ${iso === TODAY ? "today" : ""}">
          <header><strong>${formatDate(iso, { weekday: "short" })}</strong><span>${formatDate(iso, { day: "numeric" })}</span></header>
          <div class="week-events">
            ${items.filter((item) => item.date === iso).map((item) => `
              <div class="timed-event"><time>${escapeHtml(item.time)}</time>${eventPill(item)}</div>
            `).join("") || '<p class="no-plans">No plans</p>'}
          </div>
        </section>
      `).join("")}
    </div>
  `;
}

function renderAgendaCalendar() {
  const prefix = state.calendarDate.slice(0, 7);
  const items = calendarItems().filter((item) => item.date.startsWith(prefix));
  const dates = [...new Set(items.map((item) => item.date))];
  els.calendarContent.innerHTML = `
    <div class="agenda-list">
      ${dates.length ? dates.map((date) => `
        <section class="agenda-day">
          <div class="agenda-date">
            <strong>${formatDate(date, { weekday: "short" })}</strong>
            <span>${formatDate(date, { month: "short", day: "numeric" })}</span>
          </div>
          <div class="agenda-events">
            ${items.filter((item) => item.date === date).map((item) => `
              <article class="agenda-row">
                <time>${escapeHtml(item.time)}</time>
                ${eventPill(item)}
                <span class="privacy-tag">${escapeHtml(item.visibility)}</span>
              </article>
            `).join("")}
          </div>
        </section>
      `).join("") : '<p class="empty-state">Nothing scheduled for this project in this month.</p>'}
    </div>
  `;
}

function renderCalendarPanel() {
  ensureSelectedItem();
  const item = getSelectedItem();
  els.panelEyebrow.textContent = "Schedule Detail";
  els.panelTitle.textContent = item ? itemTitle(item) : "No event selected";
  if (!item) {
    els.panelContent.innerHTML = '<p class="empty-state">Add an event or task to begin planning.</p>';
    return;
  }
  if (!canViewItem(item)) {
    els.panelContent.innerHTML = `
      <div class="locked-panel">
        <span class="lock-mark">Private</span>
        <h3>Restricted event</h3>
        <p>This event is only visible to its owner or approved roles.</p>
        <button class="secondary-button" data-open-access>Review access rules</button>
      </div>
    `;
    return;
  }
  const linkedTask = item.source === "task" ? item.taskId : item.linkedTaskId;
  els.panelContent.innerHTML = `
    <section class="event-summary">
      <div class="event-type type-${item.type}"><b></b>${eventTypes[item.type].label}</div>
      <p class="event-date"><strong>${formatDate(item.date, { weekday: "long", month: "long", day: "numeric" })}</strong><span>${escapeHtml(item.time)}</span></p>
      <div class="event-meta">
        <p><strong>Reminder</strong>${escapeHtml(item.reminder)} - in app</p>
        <p><strong>Repeats</strong>${escapeHtml(item.recurrence)}</p>
        <p><strong>Visibility</strong>${escapeHtml(capitalize(item.visibility))}</p>
      </div>
      <div class="participants">${item.participants.map((id) => avatar(id, "tiny-avatar")).join("")}<span>${item.participants.map((id) => escapeHtml(people[id].name)).join(", ")}</span></div>
      ${linkedTask ? `<button class="secondary-button wide-action" data-show-linked-task="${linkedTask}">View linked task</button>` : `<button class="primary-button wide-action" data-convert-event="${item.baseId || item.id}">Convert to task</button>`}
    </section>
    <section class="detail-block">
      <div class="detail-heading"><h3>Checklist</h3><span>${item.checklist.filter((entry) => typeof entry === "object" && entry.done).length}/${item.checklist.length}</span></div>
      ${item.checklist.length ? item.checklist.map((entry, index) => {
        const label = typeof entry === "object" ? entry.label : entry;
        const done = typeof entry === "object" && entry.done;
        return `<label class="check-item"><input type="checkbox" data-check-item="${item.id}" data-check-index="${index}" ${done ? "checked" : ""}>${escapeHtml(label)}</label>`;
      }).join("") : '<p class="muted-note">No checklist items.</p>'}
    </section>
    <section class="detail-block discussion">
      <div class="detail-heading"><h3>Discussion</h3><span>${item.comments.length}</span></div>
      ${item.comments.map((comment) => `<div class="event-comment">${avatar(comment.author, "tiny-avatar")}<div><strong>${escapeHtml(people[comment.author].name)}</strong><p>${escapeHtml(comment.text)}</p></div></div>`).join("")}
      <form class="event-reply" id="eventReplyForm">
        <input id="eventReplyInput" placeholder="Comment on this event" required>
        <button class="primary-button" type="submit">Post</button>
      </form>
    </section>
  `;
  $("eventReplyForm").addEventListener("submit", submitEventReply);
}

function renderProjects() {
  const channel = activeChannel();
  const tasks = state.panelMode === "mine"
    ? state.tasks.filter((task) => task.assignee === "ak")
    : state.tasks.filter((task) => task.channelId === channel.id);
  const items = calendarItems(channel.id);
  const summaryItems = baseCalendarItems(channel.id);
  const done = tasks.filter((task) => task.status === "done").length;
  els.projectTitle.textContent = state.panelMode === "mine" ? "My work" : `# ${channel.name}`;
  els.projectDescription.textContent = state.panelMode === "mine"
    ? "Tasks assigned to Ava across project calendars"
    : "Board, dependencies and upcoming schedule";
  els.projectContent.innerHTML = `
    <div class="project-stats">
      <article><strong>${tasks.length}</strong><span>Tasks</span></article>
      <article><strong>${done}/${tasks.length}</strong><span>Complete</span></article>
      <article><strong>${summaryItems.filter((item) => item.type === "milestone").length}</strong><span>Milestones</span></article>
      <article><strong>${summaryItems.filter((item) => item.date >= TODAY).length}</strong><span>Upcoming</span></article>
    </div>
    <div class="board-section">
      <div class="section-title"><h3>Task Board</h3><span>Due dates sync automatically to Calendar</span></div>
      <div class="kanban">
        ${["todo", "progress", "done"].map((status) => renderColumn(status, tasks)).join("")}
      </div>
    </div>
    <div class="timeline-section">
      <div class="section-title"><h3>Schedule Timeline</h3><span>Milestones, deadlines and dependencies</span></div>
      <div class="timeline">
        ${items.filter((item) => item.date >= TODAY).slice(0, 7).map((item) => `
          <button class="timeline-item type-${item.type}" data-project-event="${item.id}">
            <time>${formatDate(item.date)}</time><b>${eventTypes[item.type].label}</b><span>${escapeHtml(itemTitle(item))}</span>
          </button>
        `).join("")}
      </div>
    </div>
  `;
}

function renderColumn(status, tasks) {
  const labels = { todo: "To do", progress: "In progress", done: "Done" };
  const filtered = tasks.filter((task) => task.status === status);
  return `
    <section class="kanban-column">
      <header><strong>${labels[status]}</strong><span>${filtered.length}</span></header>
      ${filtered.map((task) => `
        <article class="board-card">
          <span class="priority priority-${task.priority.toLowerCase()}">${escapeHtml(task.priority)}</span>
          <h4>${escapeHtml(task.title)}</h4>
          ${task.dependency ? `<p>After: ${escapeHtml(task.dependency)}</p>` : ""}
          <div>
            ${avatar(task.assignee, "tiny-avatar")}
            <button class="date-link" data-task-event="task:${task.id}">${escapeHtml(dueLabel(task.dueDate))}</button>
          </div>
          <button class="board-advance task-status ${status}" data-task-cycle="${task.id}" data-next-status="${status === "todo" ? "progress" : status === "progress" ? "done" : "todo"}">${labels[status]} -></button>
        </article>
      `).join("") || '<p class="column-empty">No tasks</p>'}
    </section>
  `;
}

function renderProjectPanel() {
  const channel = activeChannel();
  const tasks = state.tasks.filter((task) => task.channelId === channel.id);
  const done = tasks.filter((task) => task.status === "done").length;
  const milestones = state.events.filter((event) => event.channelId === channel.id && event.type === "milestone");
  els.panelEyebrow.textContent = "Delivery";
  els.panelTitle.textContent = "Overview";
  els.panelContent.innerHTML = `
    <div class="progress-card">
      <h3>${escapeHtml(channel.name.replaceAll("-", " "))}</h3>
      <div class="progress-label"><span>${done} of ${tasks.length} complete</span><strong>${tasks.length ? Math.round(done / tasks.length * 100) : 0}%</strong></div>
      <div class="progress"><span style="width:${tasks.length ? Math.round(done / tasks.length * 100) : 0}%"></span></div>
    </div>
    <section class="task-section project-side">
      <div class="task-heading"><h3>Milestones</h3></div>
      ${milestones.map((event) => `<button class="milestone-card" data-panel-event="${event.id}"><strong>${escapeHtml(event.title)}</strong><span>${formatDate(event.date)}</span></button>`).join("") || '<p class="muted-note">No milestones created.</p>'}
      <div class="project-settings">
        <h3>Controls</h3>
        <p><strong>Role:</strong> ${escapeHtml(state.role)}</p>
        <p><strong>Pilot:</strong> Internal calendar only</p>
        <p><strong>Storage:</strong> This device until backend setup</p>
        <button class="secondary-button wide-action" data-open-access>Manage access</button>
      </div>
    </section>
  `;
}

function renderChatHeader() {
  let name;
  let description;
  let members;
  if (state.current.type === "channel") {
    const channel = activeChannel();
    name = `# ${channel.name}`;
    description = channel.topic;
    members = channel.members;
    els.messageInput.placeholder = `Message #${channel.name}`;
    els.star.hidden = false;
    els.star.classList.toggle("starred", state.starred.includes(channel.id));
    els.star.textContent = state.starred.includes(channel.id) ? "★" : "☆";
  } else {
    const person = people[state.current.id];
    name = person.name;
    description = person.online ? "Active now" : "Away";
    members = ["ak", state.current.id];
    els.messageInput.placeholder = `Message ${person.name}`;
    els.star.hidden = true;
  }
  els.viewTitle.textContent = name;
  els.viewDescription.textContent = description;
  els.memberAvatars.innerHTML = members.slice(0, 4).map((id) => avatar(id)).join("");
}

function renderMessages(scrollMode = "preserve") {
  const previousTop = els.messageStream.scrollTop;
  const messages = state.messages[activeKey()] || [];
  if (!messages.length) {
    els.messageStream.innerHTML = '<div class="empty-state">No messages yet. Start the conversation.</div>';
    return;
  }
  els.messageStream.innerHTML = `<div class="date-divider">Today</div>${messages.map(renderMessage).join("")}`;
  if (scrollMode === "bottom") els.messageStream.scrollTop = els.messageStream.scrollHeight;
  if (scrollMode === "top") els.messageStream.scrollTop = 0;
  if (scrollMode === "preserve") els.messageStream.scrollTop = previousTop;
}

function renderMessage(message) {
  const person = people[message.author];
  const reactions = message.reactions.map((reaction, index) => `
    <button class="reaction ${reaction.mine ? "mine" : ""}" data-react="${message.id}" data-reaction="${index}">${reaction.emoji} ${reaction.count}</button>
  `).join("");
  return `
    <article class="message">
      ${avatar(message.author)}
      <div class="message-body">
        <div class="message-meta"><strong>${escapeHtml(person.name)}</strong><time>${escapeHtml(message.time)}</time></div>
        <p class="message-text">${formatText(message.text)}</p>
        ${reactions ? `<div class="reactions">${reactions}</div>` : ""}
        ${message.replies.length ? `<button class="thread-link" data-thread="${message.id}">${message.replies.length} replies - View thread</button>` : ""}
      </div>
      <div class="message-tools"><button title="React" data-add-reaction="${message.id}">+</button><button title="Reply" data-thread="${message.id}">Reply</button></div>
    </article>
  `;
}

function renderChatPanel() {
  if (state.threadId) {
    renderThread();
    return;
  }
  const showProject = state.current.type === "channel" && state.panelMode !== "mine";
  const tasks = showProject
    ? state.tasks.filter((task) => task.channelId === state.current.id)
    : state.tasks.filter((task) => task.assignee === "ak");
  const completed = tasks.filter((task) => task.status === "done").length;
  const title = showProject ? activeChannel().name.replaceAll("-", " ") : "Personal priorities";
  els.panelEyebrow.textContent = showProject ? "Project" : "Tasks";
  els.panelTitle.textContent = "Tasks";
  els.panelContent.innerHTML = `
    <div class="progress-card">
      <h3>${escapeHtml(capitalize(title))}</h3>
      <div class="progress-label"><span>${completed} of ${tasks.length} complete</span><strong>${tasks.length ? Math.round(completed / tasks.length * 100) : 0}%</strong></div>
      <div class="progress"><span style="width:${tasks.length ? Math.round(completed / tasks.length * 100) : 0}%"></span></div>
    </div>
    <section class="task-section">
      <div class="task-heading"><h3>${showProject ? "Channel Tasks" : "Assigned To Me"}</h3><button class="add-task" data-add-task>+ Add task</button></div>
      ${tasks.length ? tasks.map(renderTask).join("") : '<p class="empty-state">No tasks in this view.</p>'}
    </section>
  `;
}

function renderTask(task) {
  const labels = { todo: "To do", progress: "In progress", done: "Done" };
  const nextStatus = { todo: "progress", progress: "done", done: "todo" };
  return `
    <article class="task-card">
      <h4>${escapeHtml(task.title)}</h4>
      <div class="task-details">
        <button class="task-status ${task.status}" data-task-cycle="${task.id}" data-next-status="${nextStatus[task.status]}">${labels[task.status]}</button>
        <button class="task-due" data-open-task-calendar="${task.id}">${avatar(task.assignee, "tiny-avatar")} ${escapeHtml(dueLabel(task.dueDate))}</button>
      </div>
    </article>
  `;
}

function renderThread() {
  const parent = (state.messages[activeKey()] || []).find((message) => message.id === state.threadId);
  if (!parent) {
    state.threadId = null;
    renderChatPanel();
    return;
  }
  els.panelEyebrow.textContent = "Conversation";
  els.panelTitle.textContent = "Thread";
  els.panelContent.innerHTML = `
    <section class="thread-panel">
      <div class="thread-parent"><div class="message-meta"><strong>${escapeHtml(people[parent.author].name)}</strong><time>${escapeHtml(parent.time)}</time></div><p class="message-text">${formatText(parent.text)}</p></div>
      ${parent.replies.map((reply) => `<div class="thread-reply"><div class="message-meta"><strong>${escapeHtml(people[reply.author].name)}</strong><time>${escapeHtml(reply.time)}</time></div><span>${formatText(reply.text)}</span></div>`).join("")}
      <form class="thread-compose" id="threadForm"><input id="threadInput" placeholder="Reply in thread" required><button class="primary-button" type="submit">Send</button></form>
    </section>
  `;
  $("threadForm").addEventListener("submit", submitThreadReply);
}

function renderPanel() {
  if (state.mainView === "calendar") renderCalendarPanel();
  if (state.mainView === "projects") renderProjectPanel();
  if (state.mainView === "activity") renderChatPanel();
}

function renderAll() {
  renderNavigation();
  renderViewVisibility();
  renderChatHeader();
  renderMessages("top");
  if (state.mainView === "calendar") renderCalendar();
  if (state.mainView === "projects") renderProjects();
  renderPanel();
  saveState();
}

function setMainView(view) {
  state.mainView = view;
  state.threadId = null;
  if ((view === "calendar" || view === "projects") && state.current.type !== "channel") {
    state.current = { type: "channel", id: "product-launch" };
  }
  if (view !== "projects") state.panelMode = "project";
  renderAll();
}

function switchChannel(id, view = "calendar") {
  state.current = { type: "channel", id };
  state.mainView = view;
  state.panelMode = "project";
  state.threadId = null;
  state.channels.find((channel) => channel.id === id).unread = 0;
  ensureSelectedItem();
  clearSearch();
  closeSidebar();
  renderAll();
}

function switchDirectMessage(id) {
  state.current = { type: "dm", id };
  state.mainView = "activity";
  state.threadId = null;
  state.dms.find((dm) => dm.id === id).unread = 0;
  clearSearch();
  closeSidebar();
  renderAll();
}

function selectCalendarItem(id) {
  state.selectedEventId = id;
  state.mainView = "calendar";
  renderCalendar();
  renderPanel();
  saveState();
  els.focusPanel.classList.add("open");
}

function taskDatabaseRow(task) {
  return {
    id: task.id,
    workspace_id: workspaceId,
    channel_id: task.channelId,
    title: task.title,
    assignee_key: task.assignee,
    assignee_id: people[task.assignee]?.userId || null,
    due_date: task.dueDate,
    status: task.status,
    priority: task.priority,
    dependency: task.dependency || "",
    comments: task.comments || [],
    checklist: task.checklist || [],
    created_by: authUser?.id || null
  };
}

function eventDatabaseRow(event) {
  return {
    id: event.id,
    workspace_id: workspaceId,
    channel_id: event.channelId,
    title: event.title,
    event_type: event.type,
    event_date: event.date,
    event_time: event.time,
    recurrence: event.recurrence,
    visibility: event.visibility,
    owner_key: event.owner,
    owner_id: authUser?.id || null,
    participant_keys: event.participants,
    participant_ids: userIdsFromKeys(event.participants),
    reminder: event.reminder,
    checklist: event.checklist || [],
    comments: event.comments || [],
    linked_task_id: event.linkedTaskId || null,
    created_by: authUser?.id || null
  };
}

function messageDatabaseRow(message) {
  const user = currentProfile();
  return {
    id: message.id,
    workspace_id: workspaceId,
    conversation_key: activeKey(),
    channel_id: state.current.type === "channel" ? state.current.id : null,
    dm_members: state.current.type === "dm" ? [authUser.id, state.current.id] : [],
    author_key: currentUserKey(),
    author_id: authUser.id,
    author_name: user.name,
    author_initials: user.initials,
    author_color: user.color,
    body: message.text,
    sent_label: message.time,
    reactions: message.reactions,
    replies: message.replies
  };
}

function updateTask(taskId, status) {
  const task = state.tasks.find((entry) => entry.id === taskId);
  if (!task) return;
  task.status = status;
  renderNavigation();
  if (state.mainView === "calendar") renderCalendar();
  if (state.mainView === "projects") renderProjects();
  renderPanel();
  saveState();
  if (supabaseClient) {
    persistBackend(supabaseClient.from("tasks").update({ status }).eq("workspace_id", workspaceId).eq("id", taskId));
  }
  showToast(`Task moved to ${status === "progress" ? "In progress" : capitalize(status)}`);
}

function submitMessage(event) {
  event.preventDefault();
  const text = els.messageInput.value.trim();
  if (!text) return;
  if (!state.messages[activeKey()]) state.messages[activeKey()] = [];
  const message = { id: `m${Date.now()}`, author: currentUserKey(), time: "Now", text, reactions: [], replies: [] };
  state.messages[activeKey()].push(message);
  els.messageInput.value = "";
  renderMessages("bottom");
  saveState();
  if (supabaseClient) persistBackend(supabaseClient.from("messages").insert(messageDatabaseRow(message)));
}

function submitThreadReply(event) {
  event.preventDefault();
  const text = $("threadInput").value.trim();
  if (!text) return;
  const message = state.messages[activeKey()].find((entry) => entry.id === state.threadId);
  message.replies.push({ author: currentUserKey(), time: "Now", text });
  renderMessages();
  renderPanel();
  saveState();
  if (supabaseClient) {
    persistBackend(supabaseClient.from("messages").update({ replies: message.replies }).eq("workspace_id", workspaceId).eq("id", message.id));
  }
}

function submitEventReply(event) {
  event.preventDefault();
  const text = $("eventReplyInput").value.trim();
  if (!text) return;
  const item = getSelectedItem();
  const target = item.source === "task"
    ? state.tasks.find((task) => task.id === item.taskId)
    : state.events.find((calendarEvent) => calendarEvent.id === (item.baseId || item.id));
  if (!target.comments) target.comments = [];
  target.comments.push({ author: currentUserKey(), time: "Now", text });
  renderPanel();
  saveState();
  if (supabaseClient) {
    const functionName = item.source === "task" ? "saywork_add_task_comment" : "saywork_add_event_comment";
    const args = item.source === "task"
      ? { target_workspace: workspaceId, target_task_id: target.id, comment_body: text }
      : { target_workspace: workspaceId, target_event_id: target.id, comment_body: text };
    persistBackend(supabaseClient.rpc(functionName, args));
  }
  showToast("Comment posted in event discussion");
}

function toggleReaction(messageId, reactionIndex) {
  const message = state.messages[activeKey()].find((entry) => entry.id === messageId);
  const reaction = message.reactions[reactionIndex];
  reaction.count += reaction.mine ? -1 : 1;
  reaction.mine = !reaction.mine;
  if (!reaction.count) message.reactions.splice(reactionIndex, 1);
  renderMessages();
  saveState();
  if (supabaseClient) {
    persistBackend(supabaseClient.from("messages").update({ reactions: message.reactions }).eq("workspace_id", workspaceId).eq("id", message.id));
  }
}

function addReaction(messageId) {
  const message = state.messages[activeKey()].find((entry) => entry.id === messageId);
  const existing = message.reactions.find((reaction) => reaction.emoji === "👍");
  if (existing) {
    existing.count += existing.mine ? 0 : 1;
    existing.mine = true;
  } else {
    message.reactions.push({ emoji: "👍", count: 1, mine: true });
  }
  renderMessages();
  saveState();
  if (supabaseClient) {
    persistBackend(supabaseClient.from("messages").update({ reactions: message.reactions }).eq("workspace_id", workspaceId).eq("id", message.id));
  }
}

function openThread(messageId) {
  state.threadId = messageId;
  renderPanel();
  els.focusPanel.classList.add("open");
}

function convertEventToTask(eventId) {
  if (!canManageSchedule()) {
    showToast("Only Admins and Project Managers can convert scheduled work.");
    return;
  }
  const event = state.events.find((entry) => entry.id === eventId);
  if (!event || event.linkedTaskId) return;
  const task = {
    id: `t${Date.now()}`,
    channelId: event.channelId,
    title: event.title,
    assignee: event.participants[0] || currentUserKey(),
    dueDate: event.date,
    status: "todo",
    priority: event.type === "milestone" || event.type === "deadline" ? "High" : "Medium",
    dependency: "",
    comments: [],
    checklist: event.checklist.map((item) => typeof item === "object" ? item : { label: item, done: false })
  };
  state.tasks.push(task);
  event.linkedTaskId = task.id;
  renderAll();
  if (supabaseClient) {
    persistBackend(Promise.all([
      supabaseClient.from("tasks").insert(taskDatabaseRow(task)),
      supabaseClient.from("events").update({ linked_task_id: task.id }).eq("workspace_id", workspaceId).eq("id", event.id)
    ]).then((results) => results.find((result) => result.error) || { error: null }));
  }
  showToast("Event converted to a linked task");
}

function toggleChecklist(itemId, index, checked) {
  const item = calendarItems().find((entry) => entry.id === itemId);
  const target = item.source === "task"
    ? state.tasks.find((task) => task.id === item.taskId)
    : state.events.find((event) => event.id === (item.baseId || item.id));
  const current = target.checklist[index];
  target.checklist[index] = { label: typeof current === "object" ? current.label : current, done: checked };
  renderPanel();
  saveState();
  if (supabaseClient) {
    const table = item.source === "task" ? "tasks" : "events";
    persistBackend(supabaseClient.from(table).update({ checklist: target.checklist }).eq("workspace_id", workspaceId).eq("id", target.id));
  }
}

function clearSearch() {
  els.searchInput.value = "";
  els.searchResults.classList.add("hidden");
}

function runSearch(query) {
  const term = query.trim().toLowerCase();
  if (!term) {
    els.searchResults.classList.add("hidden");
    return;
  }
  const results = [];
  state.events.forEach((event) => {
    if (event.title.toLowerCase().includes(term) && canViewItem(event)) results.push({ type: "event", event });
  });
  state.tasks.forEach((task) => {
    if (task.title.toLowerCase().includes(term)) results.push({ type: "task", task });
  });
  Object.entries(state.messages).forEach(([key, messages]) => {
    messages.forEach((message) => {
      if (message.text.toLowerCase().includes(term)) results.push({ type: "message", key, message });
    });
  });
  els.searchResults.classList.remove("hidden");
  els.searchResults.innerHTML = `
    <h3>${results.length} result${results.length === 1 ? "" : "s"} for "${escapeHtml(query)}"</h3>
    ${results.length ? results.slice(0, 8).map((result) => {
      if (result.type === "event") return `<button class="result" data-result-event="${result.event.id}" data-result-channel="${result.event.channelId}"><strong>Event - ${escapeHtml(result.event.title)}</strong><p>${formatDate(result.event.date)} in #${escapeHtml(result.event.channelId)}</p></button>`;
      if (result.type === "task") return `<button class="result" data-result-task="${result.task.id}" data-result-channel="${result.task.channelId}"><strong>Task - ${escapeHtml(result.task.title)}</strong><p>Due ${formatDate(result.task.dueDate)} in #${escapeHtml(result.task.channelId)}</p></button>`;
      return `<button class="result" data-result-key="${result.key}"><strong>Message in ${escapeHtml(result.key.replace("channel:", "#").replace("dm:", "DM: "))}</strong><p>${escapeHtml(result.message.text)}</p></button>`;
    }).join("") : '<p class="empty-state">Nothing matched your search.</p>'}
  `;
}

function eventFormFields() {
  const channelId = state.current.type === "channel" ? state.current.id : "product-launch";
  return `
    <label class="field">Event title<input name="title" placeholder="Sprint planning meeting" required></label>
    <div class="field-row">
      <label class="field">Type<select name="type">${Object.entries(eventTypes).filter(([type]) => type !== "task").map(([type, entry]) => `<option value="${type}">${entry.label}</option>`).join("")}</select></label>
      <label class="field">Date<input name="date" type="date" value="${TODAY}" required></label>
    </div>
    <div class="field-row">
      <label class="field">Time<input name="time" value="10:00 AM"></label>
      <label class="field">Calendar<select name="channelId">${state.channels.map((channel) => `<option value="${channel.id}" ${channel.id === channelId ? "selected" : ""}># ${channel.name}</option>`).join("")}</select></label>
    </div>
    <div class="field-row">
      <label class="field">Visibility<select name="visibility"><option value="project">Project calendar</option><option value="private">Private / availability</option><option value="management">Management only</option></select></label>
      <label class="field">Repeats<select name="recurrence"><option>Does not repeat</option><option>Weekdays</option><option>Weekly</option><option>Monthly</option></select></label>
    </div>
    <label class="field">In-app reminder<select name="reminder"><option>10 minutes before</option><option>30 minutes before</option><option>1 hour before</option><option>1 day before</option><option>None</option></select></label>
    <label class="field">Participants<div class="participant-options">${backendParticipantKeys().map((id) => `<label><input type="checkbox" name="participants" value="${id}" ${id === currentUserKey() ? "checked" : ""}>${escapeHtml(people[id].name)}</label>`).join("")}</div></label>
    <label class="field">Checklist items<input name="checklist" placeholder="Confirm agenda, Share notes"></label>
  `;
}

function openModal(mode) {
  if (supabaseClient && (mode === "task" || mode === "channel") && !canManageSchedule()) {
    showToast("Only an Admin or Project Manager can create project work.");
    return;
  }
  modalMode = mode;
  els.modal.classList.toggle("wide", mode === "event" || mode === "access");
  els.saveModal.hidden = false;
  if (mode === "event") {
    els.modalTitle.textContent = "Schedule an event";
    els.saveModal.textContent = "Add to calendar";
    els.modalFields.innerHTML = eventFormFields();
  } else if (mode === "task") {
    const channelId = state.current.type === "channel" ? state.current.id : "product-launch";
    els.modalTitle.textContent = "Create a project task";
    els.saveModal.textContent = "Add task";
    els.modalFields.innerHTML = `
      <label class="field">Task title<input name="title" placeholder="Prepare launch checklist" required></label>
      <div class="field-row">
        <label class="field">Project calendar<select name="channelId">${state.channels.map((channel) => `<option value="${channel.id}" ${channel.id === channelId ? "selected" : ""}># ${channel.name}</option>`).join("")}</select></label>
        <label class="field">Due date<input name="dueDate" type="date" value="${addDays(TODAY, 1)}" required></label>
      </div>
      <div class="field-row">
        <label class="field">Assignee<select name="assignee">${backendParticipantKeys().map((id) => `<option value="${id}" ${id === currentUserKey() ? "selected" : ""}>${escapeHtml(people[id].name)}</option>`).join("")}</select></label>
        <label class="field">Priority<select name="priority"><option>Medium</option><option>High</option><option>Low</option></select></label>
      </div>
      <label class="field">Depends on<input name="dependency" placeholder="Optional dependency"></label>
      <p class="modal-note">Its due date will automatically appear in this project's calendar.</p>
    `;
  } else if (mode === "channel") {
    els.modalTitle.textContent = "Create project calendar";
    els.saveModal.textContent = "Create calendar";
    els.modalFields.innerHTML = `
      <label class="field">Project/channel name<input name="name" placeholder="customer-success" required></label>
      <label class="field">Purpose<input name="topic" placeholder="What will this project coordinate?"></label>
    `;
  } else if (mode === "message") {
    els.modalTitle.textContent = "Message a teammate";
    els.saveModal.textContent = "Open message";
    els.modalFields.innerHTML = `<label class="field">Choose a teammate<select name="person">${state.dms.map((dm) => `<option value="${dm.id}">${people[dm.id].name}</option>`).join("")}</select></label>`;
  } else if (mode === "invite") {
    els.modalTitle.textContent = "Invite pilot member";
    els.saveModal.textContent = "Allow access";
    els.modalFields.innerHTML = `
      <label class="field">Work email<input name="email" type="email" placeholder="teammate@saysheji.com" required></label>
      <label class="field">Role<select name="role"><option value="member">Member</option><option value="project_manager">Project Manager</option><option value="admin">Admin</option></select></label>
      <p class="modal-note">After being allowed access, the teammate selects "Create invited account" on the sign-in screen using this email.</p>
    `;
  } else if (mode === "access") {
    els.modalTitle.textContent = "Roles and privacy";
    els.saveModal.textContent = supabaseClient ? "Close" : "Apply role preview";
    els.modalFields.innerHTML = supabaseClient ? `
      <div class="integration-state"><strong>Your role: ${escapeHtml(state.role)}</strong><p>Roles and private-event access are enforced by the SAYWork database. Admins add invited pilot members through the secure setup workflow.</p></div>
      <div class="permission-grid">
        <article><strong>Admin</strong><p>Full calendars, invitations and private oversight.</p></article>
        <article><strong>Project Manager</strong><p>Project calendars, tasks, milestones and management events.</p></article>
        <article><strong>Member</strong><p>Shared project events and assigned tasks; private items stay restricted.</p></article>
      </div>
    ` : `
      <label class="field">Preview workspace as<select name="role"><option ${state.role === "Admin" ? "selected" : ""}>Admin</option><option ${state.role === "Project Manager" ? "selected" : ""}>Project Manager</option><option ${state.role === "Member" ? "selected" : ""}>Member</option></select></label>
      <div class="permission-grid">
        <article><strong>Admin</strong><p>Full calendars, invitations and private oversight.</p></article>
        <article><strong>Project Manager</strong><p>Project calendars, tasks, milestones and management events.</p></article>
        <article><strong>Member</strong><p>Shared project events and assigned tasks; private items stay restricted.</p></article>
      </div>
    `;
  }
  els.modal.showModal();
}

async function submitModal(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  if (modalMode === "event") {
    const type = String(form.get("type"));
    const visibility = String(form.get("visibility"));
    if (state.role === "Member" && (type === "deadline" || type === "milestone")) {
      showToast("A Project Manager can create deadlines and milestones.");
      return;
    }
    if (state.role === "Member" && visibility === "management") {
      showToast("Management-only events require a Project Manager or Admin.");
      return;
    }
    const scheduled = {
      id: `e${Date.now()}`,
      channelId: String(form.get("channelId")),
      title: String(form.get("title")).trim(),
      type,
      date: String(form.get("date")),
      time: String(form.get("time")).trim() || "All day",
      recurrence: String(form.get("recurrence")),
      visibility,
      owner: currentUserKey(),
      participants: form.getAll("participants").length ? form.getAll("participants").map(String) : [currentUserKey()],
      reminder: String(form.get("reminder")),
      checklist: String(form.get("checklist")).split(",").map((item) => item.trim()).filter(Boolean),
      comments: []
    };
    state.events.push(scheduled);
    state.current = { type: "channel", id: scheduled.channelId };
    state.selectedEventId = scheduled.id;
    state.mainView = "calendar";
    if (supabaseClient) persistBackend(supabaseClient.from("events").insert(eventDatabaseRow(scheduled)));
    showToast("Event added with an in-app reminder");
  } else if (modalMode === "task") {
    const task = {
      id: `t${Date.now()}`,
      channelId: String(form.get("channelId")),
      title: String(form.get("title")).trim(),
      assignee: String(form.get("assignee")),
      dueDate: String(form.get("dueDate")),
      status: "todo",
      priority: String(form.get("priority")),
      dependency: String(form.get("dependency")).trim(),
      comments: [],
      checklist: []
    };
    state.tasks.push(task);
    state.current = { type: "channel", id: task.channelId };
    state.selectedEventId = `task:${task.id}`;
    if (supabaseClient) persistBackend(supabaseClient.from("tasks").insert(taskDatabaseRow(task)));
    showToast("Task added and scheduled on its calendar");
  } else if (modalMode === "channel") {
    const id = String(form.get("name")).trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!id || state.channels.some((channel) => channel.id === id)) {
      showToast("Choose a unique project name");
      return;
    }
    state.channels.push({ id, name: id, topic: String(form.get("topic")).trim() || "New project schedule", members: [currentUserKey()], unread: 0 });
    state.messages[`channel:${id}`] = [];
    state.current = { type: "channel", id };
    state.mainView = "calendar";
    state.selectedEventId = null;
    if (supabaseClient) {
      persistBackend(supabaseClient.from("channels").insert({
        id,
        workspace_id: workspaceId,
        name: id,
        topic: String(form.get("topic")).trim() || "New project schedule",
        sort_order: state.channels.length
      }));
    }
    showToast(`Calendar #${id} created`);
  } else if (modalMode === "message") {
    switchDirectMessage(String(form.get("person")));
  } else if (modalMode === "invite") {
    const result = await supabaseClient.rpc("saywork_add_allowed_member", {
      target_email: String(form.get("email")).trim(),
      target_role: String(form.get("role"))
    });
    if (result.error) {
      showToast(`Could not invite member: ${result.error.message}`);
      return;
    }
    showToast("Member allowlisted. They can now create an invited account.");
  } else if (modalMode === "access" && !supabaseClient) {
    state.role = String(form.get("role"));
    showToast(`Previewing permissions as ${state.role}`);
  }
  els.modal.close();
  renderAll();
  if (modalMode === "event") els.focusPanel.classList.add("open");
}

function showToast(message) {
  $("toast").textContent = message;
  $("toast").classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("toast").classList.remove("visible"), 2600);
}

function openSidebar() {
  els.sidebar.classList.add("open");
  els.scrim.classList.add("visible");
}

function closeSidebar() {
  els.sidebar.classList.remove("open");
  els.scrim.classList.remove("visible");
}

els.channelList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-channel]");
  if (button) switchChannel(button.dataset.channel);
});

els.dmList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-dm]");
  if (button) switchDirectMessage(button.dataset.dm);
});

els.calendarContent.addEventListener("click", (event) => {
  const button = event.target.closest("[data-event-id]");
  if (button) selectCalendarItem(button.dataset.eventId);
});

els.projectContent.addEventListener("click", (event) => {
  const status = event.target.closest("[data-task-cycle]");
  const eventButton = event.target.closest("[data-project-event], [data-task-event]");
  if (status) updateTask(status.dataset.taskCycle, status.dataset.nextStatus);
  if (eventButton) {
    state.selectedEventId = eventButton.dataset.projectEvent || eventButton.dataset.taskEvent;
    setMainView("calendar");
  }
});

els.messageStream.addEventListener("click", (event) => {
  const thread = event.target.closest("[data-thread]");
  const reaction = event.target.closest("[data-react]");
  const add = event.target.closest("[data-add-reaction]");
  if (thread) openThread(thread.dataset.thread);
  if (reaction) toggleReaction(reaction.dataset.react, Number(reaction.dataset.reaction));
  if (add) addReaction(add.dataset.addReaction);
});

els.panelContent.addEventListener("click", (event) => {
  const status = event.target.closest("[data-task-cycle]");
  const convert = event.target.closest("[data-convert-event]");
  const linked = event.target.closest("[data-show-linked-task]");
  const milestone = event.target.closest("[data-panel-event]");
  const access = event.target.closest("[data-open-access]");
  const addTask = event.target.closest("[data-add-task]");
  const taskCalendar = event.target.closest("[data-open-task-calendar]");
  if (status) updateTask(status.dataset.taskCycle, status.dataset.nextStatus);
  if (convert) convertEventToTask(convert.dataset.convertEvent);
  if (linked) {
    state.selectedEventId = `task:${linked.dataset.showLinkedTask}`;
    state.panelMode = "project";
    setMainView("projects");
  }
  if (milestone) {
    state.selectedEventId = milestone.dataset.panelEvent;
    setMainView("calendar");
  }
  if (access) openModal("access");
  if (addTask) openModal("task");
  if (taskCalendar) {
    state.selectedEventId = `task:${taskCalendar.dataset.openTaskCalendar}`;
    setMainView("calendar");
  }
});

els.panelContent.addEventListener("change", (event) => {
  if (event.target.matches("[data-check-item]")) {
    toggleChecklist(event.target.dataset.checkItem, Number(event.target.dataset.checkIndex), event.target.checked);
  }
});

els.composerForm.addEventListener("submit", submitMessage);
els.messageInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) submitMessage(event);
});

els.searchInput.addEventListener("input", (event) => runSearch(event.target.value));
els.searchInput.addEventListener("keydown", (event) => {
  if (event.key === "Escape") clearSearch();
});
els.searchResults.addEventListener("click", (event) => {
  const eventButton = event.target.closest("[data-result-event]");
  const taskButton = event.target.closest("[data-result-task]");
  const messageButton = event.target.closest("[data-result-key]");
  if (eventButton) {
    state.current = { type: "channel", id: eventButton.dataset.resultChannel };
    state.selectedEventId = eventButton.dataset.resultEvent;
    clearSearch();
    setMainView("calendar");
  }
  if (taskButton) {
    state.current = { type: "channel", id: taskButton.dataset.resultChannel };
    state.selectedEventId = `task:${taskButton.dataset.resultTask}`;
    clearSearch();
    setMainView("calendar");
  }
  if (messageButton) {
    const [type, id] = messageButton.dataset.resultKey.split(":");
    if (type === "channel") switchChannel(id, "activity");
    if (type === "dm") switchDirectMessage(id);
  }
});

document.querySelectorAll(".quick-item").forEach((button) => button.addEventListener("click", () => {
  const view = button.dataset.view;
  if (view === "tasks") {
    state.panelMode = "mine";
    setMainView("projects");
  } else {
    state.panelMode = "project";
    setMainView(view);
  }
  closeSidebar();
}));

document.querySelectorAll("[data-calendar-mode]").forEach((button) => button.addEventListener("click", () => {
  state.calendarMode = button.dataset.calendarMode;
  renderCalendar();
  saveState();
}));

$("previousPeriod").addEventListener("click", () => {
  if (state.calendarMode === "week") state.focusDate = addDays(state.focusDate, -7);
  else {
    const date = parseDate(state.calendarDate);
    date.setUTCMonth(date.getUTCMonth() - 1);
    state.calendarDate = dateISO(date).slice(0, 8) + "01";
  }
  renderCalendar();
  saveState();
});
$("nextPeriod").addEventListener("click", () => {
  if (state.calendarMode === "week") state.focusDate = addDays(state.focusDate, 7);
  else {
    const date = parseDate(state.calendarDate);
    date.setUTCMonth(date.getUTCMonth() + 1);
    state.calendarDate = dateISO(date).slice(0, 8) + "01";
  }
  renderCalendar();
  saveState();
});
$("todayButton").addEventListener("click", () => {
  state.calendarDate = TODAY.slice(0, 8) + "01";
  state.focusDate = TODAY;
  renderCalendar();
  saveState();
});

$("newEventShortcut").addEventListener("click", () => {
  closeSidebar();
  openModal("event");
});
$("addEventButton").addEventListener("click", () => openModal("event"));
$("addProjectTask").addEventListener("click", () => openModal("task"));
$("addChannelButton").addEventListener("click", () => openModal("channel"));
$("roleButton").addEventListener("click", () => openModal("access"));
$("accessButton").addEventListener("click", () => openModal("access"));
$("openChannelChat").addEventListener("click", () => switchChannel(activeChannel().id, "activity"));
$("channelCalendarButton").addEventListener("click", () => setMainView("calendar"));
$("projectCalendarButton").addEventListener("click", () => setMainView("calendar"));
$("togglePanelButton").addEventListener("click", () => {
  state.threadId = null;
  state.panelMode = "project";
  renderPanel();
  els.focusPanel.classList.add("open");
});
$("inviteButton").addEventListener("click", () => {
  if (supabaseClient && state.role === "Admin") {
    openModal("invite");
    return;
  }
  showToast(
    supabaseClient
      ? "Only an Admin can invite pilot members."
      : "Invitations become available once shared sign-in is connected."
  );
});
$("resetDemoButton").addEventListener("click", () => {
  state = structuredClone(initialState);
  clearSearch();
  closeSidebar();
  renderAll();
  showToast("Demo workspace restored");
});
$("signOutButton").addEventListener("click", async () => {
  if (!supabaseClient) return;
  if (realtimeSubscription) await supabaseClient.removeChannel(realtimeSubscription);
  await supabaseClient.auth.signOut();
  els.signOutButton.classList.add("hidden");
});
$("modalForm").addEventListener("submit", submitModal);
$("closeModal").addEventListener("click", () => els.modal.close());
$("cancelModal").addEventListener("click", () => els.modal.close());
$("closePanel").addEventListener("click", () => els.focusPanel.classList.remove("open"));
els.star.addEventListener("click", () => {
  const id = state.current.id;
  state.starred = state.starred.includes(id) ? state.starred.filter((item) => item !== id) : [...state.starred, id];
  renderChatHeader();
  saveState();
});

document.querySelectorAll("[data-compose]").forEach((button) => button.addEventListener("click", () => {
  const inserts = { bold: "**text**", list: "- ", mention: "@" };
  els.messageInput.value += inserts[button.dataset.compose];
  els.messageInput.focus();
}));

$("openSidebar").addEventListener("click", openSidebar);
$("closeSidebar").addEventListener("click", closeSidebar);
els.scrim.addEventListener("click", closeSidebar);

els.authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!supabaseClient) return;
  setAuthError();
  const form = new FormData(event.currentTarget);
  const result = await supabaseClient.auth.signInWithPassword({
    email: String(form.get("email")).trim(),
    password: String(form.get("password"))
  });
  if (result.error) setAuthError(result.error.message);
});

$("signUpButton").addEventListener("click", async () => {
  if (!supabaseClient) return;
  setAuthError();
  const form = new FormData(els.authForm);
  const email = String(form.get("email") || "").trim();
  const password = String(form.get("password") || "");
  if (!email || password.length < 8) {
    setAuthError("Enter your invited work email and a password of at least 8 characters first.");
    return;
  }
  const result = await supabaseClient.auth.signUp({ email, password });
  if (result.error) {
    setAuthError(result.error.message);
    return;
  }
  setAuthError("Check your email to confirm your invited account, then sign in.");
});

initializeApplication();
