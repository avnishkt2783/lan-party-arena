// function getSessionToken() {
//     let token = localStorage.getItem("lan_session_token");
//     if (!token) {
//         token = 'xxxx-xxxx-xxxx'.replace(/[x]/g, () => (Math.random() * 16 | 0).toString(16));
//         localStorage.setItem("lan_session_token", token);
//     }
//     return token;
// }

// const myToken = getSessionToken();
// const socket = io({ auth: { token: myToken } });

// let currentRoom = null;
// let roomData = null;
// let currentCodeInput = "";
// let chatOpen = false;
// let isProcessingNumpad = false; 
// let amIReady = false;
// let appState = "HOME"; // HOME, ROOM, GAME
// let currentChatView = "GLOBAL"; 
// let activeToasts = 0;
// let rejoinInterval;

// // --- INITIALIZE PROFILE ---
// const playerNameInput = document.getElementById("playerNameInput");
// const avatarPreview = document.getElementById("avatarPreview");

// function getAvatarUrl(name) {
//     return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=1E1E1E`;
// }

// if(localStorage.getItem("playerName")) {
//     playerNameInput.value = localStorage.getItem("playerName");
// }

// function updateLocalAvatar() { avatarPreview.src = getAvatarUrl(playerNameInput.value || "Unknown"); }
// playerNameInput.addEventListener('input', updateLocalAvatar);
// updateLocalAvatar();

// function validateName() {
//     const name = playerNameInput.value.trim() || "Unknown System";
//     localStorage.setItem("playerName", name);
//     return name;
// }

// function updateWelcomeMsg() {
//     document.getElementById("welcomeText").innerText = "Welcome, " + validateName() + "!";
// }

// document.getElementById("saveProfileBtn").onclick = () => {
//     updateWelcomeMsg();
//     socket.emit("update-profile", { name: validateName() });
//     closeAllModals();
// };

// // --- CHAT TOGGLE LOGIC ---
// function setChatView(view) {
//     currentChatView = view;
//     if(view === "GLOBAL") {
//         document.getElementById("chatToggleGlobal").classList.add("active");
//         document.getElementById("chatToggleRoom").classList.remove("active");
//         document.getElementById("globalChatBox").classList.remove("hidden");
//         document.getElementById("roomChatBox").classList.add("hidden");
//         document.getElementById("globalChatBox").scrollTop = document.getElementById("globalChatBox").scrollHeight;
//     } else {
//         document.getElementById("chatToggleGlobal").classList.remove("active");
//         document.getElementById("chatToggleRoom").classList.add("active");
//         document.getElementById("globalChatBox").classList.add("hidden");
//         document.getElementById("roomChatBox").classList.remove("hidden");
//         document.getElementById("roomChatBox").scrollTop = document.getElementById("roomChatBox").scrollHeight;
//     }
// }

// // --- MODAL SYSTEM ---
// const modalOverlay = document.getElementById("modalOverlay");
// function openModal(id) {
//     document.querySelectorAll('.modal').forEach(m => m.classList.add("hidden"));
//     modalOverlay.classList.remove("hidden");
//     document.getElementById(id).classList.remove("hidden");
    
//     if(id === "numpadModal") {
//         document.querySelector(".numpad-wrapper").classList.remove("hidden");
//         document.getElementById("waitingState").classList.add("hidden");
//         currentCodeInput = "";
//         displayCode.innerText = "__";
//     }
//     if(id === "shareModal") {
//         const qrDiv = document.getElementById("qrContainer");
//         if (qrDiv.innerHTML === "" && typeof QRCode !== "undefined") {
//             const link = document.getElementById("shareLink").innerText.replace('content_copy', '').trim();
//             new QRCode(qrDiv, { text: link, width: 128, height: 128, colorDark : "#ffffff", colorLight : "#1E1E1E" });
//         } else if (typeof QRCode === "undefined") {
//             qrDiv.innerHTML = "<p class='text-muted'>QR Library loading...</p>";
//         }
//     }
// }

// function closeAllModals() {
//     modalOverlay.classList.add("hidden");
//     document.querySelectorAll('.modal').forEach(m => m.classList.add("hidden"));
// }
// modalOverlay.onclick = (e) => { if(e.target === modalOverlay) closeAllModals(); };

// // --- DYNAMIC BOTTOM NAV BAR ---
// const navSlot2 = document.getElementById("navSlot2");
// const navSlot3 = document.getElementById("navSlot3");
// const navSlot4 = document.getElementById("navSlot4");
// const navSlot4Icon = document.getElementById("navSlot4Icon");
// const navOnlineCount = document.getElementById("navOnlineCount");

// function updateBottomNav() {
//     if (appState === "HOME") {
//         navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn blue">Join/Create</button></div>`;
//         navSlot4Icon.innerText = "explore";
//         document.getElementById("navSlot4Label").innerText = "Games";
//         document.getElementById("navSlot2Label").innerText = "Online";
        
//         document.getElementById("navMainBtn").onclick = () => openModal("numpadModal");
//         navSlot4.onclick = () => openModal("gamesListModal");
//         navSlot2.onclick = null; 
        
//         document.getElementById("chatToggleRoom").classList.add("hidden");
//         setChatView("GLOBAL");
//     } 
//     else if (appState === "ROOM") {
//         const btnClass = amIReady ? "green" : "red";
//         const btnText = amIReady ? "Ready" : "Not Ready";
//         navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn ${btnClass}">${btnText}</button></div>`;
//         navSlot4Icon.innerText = "history";
//         document.getElementById("navSlot4Label").innerText = "History";
//         document.getElementById("navSlot2Label").innerText = "Players";
        
//         document.getElementById("navMainBtn").onclick = () => {
//             amIReady = !amIReady;
//             socket.emit("toggle-ready");
//             updateBottomNav(); 
//         };
//         navSlot4.onclick = () => openModal("historyModal");
//         navSlot2.onclick = () => openModal("playersModal");
        
//         document.getElementById("chatToggleRoom").classList.remove("hidden");
//         setChatView("ROOM");
//     }
//     else if (appState === "GAME") {
//         navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn red">Leave Match</button></div>`;
//         navSlot4Icon.innerText = "history";
//         document.getElementById("navSlot4Label").innerText = "History";
//         document.getElementById("navSlot2Label").innerText = "Players";
        
//         document.getElementById("navMainBtn").onclick = () => {
//             socket.emit("leave-room", { token: myToken });
//             currentRoom = null;
//             appState = "HOME";
//             showScreen("lobbyScreen");
//         };
//         navSlot4.onclick = () => openModal("historyModal");
//         navSlot2.onclick = () => openModal("playersModal");
        
