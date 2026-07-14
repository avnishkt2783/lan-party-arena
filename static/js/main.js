// --- PLUG AND PLAY FRONTEND REGISTRY ---
const ClientGames = {
    "tictactoe": {
        render: (container, gs, myToken, emitMove) => {
            let html = `<div class="ttt-board">`;
            gs.board.forEach((cell, idx) => {
                const color = cell === 'X' ? 'var(--secondary)' : 'var(--error)';
                const content = cell ? cell : '';
                html += `<div class="ttt-cell ${cell ? 'filled' : ''}" style="color: ${color}" data-idx="${idx}">${content}</div>`;
            });
            html += `</div>`;
            container.innerHTML = html;
            
            container.querySelectorAll('.ttt-cell').forEach(cell => {
                cell.onclick = () => {
                    if(!cell.classList.contains('filled') && gs.status === "playing") {
                        emitMove({ index: cell.getAttribute("data-idx") });
                    }
                };
            });
        }
    },
    "bingo": {
        render: (container, gs, myToken, emitMove) => {
            let p_state = gs.players_state[myToken];
            if (!p_state) return;
            
            const size = gs.size;
            const fSize = size === 5 ? '1.5rem' : (size === 7 ? '1.1rem' : '0.8rem');
            const bPad = size === 9 ? '2px' : '5px';
            let oppToken = Object.keys(gs.players_state).find(t => t !== myToken);
            
            if (gs.status === "prep") {
                let max_num = size * size;
                let board = p_state.board.slice(); 
                
                let html = `<div style="text-align:center; margin-bottom:15px;">
                    <h3 style="color:var(--secondary);">Fill Your Board</h3>
                    <p class="text-muted">Click tiles to place numbers sequentially.</p>
                </div>
                <div class="bingo-board" style="grid-template-columns: repeat(${size}, 1fr); gap:${bPad};">`;
                
                board.forEach((val, i) => {
                    html += `<div class="bingo-cell ${val ? 'marked' : ''}" data-idx="${i}" style="font-size: ${fSize};">${val || ''}</div>`;
                });
                
                html += `</div>
                <div style="display:flex; gap:10px; margin-top:15px;">
                    <button id="bingoAutoBtn" class="btn secondary outline" style="flex:1;">Auto Fill</button>
                    <button id="bingoClearBtn" class="btn red" style="flex:1;">Eraser</button>
                </div>
                <button id="bingoReadyBtn" class="btn ${p_state.ready ? 'green' : 'primary'}" style="width:100%; margin-top:10px;">
                    ${p_state.ready ? 'Ready to Battle!' : 'Confirm Ready'}
                </button>`;
                
                container.innerHTML = html;
                
                let getNextNum = () => {
                    for(let i=1; i<=max_num; i++) if(!board.includes(i)) return i;
                    return null;
                };
                
                container.querySelectorAll('.bingo-cell').forEach(cell => {
                    cell.onclick = () => {
                        if (p_state.ready) return;
                        let idx = parseInt(cell.dataset.idx);
                        if (board[idx]) {
                            board[idx] = null; 
                        } else {
                            let n = getNextNum();
                            if (n) board[idx] = n;
                        }
                        emitMove({ action: "update_board", board: board });
                    }
                });
                
                container.querySelector('#bingoAutoBtn').onclick = () => {
                    if (p_state.ready) return;
                    let avail = [];
                    for(let i=1; i<=max_num; i++) if(!board.includes(i)) avail.push(i);
                    avail.sort(() => Math.random() - 0.5);
                    board = board.map(v => v ? v : avail.pop());
                    emitMove({ action: "update_board", board: board });
                };
                
                container.querySelector('#bingoClearBtn').onclick = () => {
                    if (p_state.ready) return;
                    emitMove({ action: "update_board", board: new Array(max_num).fill(null) });
                };
                
                container.querySelector('#bingoReadyBtn').onclick = () => {
                    if(!board.includes(null)) emitMove({ action: "ready" });
                    else alert("Fill all tiles before starting!");
                };
            } 
            else if (gs.status === "playing") {
                let isMyTurn = gs.turn === myToken;

                let html = `<div style="text-align:center; margin-bottom:10px; background:rgba(0,0,0,0.2); padding:10px; border-radius:8px;">
                    <h2 style="color: ${isMyTurn ? 'var(--success)' : 'var(--error)'}; margin-bottom:5px;">
                        ${isMyTurn ? 'Your Turn' : 'Opponent Thinking...'}
                    </h2>
                    <div style="font-size:12px; font-weight:bold; color:var(--secondary)">
                        You: ${p_state.lines}/${gs.target_lines} Lines Completed
                    </div>
                </div>`;
                
                if (gs.mode === "didie") {
                    let myLast = gs.last_roll ? gs.last_roll[myToken] : "-";
                    let oppLast = gs.last_roll ? gs.last_roll[oppToken] : "-";
                    html += `<div style="background:rgba(255,255,255,0.05); padding:10px; border-radius:8px; margin-bottom:10px; text-align:center;">
                        <div style="display:flex; justify-content:space-around; margin-bottom: 5px;">
                            <span class="text-muted">My Die: <b style="color:white; font-size:14px;">${myLast}</b></span>
                            <span class="text-muted">Opp Die: <b style="color:white; font-size:14px;">${oppLast}</b></span>
                        </div>
                        ${isMyTurn ? `<button id="bingoRollBtn" class="btn primary" style="width:100%">Roll Dice 🎲</button>` : ''}
                    </div>`;
                }
                
                if (gs.mode === "danger") {
                    let btnText = window.bingoDangerActive ? "Turn Off Power" : `Activate Power (${p_state.danger_moves} left)`;
                    let activeClass = window.bingoDangerActive ? 'danger-pulse' : 'secondary';
                    html += `<button id="bingoDangerBtn" class="btn ${activeClass}" style="width:100%; margin-bottom:10px;" ${p_state.danger_moves===0 && !window.bingoDangerActive ? 'disabled':''}>
                        ${btnText}
                    </button>`;
                }

                if (gs.mode === "freeze" && gs.frozen_nums) {
                    let myNum = gs.frozen_nums[myToken];
                    let oppNum = gs.frozen_nums[oppToken];
                    html += `<div style="font-size:11px; background:rgba(0,0,0,0.2); padding:8px; border-radius:6px; color:#93c5fd; text-align:center; margin-bottom:10px;">
                        Your Frozen Target: <b>${myNum}</b> (Opponent blocked)<br>
                        Opponent's Target: <b style="color:var(--error);">${oppNum}</b> (You are blocked)
                    </div>`;
                }
                
                html += `<div class="bingo-board" style="grid-template-columns: repeat(${size}, 1fr); gap:${bPad};">`;
                p_state.board.forEach((val, i) => {
                    let marked = false;
                    if (gs.mode === "didie") marked = gs.called_numbers[myToken].includes(val);
                    else marked = gs.called_numbers.includes(val);
                    
                    let isMyFrozen = (gs.mode === "freeze" && gs.frozen_nums && gs.frozen_nums[myToken] === val);
                    let isOppFrozen = (gs.mode === "freeze" && gs.frozen_nums && gs.frozen_nums[oppToken] === val);
                    
                    let extraClass = marked ? 'marked' : '';
                    if (isMyFrozen) extraClass += ' frozen-mine';
                    if (isOppFrozen) extraClass += ' frozen-opp';
                    
                    if (window.bingoDangerActive && window.bingoDangerOldNum === val) extraClass += ' danger-selected';
                    
                    html += `<div class="bingo-cell ${extraClass}" data-idx="${i}" data-val="${val}" style="font-size: ${fSize};">${val}</div>`;
                });
                html += `</div>`;
                
                container.innerHTML = html;
                
                if (gs.mode === "didie" && isMyTurn) {
                    let rb = container.querySelector('#bingoRollBtn');
                    if (rb) rb.onclick = () => emitMove({action: "roll"});
                }
                
                let db = container.querySelector('#bingoDangerBtn');
                if (db) db.onclick = () => {
                    if (window.bingoDangerActive) {
                        window.bingoDangerActive = false;
                        window.bingoDangerOldNum = null;
                    } else {
                        window.bingoDangerActive = true;
                        window.bingoDangerOldNum = null;
                    }
                    emitMove({action: "dummy"}); 
                };
                
                container.querySelectorAll('.bingo-cell').forEach(cell => {
                    cell.onclick = () => {
                        let idx = parseInt(cell.dataset.idx);
                        let val = parseInt(cell.dataset.val);
                        
                        let marked = false;
                        if (gs.mode === "didie") marked = gs.called_numbers[myToken].includes(val);
                        else marked = gs.called_numbers.includes(val);
                        
                        // Strict Danger Mode Multi-Click Flow
                        if (window.bingoDangerActive) {
                            if (window.bingoDangerOldNum == null) {
                                if (marked) {
                                    window.bingoDangerOldNum = val;
                                    emitMove({action: "dummy"}); 
                                } else {
                                    alert("First click must erase a FILLED tile.");
                                }
                            } else {
                                if (!marked) {
                                    emitMove({action: "danger_swap", old_num: window.bingoDangerOldNum, new_num: val});
                                    window.bingoDangerActive = false;
                                    window.bingoDangerOldNum = null;
                                } else {
                                    alert("Second click must fill an EMPTY tile.");
                                }
                            }
                            return;
                        }
                        
                        // Normal turn
                        if (!isMyTurn) return;
                        if (gs.mode !== "didie" && !marked) {
                            emitMove({action: "call", num: val});
                        }
                    }
                });
            }
        }
    }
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

function initDynamicUI() {
    const catalogue = document.getElementById("gamesCatalogueUl");
    catalogue.innerHTML = "";
    Object.keys(AVAILABLE_GAMES).forEach((gameId) => {
        const g = AVAILABLE_GAMES[gameId];
        catalogue.innerHTML += `
            <li style="padding:15px; background:rgba(255,255,255,0.05); border-radius:8px; display:flex; align-items:center; gap:10px;">
                <span style="font-size:24px;">${g.icon}</span> <b>${g.name}</b> (${g.max} Players)
            </li>`;
    });
}
initDynamicUI();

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

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(el => el.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
    if(screenId === "lobbyScreen") {
        appState = "HOME";
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        document.getElementById("activeGameArea").classList.add("hidden");
        document.getElementById("gameOptionsArea").classList.add("hidden");
        document.getElementById("startGameBtn").classList.add("hidden");
    }
    updateBottomNav();
    closeAllModals();
}

updateWelcomeMsg();

document.getElementById("openProfileBtn").onclick = () => openModal("profileModal");
document.getElementById("openShareBtn").onclick = () => openModal("shareModal");
window.copyLink = () => {
    const link = document.getElementById("shareLink").innerText.replace('content_copy', '').trim();
    navigator.clipboard.writeText(link);
    alert("Copied to clipboard!");
};

const sfxPop = new Audio('/static/sounds/pop.mp3');
function playAudioSafe() { sfxPop.play().catch(e => { /* Silently catch strict mobile autoplay blocking */ }); }
function vibrate() { if (navigator.vibrate) navigator.vibrate(40); }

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
    } else {
        appState = "GAME";
    }
    showScreen("roomScreen");
    updateRoomUI(roomData);
});