//         document.getElementById("chatToggleRoom").classList.remove("hidden");
//         setChatView("ROOM");
//     }
// }

// function showScreen(screenId) {
//     document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
//     document.getElementById(screenId).classList.add('active');
    
//     if(screenId === "lobbyScreen") {
//         appState = "HOME";
//         document.getElementById("gameSelectionGrid").classList.remove("hidden");
//         document.getElementById("activeGameArea").classList.add("hidden");
//     }
    
//     updateBottomNav();
//     closeAllModals();
// }

// updateWelcomeMsg();
// updateBottomNav(); 

// // --- HEADER BUTTONS ---
// document.getElementById("openProfileBtn").onclick = () => openModal("profileModal");
// document.getElementById("openShareBtn").onclick = () => openModal("shareModal");
// document.getElementById("exitRoomBtn").onclick = () => {
//     socket.emit("leave-room", { token: myToken });
//     currentRoom = null;
//     appState = "HOME";
//     showScreen("lobbyScreen");
// };

// window.copyLink = () => {
//     const link = document.getElementById("shareLink").innerText.replace('content_copy', '').trim();
//     navigator.clipboard.writeText(link);
//     alert("Copied to clipboard!");
// };

// // ----- NUMPAD LOGIC -----
// const displayCode = document.getElementById("displayCode");

// document.querySelectorAll(".num-key:not(.action)").forEach(btn => {
//     btn.onclick = () => {
//         vibrate();
//         if(currentCodeInput.length < 2) {
//             currentCodeInput += btn.innerText;
//             displayCode.innerText = currentCodeInput;
//         }
//     };
// });

// document.querySelector(".num-key.red").onclick = () => {
//     vibrate();
//     currentCodeInput = currentCodeInput.slice(0, -1);
//     displayCode.innerText = currentCodeInput || "__";
// };

// document.getElementById("modalJoinBtn").onclick = () => {
//     if(isProcessingNumpad) return;
//     if(currentCodeInput.length === 2) {
//         isProcessingNumpad = true;
//         socket.emit("numpad-action", { action: "join", code: currentCodeInput, name: validateName(), token: myToken });
//         setTimeout(() => isProcessingNumpad = false, 500); 
//     }
// };

// document.getElementById("modalCreateBtn").onclick = () => {
//     if(isProcessingNumpad) return;
//     if(currentCodeInput.length === 2) {
//         isProcessingNumpad = true;
//         socket.emit("numpad-action", { action: "create", code: currentCodeInput, name: validateName(), token: myToken });
//         setTimeout(() => isProcessingNumpad = false, 500); 
//     }
// };

// socket.on("numpad-error", (data) => {
//     isProcessingNumpad = false; 
//     alert(data.msg); 
//     if(data.msg.includes("kicked") || data.msg.includes("expired")) {
//         socket.emit("leave-room", { token: myToken });
//         currentRoom = null;
//         appState = "HOME";
//         showScreen("lobbyScreen");
//     }
// });

// window.joinFromList = (code) => {
//     if(isProcessingNumpad) return;
//     isProcessingNumpad = true;
//     socket.emit("numpad-action", { action: "join", code: code, name: validateName(), token: myToken });
//     setTimeout(() => isProcessingNumpad = false, 500);
// };

// // ----- DISCONNECT & REJOIN LOGIC -----
// socket.on("disconnect", () => {
//     document.getElementById("navPing").innerText = "Disc";
//     const dot = document.querySelector(".ping-box .dot");
//     if (dot) dot.className = "dot red";
// });

// socket.on("offer-rejoin", (data) => {
//     openModal("rejoinModal");
//     document.getElementById("rejoinRoomName").innerText = data.room_name;
//     let timeLeft = Math.floor(data.time_left);
//     document.getElementById("rejoinTimer").innerText = timeLeft;
    
//     clearInterval(rejoinInterval);
//     rejoinInterval = setInterval(() => {
//         timeLeft--;
//         document.getElementById("rejoinTimer").innerText = timeLeft;
//         if(timeLeft <= 0) {
//             clearInterval(rejoinInterval);
//             closeAllModals();
//         }
//     }, 1000);
// });

// document.getElementById("rejoinAcceptBtn").onclick = () => {
//     socket.emit("confirm-rejoin", { token: myToken, accept: true });
//     clearInterval(rejoinInterval);
//     closeAllModals();
// };
// document.getElementById("rejoinDeclineBtn").onclick = () => {
//     socket.emit("confirm-rejoin", { token: myToken, accept: false });
//     clearInterval(rejoinInterval);
//     closeAllModals();
// };

// // ----- LOBBY LOGIC -----
// socket.on("update-stats", (stats) => {
//     if(appState === "HOME") navOnlineCount.innerText = stats.online;
// });

// socket.on("update-room-list", (rooms) => {
//     const list = document.getElementById("roomList");
//     list.innerHTML = "";
    
//     if (rooms.length === 0) {
//         list.innerHTML = `<div class="empty-state"><span class="material-icons" style="font-size: 48px; color: var(--text-muted);">videogame_asset_off</span><p>Want to play a game? No rooms available.</p><p class="text-muted">Create one and enjoy!</p></div>`;
//         return;
//     }

//     rooms.forEach(room => {
//         const div = document.createElement("div");
//         div.className = "room-card card";
        
//         let actionMarkup = room.is_locked 
//             ? `<div style="padding: 10px; color: var(--error);"><span class="material-icons">lock</span></div>` 
//             : `<button class="btn primary outline" onclick="joinFromList('${room.code}')">Join</button>`;
        
//         div.innerHTML = `
//             <div class="room-info">
//                 <h3>${room.name}</h3>
//                 <span>${room.game.toUpperCase()} • ${room.player_count}/${room.max_players} Players</span>
//             </div>
//             ${actionMarkup}
//         `;
//         list.appendChild(div);
//     });
// });

// socket.on("waiting-for-room", () => {
//     document.querySelector(".numpad-wrapper").classList.add("hidden");
//     document.getElementById("waitingState").classList.remove("hidden");
// });

// document.getElementById("cancelWaitBtn").onclick = () => {
//     isProcessingNumpad = false; 
//     socket.emit("cancel-wait");
//     openModal("numpadModal");
// };

// // ----- ROOM UI LOGIC -----
// socket.on("room-joined", (data) => {
//     isProcessingNumpad = false; 
//     currentRoom = data.code;
//     roomData = data.room;
//     amIReady = false; 
    
//     if(roomData.state === "ROOM") {
//         document.getElementById("gameSelectionGrid").classList.remove("hidden");
//         document.getElementById("activeGameArea").classList.add("hidden");
//         document.getElementById("roomChatBox").innerHTML = ""; 
//         appState = "ROOM";
//     }
    
//     showScreen("roomScreen");
//     updateRoomUI(roomData);
// });

// socket.on("room-updated", (room) => {
//     if(room.state === "ROOM" && appState === "GAME") {
//         // Back to room state
//         appState = "ROOM";
//         document.getElementById("gameSelectionGrid").classList.remove("hidden");
//         document.getElementById("activeGameArea").classList.add("hidden");
//         document.getElementById("startGameBtn").classList.remove("hidden");
//         amIReady = false;
//         updateBottomNav();
//     }
//     updateRoomUI(room)
// });

// window.kickPlayer = (playerId) => { socket.emit("vote-kick", { target_id: playerId }); };
// window.changeGame = (gameId) => { socket.emit("change-game", { game: gameId }); };

// function updateRoomUI(room) {
//     roomData = room;
//     document.getElementById("displayRoomName").innerText = room.name;
//     document.getElementById("displayRoomCode").innerText = "#" + currentRoom;
    
//     // Find my personal history
//     let myHistory = {wins: 0, losses: 0};
//     const me = room.players.find(p => p.token === myToken);
//     if (me) myHistory = {wins: me.wins, losses: me.losses};
    
//     document.getElementById("myWins").innerText = myHistory.wins;
//     document.getElementById("myLosses").innerText = myHistory.losses;
    
//     if(appState !== "HOME") navOnlineCount.innerText = room.players.length;
//     document.getElementById("modalPlayerCount").innerText = room.players.length;
//     // Limits are tracked dynamically but max is 2 for TTT
//     document.getElementById("modalMaxPlayers").innerText = room.game === "tictactoe" ? "2" : "4";
    
//     const isHost = socket.id === room.host || (room.host === null);
//     const lockRoomBtn = document.getElementById("lockRoomBtn");
//     const lockIcon = document.getElementById("lockIcon");
//     const hostWarning = document.getElementById("hostWarning");
//     const gameBtns = document.querySelectorAll(".game-btn");
//     const startGameBtn = document.getElementById("startGameBtn");
    
//     if(!isHost) {
//         lockRoomBtn.classList.add("hidden");
//         hostWarning.classList.remove("hidden");
//         gameBtns.forEach(btn => btn.style.pointerEvents = "none");
//         if(startGameBtn) startGameBtn.classList.add("hidden");
//     } else {
//         lockRoomBtn.classList.remove("hidden");
//         hostWarning.classList.add("hidden");
//         gameBtns.forEach(btn => btn.style.pointerEvents = "auto"); 
//         if(startGameBtn && appState === "ROOM") startGameBtn.classList.remove("hidden");
        
//         if (room.is_locked) {
//             lockIcon.innerText = "lock";
//             lockIcon.style.color = "var(--error)";
//         } else {
//             lockIcon.innerText = "lock_open";
//             lockIcon.style.color = "var(--text-main)";
//         }
//     }

//     const playersUl = document.getElementById("playersUl");
//     playersUl.innerHTML = "";
//     let allReady = true;
//     let threshold = Math.floor(room.players.length / 2) + 1;
    
//     room.players.forEach(p => {
//         if (!p.ready) allReady = false;
        
//         const isOffline = p.status === 'disconnected';
//         const avatar = `<img src="${getAvatarUrl(p.name)}" class="avatar small ${isOffline ? 'offline-img' : ''}">`;
//         const hostIcon = p.id === room.host ? `<span class="material-icons" style="font-size:14px;color:gold;" title="Host">star</span>` : "";
//         const readyIcon = p.ready ? 'check_circle' : 'hourglass_empty';
//         const readyColor = p.ready ? 'var(--secondary)' : 'var(--text-muted)';
        
//         const offlineClass = isOffline ? 'offline-text' : '';
//         const offlineBadge = isOffline ? `<span class="badge-offline">Offline</span>` : '';
        
//         let currentVotes = 0;
//         let didIVote = false;
//         if(room.votes && room.votes[p.id]) {
//             currentVotes = room.votes[p.id].length;
//             didIVote = room.votes[p.id].includes(socket.id);
//         }
        
//         let kickBtn = "";
//         if (p.id !== socket.id && !didIVote) {
//             kickBtn = `<button class="kick-btn" onclick="kickPlayer('${p.id}')">Kick (${currentVotes}/${threshold})</button>`;
//         } else if (didIVote) {
//             kickBtn = `<span class="text-muted" style="font-size:11px;">Voted (${currentVotes}/${threshold})</span>`;
//         }

//         playersUl.innerHTML += `
//             <li class="player-row">
//                 <div style="display:flex; align-items:center; gap:10px;">
//                     ${avatar} 
//                     <span class="player-name ${offlineClass}">${p.name} ${hostIcon} ${offlineBadge}</span>
//                 </div>
//                 <div style="display:flex; align-items:center; gap:10px;">
//                     ${kickBtn}
//                     <span class="material-icons" style="color: ${readyColor}">${readyIcon}</span>
//                 </div>
//             </li>`;
//     });

//     if (isHost && startGameBtn) {
//         startGameBtn.disabled = !allReady;
//     }
// }

// document.getElementById("lockRoomBtn").onclick = () => { socket.emit("toggle-lock"); };

// // ----- TIC TAC TOE GAME LOGIC -----
// document.getElementById("startGameBtn").onclick = () => { socket.emit("start-game"); };

// socket.on("game-started", (gs) => {
//     appState = "GAME";
//     document.getElementById("gameSelectionGrid").classList.add("hidden");
//     document.getElementById("startGameBtn").classList.add("hidden");
//     document.getElementById("activeGameArea").classList.remove("hidden");
//     document.getElementById("gameOverlay").classList.add("hidden");
    
//     updateBottomNav();
//     renderTicTacToe(gs);
// });

// socket.on("game-state-updated", (gs) => {
//     if(appState !== "GAME") return;
//     renderTicTacToe(gs);
// });

// document.getElementById("returnToRoomBtn").onclick = () => {
//     socket.emit("return-to-room");
// };

// function renderTicTacToe(gs) {
//     const cells = document.querySelectorAll(".ttt-cell");
//     const overlay = document.getElementById("gameOverlay");
//     const title = document.getElementById("overlayTitle");
//     const sub = document.getElementById("overlaySub");
//     const retBtn = document.getElementById("returnToRoomBtn");
    