socket.on("room-updated", (room) => {
    if(room.state === "ROOM" && appState === "GAME") {
        appState = "ROOM";
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        document.getElementById("activeGameArea").classList.add("hidden");
        amIReady = false;
        updateBottomNav();
    }
    updateRoomUI(room);
});

window.kickPlayer = (playerId) => { socket.emit("vote-kick", { target_id: playerId }); };
window.changeGame = (gameId) => { socket.emit("change-game", { game: gameId }); };

window.updateGameOption = (optId, val) => {
    socket.emit("change-game-options", { id: optId, val: val });
};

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
    
    const isHost = socket.id === room.host || (room.host === null);
    const lockRoomBtn = document.getElementById("lockRoomBtn");
    const lockIcon = document.getElementById("lockIcon");
    const hostWarning = document.getElementById("hostWarning");
    const startGameBtn = document.getElementById("startGameBtn");
    const optArea = document.getElementById("gameOptionsArea");
    
    // UI Phase Visibility Constraints
    if (room.state === "GAME") {
        startGameBtn.classList.add("hidden");
        optArea.classList.add("hidden");
        document.getElementById("gameSelectionGrid").classList.add("hidden");
        document.getElementById("activeGameArea").classList.remove("hidden");
    } else {
        document.getElementById("activeGameArea").classList.add("hidden");
        document.getElementById("gameSelectionGrid").classList.remove("hidden");
        
        // Build Dropdown
        let optionsHtml = '';
        Object.keys(AVAILABLE_GAMES).forEach((gameId) => {
            const g = AVAILABLE_GAMES[gameId];
            optionsHtml += `<option value="${gameId}" ${gameId === room.game ? 'selected' : ''}>${g.icon} ${g.name}</option>`;
        });
        const selContainer = document.getElementById("gameSelectionGrid");
        selContainer.innerHTML = `<select id="gameSelectorDropdown" class="material-input" style="background:#2c2f38; border:1px solid #333; padding:10px; border-radius:6px; color:white; width:100%; appearance:auto;" ${!isHost ? 'disabled' : ''}>${optionsHtml}</select>`;
        
        if (isHost) {
            document.getElementById("gameSelectorDropdown").onchange = (e) => changeGame(e.target.value);
        }

        if(!isHost) {
            lockRoomBtn.classList.add("hidden");
            hostWarning.classList.remove("hidden");
            startGameBtn.classList.add("hidden");
        } else {
            lockRoomBtn.classList.remove("hidden");
            hostWarning.classList.add("hidden");
            startGameBtn.classList.remove("hidden");
            if (room.is_locked) {
                lockIcon.innerText = "lock";
                lockIcon.style.color = "var(--error)";
            } else {
                lockIcon.innerText = "lock_open";
                lockIcon.style.color = "var(--text-main)";
            }
        }

        const gOpts = AVAILABLE_GAMES[room.game].options;
        if (gOpts && gOpts.length > 0) {
            optArea.classList.remove("hidden");
            let html = '<h4 class="text-muted" style="margin-bottom:10px;">Game Settings</h4>';
            gOpts.forEach(opt => {
                const currentVal = (room.game_options && room.game_options[opt.id]) ? room.game_options[opt.id] : opt.choices[0][0];
                html += `<div style="display:flex; justify-content:space-between; margin-bottom:10px; align-items:center;">
                    <span style="font-size:14px; font-weight:bold;">${opt.label}</span>
                    <select onchange="updateGameOption('${opt.id}', this.value)" ${isHost ? '' : 'disabled'} style="background:#2c2f38; color:white; border:none; padding:6px 12px; border-radius:4px;">
                        ${opt.choices.map(c => `<option value="${c[0]}" ${c[0] === currentVal ? 'selected' : ''}>${c[1]}</option>`).join('')}
                    </select>
                </div>`;
            });
            optArea.innerHTML = html;
        } else {
            optArea.classList.add("hidden");
            optArea.innerHTML = '';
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
        const readyColor = p.ready ? 'var(--success)' : 'var(--text-muted)';
        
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

document.getElementById("startGameBtn").onclick = () => { socket.emit("start-game"); };
document.getElementById("lockRoomBtn").onclick = () => { socket.emit("toggle-lock"); };

socket.on("game-started", (gs) => {
    appState = "GAME";
    document.getElementById("gameSelectionGrid").classList.add("hidden");
    document.getElementById("gameOptionsArea").classList.add("hidden");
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
    
    if (ClientGames[gameId]) {
        ClientGames[gameId].render(container, gs, myToken, (data) => {
            socket.emit("make-move", data);
        });
    } else {
        container.innerHTML = `<p style="color: var(--error)">Error: Missing UI logic for "${gameId}"</p>`;
    }
    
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

document.getElementById("exitRoomBtn").onclick = () => openModal("leaveConfirmModal");

function updateBottomNav() {
    const navSlot2 = document.getElementById("navSlot2");
    const navSlot3 = document.getElementById("navMainBtnWrapper");
    const navSlot4 = document.getElementById("navSlot4");
    const navSlot4Icon = document.getElementById("navSlot4Icon");

    if (appState === "HOME") {
        navSlot3.innerHTML = `<button id="navMainBtn" class="nav-main-btn blue">Join/Create</button>`;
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
        navSlot3.innerHTML = `
            <div class="ready-switch-wrapper">
                <span class="ready-label ${!amIReady ? 'active red' : ''}">Not Ready</span>
                <label class="switch">
                    <input type="checkbox" id="navReadySwitch" ${amIReady ? 'checked' : ''}>
                    <span class="slider round"></span>
                </label>
                <span class="ready-label ${amIReady ? 'active green' : ''}">Ready</span>
            </div>
        `;
        navSlot4Icon.innerText = "history";
        document.getElementById("navSlot4Label").innerText = "History";
        document.getElementById("navSlot2Label").innerText = "Players";
        
        document.getElementById("navReadySwitch").onchange = (e) => {
            amIReady = e.target.checked;
            socket.emit("toggle-ready", {state: amIReady});
            updateBottomNav(); 
        };
        navSlot4.onclick = () => openModal("historyModal");
        navSlot2.onclick = () => openModal("playersModal");
        
        document.getElementById("chatToggleRoom").classList.remove("hidden");
        setChatView("ROOM");
    }
    else if (appState === "GAME") {
        navSlot3.innerHTML = `<button id="navMainBtn" class="nav-main-btn red">Leave Match</button>`;
        navSlot4Icon.innerText = "history";
        document.getElementById("navSlot4Label").innerText = "History";
        document.getElementById("navSlot2Label").innerText = "Players";
        
        document.getElementById("navMainBtn").onclick = () => openModal("leaveConfirmModal");
        navSlot4.onclick = () => openModal("historyModal");
        navSlot2.onclick = () => openModal("playersModal");
        
        document.getElementById("chatToggleRoom").classList.remove("hidden");
        setChatView("ROOM");
    }
}

document.getElementById("confirmLeaveBtn").onclick = () => {
    socket.emit("forfeit-match"); // Safely ends game but keeps room alive
    closeAllModals();
};
document.getElementById("cancelLeaveBtn").onclick = () => closeAllModals();
updateBottomNav();