//     // Draw board
//     for(let i=0; i<9; i++) {
//         cells[i].innerText = gs.board[i] || "";
//         cells[i].style.color = gs.board[i] === "X" ? "var(--secondary)" : "var(--error)";
//     }
    
//     // Handle Game Status
//     if (gs.status === "paused") {
//         overlay.classList.remove("hidden");
//         overlay.className = "game-overlay glass-card"; // Reset specific classes
//         title.innerText = "Game Paused";
//         sub.innerText = "Opponent disconnected. Waiting 60s...";
//         retBtn.classList.add("hidden");
//     } 
//     else if (gs.status === "finished") {
//         overlay.classList.remove("hidden");
//         // Is Host? Show return button
//         if(roomData.host === socket.id) retBtn.classList.remove("hidden");
//         else retBtn.classList.add("hidden");
        
//         if (gs.winner === "DRAW") {
//             overlay.className = "game-overlay glass-card";
//             title.innerText = "It's a Draw!";
//             sub.innerText = "No one wins this time.";
//         } 
//         else if (gs.winner === "FORFEIT") {
//             overlay.className = "game-overlay won glass-card";
//             title.innerText = "You Won!";
//             sub.innerText = "Opponent Abandoned Match.";
//         }
//         else {
//             if (gs.winner_token === myToken) {
//                 overlay.className = "game-overlay won glass-card";
//                 title.innerText = "You Won!";
//                 sub.innerText = "Flawless Victory.";
//             } else {
//                 overlay.className = "game-overlay lost glass-card";
//                 title.innerText = "You Lost!";
//                 sub.innerText = "Better luck next time.";
//             }
//         }
//     } else {
//         overlay.classList.add("hidden");
//     }
// }

// // Click listener for board
// document.querySelectorAll(".ttt-cell").forEach(cell => {
//     cell.onclick = () => {
//         if(appState === "GAME") {
//             socket.emit("make-move", { index: cell.getAttribute("data-idx") });
//         }
//     };
// });


// // ----- BOTTOM NAV CHAT LOGIC -----
// const navSlot5 = document.getElementById("navSlot5");
// const chatWindow = document.getElementById("chatWindow");
// const chatDot = document.getElementById("navChatDot");
// const chatInput = document.getElementById("chatInput");
// const chatCounter = document.getElementById("chatCounter");
// const sendChatBtn = document.getElementById("sendChatBtn");

// document.getElementById("chatToggleGlobal").onclick = () => setChatView("GLOBAL");
// document.getElementById("chatToggleRoom").onclick = () => setChatView("ROOM");

// navSlot5.onclick = () => {
//     chatOpen = !chatOpen;
//     chatWindow.classList.toggle("hidden");
//     if(chatOpen) {
//         chatDot.classList.add("hidden");
//         setChatView(currentChatView); 
//     }
// };

// document.getElementById("closeChatBtn").onclick = () => {
//     chatOpen = false;
//     chatWindow.classList.add("hidden");
// };

// chatInput.addEventListener("input", () => {
//     const remaining = 100 - chatInput.value.length;
//     chatCounter.innerText = remaining;
    
//     if (remaining < 0) { 
//         chatCounter.style.color = "var(--error)";
//         sendChatBtn.disabled = true;
//         sendChatBtn.style.opacity = "0.5";
//     } else {
//         chatCounter.style.color = remaining === 0 ? "var(--error)" : "var(--text-muted)";
//         sendChatBtn.disabled = false;
//         sendChatBtn.style.opacity = "1";
//     }
// });

// sendChatBtn.onclick = sendChat;
// chatInput.addEventListener("keypress", (e) => {
//     if (e.key === "Enter" && !sendChatBtn.disabled) sendChat();
// });

// function sendChat() {
//     const text = chatInput.value.trim();
//     if (text && text.length <= 100) {
//         if(currentChatView === "GLOBAL") {
//             socket.emit("send-global-chat", { name: validateName(), text: text });
//         } else if (currentRoom) {
//             socket.emit("send-chat", { code: currentRoom, name: validateName(), text: text });
//         }
        
//         chatInput.value = "";
//         chatCounter.innerText = "100";
//         chatCounter.style.color = "var(--text-muted)";
//         sendChatBtn.disabled = false;
//         sendChatBtn.style.opacity = "1";
//     }
// }

// socket.on("receive-chat", (msg) => {
//     if (msg.sender !== validateName()) sfxPop.play(); 
    
//     const safeText = msg.text.length > 100 ? msg.text.substring(0, 100) + "..." : msg.text;
//     const msgHTML = `<div class="chat-msg ${msg.sender === validateName() ? 'me' : 'other'}">
//             <span class="sender">${msg.sender}</span>
//             <p>${safeText}</p></div>`;
            
//     if(msg.is_global) {
//         const box = document.getElementById("globalChatBox");
//         box.innerHTML += msgHTML;
//         box.scrollTop = box.scrollHeight;
//     } else {
//         const box = document.getElementById("roomChatBox");
//         box.innerHTML += msgHTML;
//         box.scrollTop = box.scrollHeight;
//     }

//     if (!chatOpen && msg.sender !== validateName()) {
//         chatDot.classList.remove("hidden"); 
        
//         const toastContainer = document.getElementById("toastContainer");
//         const toast = document.createElement("div");
//         toast.className = "chat-toast";
//         toast.innerHTML = `<strong>${msg.is_global ? '[Global] ' : ''}${msg.sender}:</strong> ${safeText}`;
//         toastContainer.prepend(toast); 
        
//         activeToasts++;
//         if(activeToasts > 3) {
//             toastContainer.lastChild.remove();
//             activeToasts--;
//         }
        
//         setTimeout(() => {
//             if(toastContainer.contains(toast)) {
//                 toast.remove();
//                 activeToasts--;
//             }
//         }, 2000); 
//     }
// });

// // --- AUDIO & HAPTICS ---
// const sfxPop = new Audio('/static/sounds/pop.mp3');
// function vibrate() { if (navigator.vibrate) navigator.vibrate(50); }

// // --- PING TELEMETRY ---
// setInterval(() => { socket.emit("ping-server", Date.now()); }, 2000);

// socket.on("pong-client", (server_time) => {
//     const latency = Date.now() - server_time;
//     document.getElementById("navPing").innerText = latency;
    
//     const dot = document.querySelector(".ping-box .dot");
//     if (dot) {
//         dot.className = "dot";
//         if (latency < 50) dot.classList.add("green");
//         else if (latency < 150) dot.classList.add("orange");
//         else dot.classList.add("red");
//     }

//     socket.emit("update-telemetry", { ping: latency });
// });


// --- PLUG AND PLAY FRONTEND REGISTRY ---
const ClientGames = {
    "tictactoe": {
        render: (container, gs, myToken, emitMove) => {
            // Re-render HTML mapping the state
            let html = `<div class="ttt-board">`;
            gs.board.forEach((cell, idx) => {
                const color = cell === 'X' ? 'var(--secondary)' : 'var(--error)';
                const content = cell ? cell : '';
                html += `<div class="ttt-cell ${cell ? 'filled' : ''}" style="color: ${color}" data-idx="${idx}">${content}</div>`;
            });
            html += `</div>`;
            container.innerHTML = html;
            
            // Bind input mechanics to socket emission
            container.querySelectorAll('.ttt-cell').forEach(cell => {
                cell.onclick = () => {
                    if(!cell.classList.contains('filled') && gs.status === "playing") {
                        emitMove({ index: cell.getAttribute("data-idx") });
                    }
                };
            });
        }
    }
    // Add logic for "chess" or "snake" here when implemented on backend
};


// --- CORE LOGIC ---
function getSessionToken() {
    let token = localStorage.getItem("lan_session_token");
    if (!token) {
        token = 'xxxx-xxxx-xxxx'.replace(/[x]/g, () => (Math.random() * 16 | 0).toString(16));
        localStorage.setItem("lan_session_token", token);
    }
    return token;
}

const myToken = getSessionToken();
const socket = io({ auth: { token: myToken } });

let currentRoom = null;
let roomData = null;
let currentCodeInput = "";
let chatOpen = false;
let isProcessingNumpad = false; 
let amIReady = false;
let appState = "HOME"; // HOME, ROOM, GAME
let currentChatView = "GLOBAL"; 
let activeToasts = 0;
let rejoinInterval;

// Initialize Dynamic UI using backend `AVAILABLE_GAMES`
function initDynamicUI() {
    const grid = document.getElementById("gameSelectionGrid");
    const catalogue = document.getElementById("gamesCatalogueUl");
    grid.innerHTML = "";
    catalogue.innerHTML = "";
    
    Object.keys(AVAILABLE_GAMES).forEach((gameId, index) => {
        const g = AVAILABLE_GAMES[gameId];
        // Grid UI
        grid.innerHTML += `<button class="game-btn ${index===0 ? 'active' : ''}" data-game="${gameId}" onclick="changeGame('${gameId}')">${g.icon} ${g.name}</button>`;
        // Catalogue UI
        catalogue.innerHTML += `
            <li style="padding:15px; background:rgba(255,255,255,0.05); border-radius:8px; display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">${g.icon}</span> <b>${g.name}</b> (${g.max} Players)
            </li>`;
    });
}
initDynamicUI();


// --- PROFILE INIT ---
const playerNameInput = document.getElementById("playerNameInput");
const avatarPreview = document.getElementById("avatarPreview");

function getAvatarUrl(name) { return `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=1E1E1E`; }

if(localStorage.getItem("playerName")) playerNameInput.value = localStorage.getItem("playerName");

function updateLocalAvatar() { avatarPreview.src = getAvatarUrl(playerNameInput.value || "Unknown"); }
playerNameInput.addEventListener('input', updateLocalAvatar);
updateLocalAvatar();

function validateName() {
    const name = playerNameInput.value.trim() || "Unknown System";
    localStorage.setItem("playerName", name);
    return name;
}
function updateWelcomeMsg() { document.getElementById("welcomeText").innerText = "Welcome, " + validateName() + "!"; }
document.getElementById("saveProfileBtn").onclick = () => {
    updateWelcomeMsg();
    socket.emit("update-profile", { name: validateName() });
    closeAllModals();
};

// --- CHAT SYSTEM ---
function setChatView(view) {
    currentChatView = view;
    if(view === "GLOBAL") {
        document.getElementById("chatToggleGlobal").classList.add("active");
        document.getElementById("chatToggleRoom").classList.remove("active");
        document.getElementById("globalChatBox").classList.remove("hidden");
        document.getElementById("roomChatBox").classList.add("hidden");
        document.getElementById("globalChatBox").scrollTop = document.getElementById("globalChatBox").scrollHeight;
    } else {
        document.getElementById("chatToggleGlobal").classList.remove("active");
        document.getElementById("chatToggleRoom").classList.add("active");
        document.getElementById("globalChatBox").classList.add("hidden");
        document.getElementById("roomChatBox").classList.remove("hidden");
        document.getElementById("roomChatBox").scrollTop = document.getElementById("roomChatBox").scrollHeight;
    }
}

// --- MODAL SYSTEM ---
const modalOverlay = document.getElementById("modalOverlay");
function openModal(id) {
    document.querySelectorAll('.modal').forEach(m => m.classList.add("hidden"));
    modalOverlay.classList.remove("hidden");
    document.getElementById(id).classList.remove("hidden");
    
    if(id === "numpadModal") {
        document.querySelector(".numpad-wrapper").classList.remove("hidden");
        document.getElementById("waitingState").classList.add("hidden");
        currentCodeInput = "";
        displayCode.innerText = "__";
    }
    if(id === "shareModal") {
        const qrDiv = document.getElementById("qrContainer");
        if (qrDiv.innerHTML === "" && typeof QRCode !== "undefined") {
            const link = document.getElementById("shareLink").innerText.replace('content_copy', '').trim();
            new QRCode(qrDiv, { text: link, width: 128, height: 128, colorDark : "#ffffff", colorLight : "#1E1E1E" });
        }
    }
}
function closeAllModals() {
    modalOverlay.classList.add("hidden");
    document.querySelectorAll('.modal').forEach(m => m.classList.add("hidden"));
}
modalOverlay.onclick = (e) => { if(e.target === modalOverlay) closeAllModals(); };


// --- NAV SYSTEM ---
function updateBottomNav() {
    const navSlot2 = document.getElementById("navSlot2");
    const navSlot3 = document.getElementById("navSlot3");
    const navSlot4 = document.getElementById("navSlot4");
    const navSlot4Icon = document.getElementById("navSlot4Icon");
    const navOnlineCount = document.getElementById("navOnlineCount");

    if (appState === "HOME") {
        navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn blue">Join/Create</button></div>`;
        navSlot4Icon.innerText = "explore";
        document.getElementById("navSlot4Label").innerText = "Games";
        document.getElementById("navSlot2Label").innerText = "Online";
        
        document.getElementById("navMainBtn").onclick = () => openModal("numpadModal");
        navSlot4.onclick = () => openModal("gamesListModal");
        navSlot2.onclick = null; 
        
        document.getElementById("chatToggleRoom").classList.add("hidden");
        setChatView("GLOBAL");
    } 
    else if (appState === "ROOM") {
        const btnClass = amIReady ? "green" : "red";
        const btnText = amIReady ? "Ready" : "Not Ready";
        navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn ${btnClass}">${btnText}</button></div>`;
        navSlot4Icon.innerText = "history";
        document.getElementById("navSlot4Label").innerText = "History";
        document.getElementById("navSlot2Label").innerText = "Players";
        
        document.getElementById("navMainBtn").onclick = () => {
            amIReady = !amIReady;
            socket.emit("toggle-ready");
            updateBottomNav(); 
        };
        navSlot4.onclick = () => openModal("historyModal");
        navSlot2.onclick = () => openModal("playersModal");
        
        document.getElementById("chatToggleRoom").classList.remove("hidden");
        setChatView("ROOM");
    }
    else if (appState === "GAME") {
        navSlot3.innerHTML = `<div class="fab-wrapper"><button id="navMainBtn" class="nav-main-btn red">Leave Match</button></div>`;
        navSlot4Icon.innerText = "history";
        document.getElementById("navSlot4Label").innerText = "History";
        document.getElementById("navSlot2Label").innerText = "Players";
        
        document.getElementById("navMainBtn").onclick = () => {
            socket.emit("leave-room", { token: myToken });
            currentRoom = null;
            appState = "HOME";
            showScreen("lobbyScreen");
        };
        navSlot4.onclick = () => openModal("historyModal");
        navSlot2.onclick = () => openModal("playersModal");
        
        document.getElementById("chatToggleRoom").classList.remove("hidden");
        setChatView("ROOM");
    }
}

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    
    if(screenId === "lobbyScreen") {
        appState = "HOME";
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        document.getElementById("activeGameArea").classList.add("hidden");
    }
    updateBottomNav();
    closeAllModals();
}

updateWelcomeMsg();
updateBottomNav(); 

// --- GLOBALS/UTILS ---
document.getElementById("openProfileBtn").onclick = () => openModal("profileModal");
document.getElementById("openShareBtn").onclick = () => openModal("shareModal");
document.getElementById("exitRoomBtn").onclick = () => {
    socket.emit("leave-room", { token: myToken });
    currentRoom = null;
    appState = "HOME";
    showScreen("lobbyScreen");
};
window.copyLink = () => {
    const link = document.getElementById("shareLink").innerText.replace('content_copy', '').trim();
    navigator.clipboard.writeText(link);
    alert("Copied to clipboard!");
};

const sfxPop = new Audio('/static/sounds/pop.mp3');
function playAudioSafe() { sfxPop.play().catch(e => { /* Silently catch strict mobile autoplay blocking */ }); }
function vibrate() { if (navigator.vibrate) navigator.vibrate(40); }

// ----- NUMPAD LOGIC -----
const displayCode = document.getElementById("displayCode");

document.querySelectorAll(".num-key:not(.action)").forEach(btn => {
    btn.onclick = () => {
        vibrate();
        if(currentCodeInput.length < 2) {
            currentCodeInput += btn.innerText;
            displayCode.innerText = currentCodeInput;
        }
    };
});
document.querySelector(".num-key.red").onclick = () => {
    vibrate();
    currentCodeInput = currentCodeInput.slice(0, -1);
    displayCode.innerText = currentCodeInput || "__";
};

document.getElementById("modalJoinBtn").onclick = () => {
    if(isProcessingNumpad) return;
    if(currentCodeInput.length === 2) {
        isProcessingNumpad = true;
        socket.emit("numpad-action", { action: "join", code: currentCodeInput, name: validateName(), token: myToken });
        setTimeout(() => isProcessingNumpad = false, 500); 
    }
};
document.getElementById("modalCreateBtn").onclick = () => {
    if(isProcessingNumpad) return;
    if(currentCodeInput.length === 2) {
        isProcessingNumpad = true;
        socket.emit("numpad-action", { action: "create", code: currentCodeInput, name: validateName(), token: myToken });
        setTimeout(() => isProcessingNumpad = false, 500); 
    }
};

window.joinFromList = (code) => {
    if(isProcessingNumpad) return;
    isProcessingNumpad = true;
    socket.emit("numpad-action", { action: "join", code: code, name: validateName(), token: myToken });
    setTimeout(() => isProcessingNumpad = false, 500);
};

socket.on("numpad-error", (data) => {
    isProcessingNumpad = false; 
    alert(data.msg); 
    if(data.msg.includes("kicked") || data.msg.includes("expired")) {
        socket.emit("leave-room", { token: myToken });
        currentRoom = null;
        appState = "HOME";
        showScreen("lobbyScreen");
    }
});


// ----- NETWORK / REJOIN -----
socket.on("disconnect", () => {
    document.getElementById("navPing").innerText = "Disc";
    const dot = document.querySelector(".ping-box .dot");
    if (dot) dot.className = "dot red";
});

socket.on("offer-rejoin", (data) => {
    openModal("rejoinModal");
    document.getElementById("rejoinRoomName").innerText = data.room_name;
    let timeLeft = Math.floor(data.time_left);
    document.getElementById("rejoinTimer").innerText = timeLeft;
    
    clearInterval(rejoinInterval);
    rejoinInterval = setInterval(() => {
        timeLeft--;
        document.getElementById("rejoinTimer").innerText = timeLeft;
        if(timeLeft <= 0) {
            clearInterval(rejoinInterval);
            closeAllModals();
        }
    }, 1000);
});

document.getElementById("rejoinAcceptBtn").onclick = () => {
    socket.emit("confirm-rejoin", { token: myToken, accept: true });
    clearInterval(rejoinInterval);
    closeAllModals();
};
document.getElementById("rejoinDeclineBtn").onclick = () => {
    socket.emit("confirm-rejoin", { token: myToken, accept: false });
    clearInterval(rejoinInterval);
    closeAllModals();
};

socket.on("update-stats", (stats) => {
    if(appState === "HOME") document.getElementById("navOnlineCount").innerText = stats.online;
});

socket.on("update-room-list", (rooms) => {
    const list = document.getElementById("roomList");
    list.innerHTML = "";
    
    if (rooms.length === 0) {
        list.innerHTML = `<div class="empty-state"><span class="material-icons" style="font-size: 48px; color: var(--text-muted);">videogame_asset_off</span><p>Want to play a game? No rooms available.</p><p class="text-muted">Create one and enjoy!</p></div>`;
        return;
    }

    rooms.forEach(room => {
        const div = document.createElement("div");
        div.className = "room-card card";
        
        let actionMarkup = room.is_locked 
            ? `<div style="padding: 10px; color: var(--error);"><span class="material-icons">lock</span></div>` 
            : `<button class="btn primary outline" onclick="joinFromList('${room.code}')">Join</button>`;
        
        div.innerHTML = `
            <div class="room-info">
                <h3>${room.name}</h3>
                <span>${AVAILABLE_GAMES[room.game].name} • ${room.player_count}/${room.max_players} Players</span>
            </div>
            ${actionMarkup}
        `;
        list.appendChild(div);
    });
});

socket.on("waiting-for-room", () => {
    document.querySelector(".numpad-wrapper").classList.add("hidden");
    document.getElementById("waitingState").classList.remove("hidden");
});

document.getElementById("cancelWaitBtn").onclick = () => {
    isProcessingNumpad = false; 
    socket.emit("cancel-wait");
    openModal("numpadModal");
};

// ----- ROOM STATE -----
socket.on("room-joined", (data) => {
    isProcessingNumpad = false; 
    currentRoom = data.code;
    roomData = data.room;
    amIReady = false; 
    
    if(roomData.state === "ROOM") {
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        document.getElementById("activeGameArea").classList.add("hidden");
        document.getElementById("roomChatBox").innerHTML = ""; 
        appState = "ROOM";
    }
    showScreen("roomScreen");
    updateRoomUI(roomData);
});

socket.on("room-updated", (room) => {
    if(room.state === "ROOM" && appState === "GAME") {
        // Back to room
        appState = "ROOM";
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        document.getElementById("activeGameArea").classList.add("hidden");
        document.getElementById("startGameBtn").classList.remove("hidden");
        amIReady = false;
        updateBottomNav();
    }
    updateRoomUI(room);
});

window.kickPlayer = (playerId) => { socket.emit("vote-kick", { target_id: playerId }); };
window.changeGame = (gameId) => { socket.emit("change-game", { game: gameId }); };

function updateRoomUI(room) {
    roomData = room;
    document.getElementById("displayRoomName").innerText = room.name;
    document.getElementById("displayRoomCode").innerText = "#" + currentRoom;
    
    let myHistory = {wins: 0, losses: 0};
    const me = room.players.find(p => p.token === myToken);
    if (me) myHistory = {wins: me.wins, losses: me.losses};
    
    document.getElementById("myWins").innerText = myHistory.wins;
    document.getElementById("myLosses").innerText = myHistory.losses;
    
    if(appState !== "HOME") document.getElementById("navOnlineCount").innerText = room.players.length;
    document.getElementById("modalPlayerCount").innerText = room.players.length;
    document.getElementById("modalMaxPlayers").innerText = AVAILABLE_GAMES[room.game].max;
    
    // Dynamic game selection
    document.querySelectorAll(".game-btn").forEach(btn => {
        if(btn.dataset.game === room.game) btn.classList.add("active");
        else btn.classList.remove("active");
    });
    
    const isHost = socket.id === room.host || (room.host === null);
    const lockRoomBtn = document.getElementById("lockRoomBtn");
    const lockIcon = document.getElementById("lockIcon");
    const hostWarning = document.getElementById("hostWarning");
    const gameBtns = document.querySelectorAll(".game-btn");
    const startGameBtn = document.getElementById("startGameBtn");
    
    if(!isHost) {
        lockRoomBtn.classList.add("hidden");
        hostWarning.classList.remove("hidden");
        gameBtns.forEach(btn => btn.style.pointerEvents = "none");
        if(startGameBtn) startGameBtn.classList.add("hidden");
    } else {
        lockRoomBtn.classList.remove("hidden");
        hostWarning.classList.add("hidden");
        gameBtns.forEach(btn => btn.style.pointerEvents = "auto"); 
        if(startGameBtn && appState === "ROOM") startGameBtn.classList.remove("hidden");
        
        if (room.is_locked) {
            lockIcon.innerText = "lock";
            lockIcon.style.color = "var(--error)";
        } else {
            lockIcon.innerText = "lock_open";
            lockIcon.style.color = "var(--text-main)";
        }
    }

    const playersUl = document.getElementById("playersUl");
    playersUl.innerHTML = "";
    let allReady = true;
    let threshold = Math.floor(room.players.length / 2) + 1;
    
    room.players.forEach(p => {
        if (!p.ready) allReady = false;
        
        const isOffline = p.status === 'disconnected';
        const avatar = `<img src="${getAvatarUrl(p.name)}" class="avatar small ${isOffline ? 'offline-img' : ''}">`;
        const hostIcon = p.id === room.host ? `<span class="material-icons" style="font-size:14px;color:gold;" title="Host">star</span>` : "";
        const readyIcon = p.ready ? 'check_circle' : 'hourglass_empty';
        const readyColor = p.ready ? 'var(--secondary)' : 'var(--text-muted)';
        
        const offlineClass = isOffline ? 'offline-text' : '';
        const offlineBadge = isOffline ? `<span class="badge-offline">Offline</span>` : '';
        
        let currentVotes = 0;
        let didIVote = false;
        if(room.votes && room.votes[p.id]) {
            currentVotes = room.votes[p.id].length;
            didIVote = room.votes[p.id].includes(socket.id);
        }
        
        let kickBtn = "";
        if (p.id !== socket.id && !didIVote) {
            kickBtn = `<button class="kick-btn" onclick="kickPlayer('${p.id}')">Kick (${currentVotes}/${threshold})</button>`;
        } else if (didIVote) {
            kickBtn = `<span class="text-muted" style="font-size:11px;">Voted (${currentVotes}/${threshold})</span>`;
        }

        playersUl.innerHTML += `
            <li class="player-row">
                <div style="display:flex; align-items:center; gap:10px;">
                    ${avatar} 
                    <span class="player-name ${offlineClass}">${p.name} ${hostIcon} ${offlineBadge}</span>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    ${kickBtn}
                    <span class="material-icons" style="color: ${readyColor}">${readyIcon}</span>
                </div>
            </li>`;
    });

    if (isHost && startGameBtn) {
        startGameBtn.disabled = !allReady;
    }
}

document.getElementById("lockRoomBtn").onclick = () => { socket.emit("toggle-lock"); };
document.getElementById("startGameBtn").onclick = () => { socket.emit("start-game"); };


// ----- PLUG & PLAY RENDERER LOGIC -----
socket.on("game-started", (gs) => {
    appState = "GAME";
    document.getElementById("gameSelectionGrid").classList.add("hidden");
    document.getElementById("startGameBtn").classList.add("hidden");
    document.getElementById("activeGameArea").classList.remove("hidden");
    document.getElementById("gameOverlay").classList.add("hidden");
    
    updateBottomNav();
    renderActiveGame(gs);
});

socket.on("game-state-updated", (gs) => {
    if(appState !== "GAME") return;
    renderActiveGame(gs);
});

document.getElementById("returnToRoomBtn").onclick = () => { socket.emit("return-to-room"); };

function renderActiveGame(gs) {
    const gameId = roomData.game;
    const container = document.getElementById("dynamicGameContainer");
    const overlay = document.getElementById("gameOverlay");
    const title = document.getElementById("overlayTitle");
    const sub = document.getElementById("overlaySub");
    const retBtn = document.getElementById("returnToRoomBtn");
    
    // Call the dynamic game renderer for the specific game
    if (ClientGames[gameId]) {
        ClientGames[gameId].render(container, gs, myToken, (data) => {
            socket.emit("make-move", data);
        });
    } else {
        container.innerHTML = `<p style="color: var(--error)">Error: Missing UI logic for "${gameId}"</p>`;
    }
    
    // Manage Generic Game Overlay Flags (Paused, Finished)
    if (gs.status === "paused") {
        overlay.classList.remove("hidden");
        overlay.className = "game-overlay glass-card"; 
        title.innerText = "Game Paused";
        sub.innerText = "Opponent disconnected. Waiting 60s...";
        retBtn.classList.add("hidden");
    } 
    else if (gs.status === "finished") {
        overlay.classList.remove("hidden");
        if(roomData.host === socket.id) retBtn.classList.remove("hidden");
        else retBtn.classList.add("hidden");
        
        if (gs.winner === "DRAW") {
            overlay.className = "game-overlay glass-card";
            title.innerText = "It's a Draw!";
            sub.innerText = "No one wins this time.";
        } 
        else if (gs.winner === "FORFEIT") {
            overlay.className = "game-overlay won glass-card";
            title.innerText = "You Won!";
            sub.innerText = "Opponent Abandoned Match.";
        }
        else {
            if (gs.winner_token === myToken) {
                overlay.className = "game-overlay won glass-card";
                title.innerText = "You Won!";
                sub.innerText = "Flawless Victory.";
            } else {
                overlay.className = "game-overlay lost glass-card";
                title.innerText = "You Lost!";
                sub.innerText = "Better luck next time.";
            }
        }
    } else {
        overlay.classList.add("hidden");
    }
}


// ----- CHAT LOGIC -----
const chatWindow = document.getElementById("chatWindow");
const chatDot = document.getElementById("navChatDot");
const chatInput = document.getElementById("chatInput");
const chatCounter = document.getElementById("chatCounter");
const sendChatBtn = document.getElementById("sendChatBtn");

document.getElementById("chatToggleGlobal").onclick = () => setChatView("GLOBAL");
document.getElementById("chatToggleRoom").onclick = () => setChatView("ROOM");

document.getElementById("navSlot5").onclick = () => {
    chatOpen = !chatOpen;
    chatWindow.classList.toggle("hidden");
    if(chatOpen) {
        chatDot.classList.add("hidden");
        setChatView(currentChatView); 
    }
};

document.getElementById("closeChatBtn").onclick = () => {
    chatOpen = false;
    chatWindow.classList.add("hidden");
};

chatInput.addEventListener("input", () => {
    const remaining = 100 - chatInput.value.length;
    chatCounter.innerText = remaining;
    if (remaining < 0) { 
        chatCounter.style.color = "var(--error)";
        sendChatBtn.disabled = true;
        sendChatBtn.style.opacity = "0.5";
    } else {
        chatCounter.style.color = remaining === 0 ? "var(--error)" : "var(--text-muted)";
        sendChatBtn.disabled = false;
        sendChatBtn.style.opacity = "1";
    }
});

sendChatBtn.onclick = sendChat;
chatInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter" && !sendChatBtn.disabled) sendChat();
});

function sendChat() {
    const text = chatInput.value.trim();
    if (text && text.length <= 100) {
        if(currentChatView === "GLOBAL") {
            socket.emit("send-global-chat", { name: validateName(), text: text });
        } else if (currentRoom) {
            socket.emit("send-chat", { code: currentRoom, name: validateName(), text: text });
        }
        
        chatInput.value = "";
        chatCounter.innerText = "100";
        chatCounter.style.color = "var(--text-muted)";
        sendChatBtn.disabled = false;
        sendChatBtn.style.opacity = "1";
    }
}

socket.on("receive-chat", (msg) => {
    if (msg.sender !== validateName()) playAudioSafe();
    
    const safeText = msg.text.length > 100 ? msg.text.substring(0, 100) + "..." : msg.text;
    const msgHTML = `<div class="chat-msg ${msg.sender === validateName() ? 'me' : 'other'}">
            <span class="sender">${msg.sender}</span>
            <p>${safeText}</p></div>`;
            
    if(msg.is_global) {
        const box = document.getElementById("globalChatBox");
        box.innerHTML += msgHTML;
        box.scrollTop = box.scrollHeight;
    } else {
        const box = document.getElementById("roomChatBox");
        box.innerHTML += msgHTML;
        box.scrollTop = box.scrollHeight;
    }

    if (!chatOpen && msg.sender !== validateName()) {
        chatDot.classList.remove("hidden"); 
        
        const toastContainer = document.getElementById("toastContainer");
        const toast = document.createElement("div");
        toast.className = "chat-toast";
        toast.innerHTML = `<strong>${msg.is_global ? '[Global] ' : ''}${msg.sender}:</strong> ${safeText}`;
        toastContainer.prepend(toast); 
        
        activeToasts++;
        if(activeToasts > 3) {
            toastContainer.lastChild.remove();
            activeToasts--;
        }
        
        setTimeout(() => {
            if(toastContainer.contains(toast)) {
                toast.remove();
                activeToasts--;
            }
        }, 2000); 
    }
});

// --- PING TELEMETRY ---
setInterval(() => { socket.emit("ping-server", Date.now()); }, 2000);

socket.on("pong-client", (server_time) => {
    const latency = Date.now() - server_time;
    document.getElementById("navPing").innerText = latency;
    
    const dot = document.querySelector(".ping-box .dot");
    if (dot) {
        dot.className = "dot";
        if (latency < 50) dot.classList.add("green");
        else if (latency < 150) dot.classList.add("orange");
        else dot.classList.add("red");
    }
});