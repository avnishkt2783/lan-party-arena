# import time
# import math
# from flask_socketio import emit, join_room, leave_room
# from flask import request
# from room_manager import rooms, generate_numeric_code, get_public_rooms, GAME_LIMITS

# user_rooms = {}        
# online_users = {}      
# session_store = {}     
# pending_joins = {}     

# def broadcast_stats(socketio):
#     socketio.emit("update-stats", {"online": len(online_users)})

# def check_tictactoe_win(board):
#     win_states = [(0,1,2), (3,4,5), (6,7,8), (0,3,6), (1,4,7), (2,5,8), (0,4,8), (2,4,6)]
#     for a, b, c in win_states:
#         if board[a] and board[a] == board[b] == board[c]:
#             return board[a]
#     if all(cell is not None for cell in board):
#         return "DRAW"
#     return None

# def register_events(socketio):

#     def cleanup_player(sid, token=None):
#         if sid in user_rooms:
#             code = user_rooms.pop(sid)
#             if code in rooms:
#                 room = rooms[code]
                
#                 if "votes" in room:
#                     for target, voters in list(room["votes"].items()):
#                         if sid in voters: voters.remove(sid)
                
#                 # Identify if they were in an active game
#                 was_in_game = False
#                 if room["state"] == "GAME" and room["game_state"]["status"] == "playing":
#                     # Check if the leaving token is an active player
#                     active_tokens = list(room["game_state"]["players"].values())
#                     if token in active_tokens:
#                         was_in_game = True
                
#                 room["players"] = [p for p in room["players"] if p["id"] != sid]
#                 leave_room(code, sid=sid)
                
#                 if len(room["players"]) == 0:
#                     del rooms[code]
#                 else:
#                     if room.get("host") == sid:
#                         online_players = [p for p in room["players"] if p.get("status") != "disconnected"]
#                         room["host"] = online_players[0]["id"] if online_players else room["players"][0]["id"]
                    
#                     # Handle Forfeit / Pause if game was active
#                     if was_in_game:
#                         # Automatically concede if a player fully leaves (not just disconnects)
#                         room["game_state"]["status"] = "finished"
#                         room["game_state"]["winner"] = "FORFEIT"
#                         # Give the remaining player a win
#                         remaining_tokens = [t for t in room["game_state"]["players"].values() if t != token]
#                         if remaining_tokens:
#                             winner_token = remaining_tokens[0]
#                             for p in room["players"]:
#                                 if p["token"] == winner_token:
#                                     p["wins"] += 1
#                                     room["game_state"]["winner_token"] = winner_token
#                                     break
#                         socketio.emit("game-state-updated", room["game_state"], to=code)

#                     socketio.emit("room-updated", room, to=code)
                
#                 socketio.emit("update-room-list", get_public_rooms())
        
#         if sid in pending_joins: del pending_joins[sid]
#         if token and token in session_store:
#             session_store[token]["room"] = None
#             session_store[token]["status"] = "connected"
        
#         broadcast_stats(socketio)

#     def delayed_kick(token, old_sid):
#         socketio.sleep(60)
#         session = session_store.get(token)
#         if session and session.get("status") == "disconnected":
#             # Time expired. If in game, it triggers forfeit inside cleanup_player
#             cleanup_player(old_sid, token)
#             del session_store[token]

#     @socketio.on("connect")
#     def handle_connect(auth):
#         token = auth.get("token") if auth else None
#         if not token: return False 
            
#         if token in session_store:
#             session = session_store[token]
#             room_code = session.get("room")
#             if session.get("status") == "disconnected" and room_code and room_code in rooms:
#                 time_since_dc = time.time() - session.get("disconnect_time", time.time())
#                 if time_since_dc < 60:
#                     emit("offer-rejoin", {
#                         "code": room_code, "room_name": rooms[room_code]["name"], "time_left": 60 - time_since_dc
#                     })
#                 else:
#                     cleanup_player(session["sid"], token)
#             else:
#                 session["sid"] = request.sid 
#                 session["status"] = "connected"
#                 online_users[request.sid] = {"name": session["name"], "ping": 0, "state": "Connected"}
#                 emit("update-room-list", get_public_rooms())
#         else:
#             session_store[token] = {"sid": request.sid, "room": None, "status": "connected", "name": "Unknown"}
#             online_users[request.sid] = {"name": "Connecting...", "ping": 0, "state": "Connected"}
#             emit("update-room-list", get_public_rooms())
#         broadcast_stats(socketio)
        
#     @socketio.on("update-profile")
#     def update_profile(data):
#         if request.sid in online_users:
#             online_users[request.sid]["name"] = data["name"]
#             code = user_rooms.get(request.sid)
#             if code and code in rooms:
#                 for p in rooms[code]["players"]:
#                     if p["id"] == request.sid:
#                         p["name"] = data["name"]
#                         break
#                 socketio.emit("room-updated", rooms[code], to=code)

#     @socketio.on("confirm-rejoin")
#     def confirm_rejoin(data):
#         token = data.get("token")
#         accept = data.get("accept")
        
#         if token in session_store:
#             session = session_store[token]
#             room_code = session.get("room")
#             old_sid = session.get("sid")
            
#             session["sid"] = request.sid
#             session["status"] = "connected"
#             online_users[request.sid] = {"name": session["name"], "ping": 0, "state": "Connected"}
            
#             if not accept:
#                 cleanup_player(old_sid, token)
#             elif room_code and room_code in rooms:
#                 user_rooms[request.sid] = room_code
#                 if old_sid in user_rooms: del user_rooms[old_sid]
                
#                 join_room(room_code)
#                 room = rooms[room_code]
                
#                 for p in room["players"]:
#                     if p["token"] == token:
#                         p["id"] = request.sid
#                         p["status"] = "connected" 
#                         break
                
#                 if room.get("host") == old_sid: room["host"] = request.sid
                    
#                 if "votes" in room:
#                     for t_id, voters in list(room["votes"].items()):
#                         if old_sid in voters:
#                             voters.remove(old_sid)
#                             voters.add(request.sid)
                            
#                 # UNPAUSE GAME IF NEEDED
#                 if room["state"] == "GAME" and room["game_state"]["status"] == "paused":
#                     room["game_state"]["status"] = "playing"
#                     socketio.emit("game-state-updated", room["game_state"], to=room_code)
                        
#                 emit("room-joined", {"code": room_code, "room": room})
#                 socketio.emit("room-updated", room, to=room_code)
#                 broadcast_stats(socketio)
#             else:
#                 emit("numpad-error", {"msg": "Room no longer exists."})
#                 cleanup_player(old_sid, token)

#     @socketio.on("disconnect")
#     def handle_disconnect():
#         if request.sid in online_users: del online_users[request.sid]
#         broadcast_stats(socketio)

#         token_to_disconnect = next((t for t, d in session_store.items() if d["sid"] == request.sid), None)
#         if token_to_disconnect:
#             session_store[token_to_disconnect]["status"] = "disconnected"
#             session_store[token_to_disconnect]["disconnect_time"] = time.time()
            
#             room_code = user_rooms.get(request.sid)
#             if room_code and room_code in rooms:
#                 room = rooms[room_code]
#                 for p in room["players"]:
#                     if p["id"] == request.sid: p["status"] = "disconnected"
                
#                 # PAUSE ACTIVE GAME
#                 if room["state"] == "GAME" and room["game_state"]["status"] == "playing":
#                     active_tokens = list(room["game_state"]["players"].values())
#                     if token_to_disconnect in active_tokens:
#                         room["game_state"]["status"] = "paused"
#                         socketio.emit("game-state-updated", room["game_state"], to=room_code)
                        
#                 socketio.emit("room-updated", room, to=room_code)
#             socketio.start_background_task(delayed_kick, token_to_disconnect, request.sid)

#     @socketio.on("ping-server")
#     def handle_ping(client_time):
#         emit("pong-client", client_time)

#     @socketio.on("numpad-action")
#     def handle_numpad(data):
#         code = data["code"]
#         action = data["action"]
#         name = data["name"]
#         token = data["token"]
        
#         if request.sid in user_rooms: return emit("numpad-error", {"msg": "You are already in a room."})

#         online_users[request.sid]["name"] = name 
#         if token in session_store: session_store[token]["name"] = name

#         if action == "create":
#             if code in rooms: return emit("numpad-error", {"msg": "Room already exists!"})
            
#             rooms[code] = {
#                 "name": f"{name}'s Room", "host": request.sid, "is_locked": False, 
#                 "is_public": True, "game": "tictactoe", "state": "ROOM",
#                 "players": [{"id": request.sid, "token": token, "name": name, "ready": False, "status": "connected", "wins": 0, "losses": 0}],
#                 "votes": {}, "game_state": {}, "chat": []
#             }
#             user_rooms[request.sid] = code
#             if token in session_store: session_store[token]["room"] = code
            
#             join_room(code)
#             emit("room-joined", {"code": code, "room": rooms[code]})
            
#             for waiting_sid, info in list(pending_joins.items()):
#                 if info["code"] == code:
#                     # Enforce Limit on pending users
#                     if len(rooms[code]["players"]) < GAME_LIMITS[rooms[code]["game"]]["max"]:
#                         rooms[code]["players"].append({"id": waiting_sid, "token": info["token"], "name": info["name"], "ready": False, "status": "connected", "wins": 0, "losses": 0})
#                         user_rooms[waiting_sid] = code
#                         if info["token"] in session_store: session_store[info["token"]]["room"] = code
#                         join_room(code, sid=waiting_sid)
#                         socketio.emit("room-joined", {"code": code, "room": rooms[code]}, to=waiting_sid)
#                     del pending_joins[waiting_sid]
            
#             socketio.emit("room-updated", rooms[code], to=code)
#             socketio.emit("update-room-list", get_public_rooms())

#         elif action == "join":
#             if code not in rooms:
#                 pending_joins[request.sid] = {"code": code, "name": name, "token": token}
#                 emit("waiting-for-room")
#                 return
            
#             room = rooms[code]
#             if room.get("is_locked", False):
#                 return emit("numpad-error", {"msg": "Room is locked by host."})
                
#             limit = GAME_LIMITS.get(room["game"], {}).get("max", 2)
#             if len(room["players"]) >= limit:
#                 return emit("numpad-error", {"msg": f"Room is full. Max {limit} players for {room['game']}."})

#             join_room(code)
#             user_rooms[request.sid] = code
#             if token in session_store: session_store[token]["room"] = code
            
#             room["players"].append({"id": request.sid, "token": token, "name": name, "ready": False, "status": "connected", "wins": 0, "losses": 0})
#             emit("room-joined", {"code": code, "room": room})
#             socketio.emit("room-updated", room, to=code)
#             socketio.emit("update-room-list", get_public_rooms())

#     @socketio.on("cancel-wait")
#     def cancel_wait():
#         if request.sid in pending_joins: del pending_joins[request.sid]

#     @socketio.on("change-game")
#     def change_game(data):
#         code = user_rooms.get(request.sid)
#         if code and code in rooms and rooms[code].get("host") == request.sid:
#             new_game = data["game"]
#             limit = GAME_LIMITS.get(new_game, {}).get("max", 2)
#             if len(rooms[code]["players"]) > limit:
#                 return emit("numpad-error", {"msg": f"Too many players in room to switch to {new_game} (Max {limit})."})
            
#             rooms[code]["game"] = new_game
#             for p in rooms[code]["players"]: p["ready"] = False
#             socketio.emit("room-updated", rooms[code], to=code)
#             socketio.emit("update-room-list", get_public_rooms())

#     @socketio.on("toggle-ready")
#     def toggle_ready():
#         code = user_rooms.get(request.sid)
#         if code in rooms:
#             for p in rooms[code]["players"]:
#                 if p["id"] == request.sid:
#                     p["ready"] = not p["ready"]
#                     break
#             socketio.emit("room-updated", rooms[code], to=code)

#     @socketio.on("toggle-lock")
#     def toggle_lock():
#         code = user_rooms.get(request.sid)
#         if code and code in rooms and rooms[code].get("host") == request.sid:
#             rooms[code]["is_locked"] = not rooms[code].get("is_locked", False)
#             socketio.emit("room-updated", rooms[code], to=code)
#             socketio.emit("update-room-list", get_public_rooms()) 

#     @socketio.on("start-game")
#     def start_game():
#         code = user_rooms.get(request.sid)
#         if code and code in rooms and rooms[code].get("host") == request.sid:
#             room = rooms[code]
#             if len(room["players"]) != GAME_LIMITS[room["game"]]["max"]:
#                 return emit("numpad-error", {"msg": f"Need exactly {GAME_LIMITS[room['game']]['max']} players to start."})
                
#             room["state"] = "GAME"
            
#             # Init Tic Tac Toe
#             if room["game"] == "tictactoe":
#                 p1_token = room["players"][0]["token"]
#                 p2_token = room["players"][1]["token"]
#                 room["game_state"] = {
#                     "board": [None] * 9,
#                     "turn": "X",
#                     "players": {"X": p1_token, "O": p2_token},
#                     "status": "playing",
#                     "winner": None
#                 }
            
#             socketio.emit("game-started", room["game_state"], to=code)
#             socketio.emit("room-updated", room, to=code)

#     @socketio.on("make-move")
#     def make_move(data):
#         code = user_rooms.get(request.sid)
#         if code and code in rooms and rooms[code]["state"] == "GAME":
#             room = rooms[code]
#             gs = room["game_state"]
            
#             if gs["status"] != "playing": return
            
#             # Find which symbol this player is
#             my_token = next((t for t, d in session_store.items() if d["sid"] == request.sid), None)
#             my_symbol = None
#             for sym, token in gs["players"].items():
#                 if token == my_token: my_symbol = sym
            
#             if my_symbol != gs["turn"]: return # Not their turn
            
#             idx = int(data["index"])
#             if gs["board"][idx] is not None: return # Cell taken
            
#             # Apply move
#             gs["board"][idx] = my_symbol
            
#             # Check Win/Draw
#             win_result = check_tictactoe_win(gs["board"])
#             if win_result:
#                 gs["status"] = "finished"
#                 gs["winner"] = win_result
#                 if win_result in ["X", "O"]:
#                     winner_token = gs["players"][win_result]
#                     loser_token = gs["players"]["O" if win_result == "X" else "X"]
#                     gs["winner_token"] = winner_token
#                     # Update records
#                     for p in room["players"]:
#                         if p["token"] == winner_token: p["wins"] += 1
#                         if p["token"] == loser_token: p["losses"] += 1
#             else:
#                 gs["turn"] = "O" if gs["turn"] == "X" else "X"
                
#             socketio.emit("game-state-updated", gs, to=code)
#             if gs["status"] == "finished":
#                 socketio.emit("room-updated", room, to=code)

#     @socketio.on("return-to-room")
#     def return_to_room():
#         code = user_rooms.get(request.sid)
#         if code and code in rooms and rooms[code].get("host") == request.sid:
#             rooms[code]["state"] = "ROOM"
#             for p in rooms[code]["players"]: p["ready"] = False
#             socketio.emit("room-updated", rooms[code], to=code)

#     @socketio.on("vote-kick")
#     def vote_kick(data):
#         target_id = data.get("target_id")
#         voter_id = request.sid
#         room_code = user_rooms.get(voter_id)

#         if room_code and room_code in rooms:
#             room = rooms[room_code]
#             if room["host"] == voter_id:
#                 target_token = next((t for t, s in session_store.items() if s["sid"] == target_id), None)
#                 cleanup_player(target_id, target_token)
#                 socketio.emit("numpad-error", {"msg": "You were kicked by the host."}, to=target_id)
#                 return

#             if "votes" not in room: room["votes"] = {}
#             if target_id not in room["votes"]: room["votes"][target_id] = set()
#             if target_id != voter_id:
#                 room["votes"][target_id].add(voter_id)
#                 socketio.emit("room-updated", room, to=room_code) 
            
#             threshold = math.floor(len(room["players"]) / 2) + 1 
#             if len(room["votes"][target_id]) >= threshold:
#                 target_token = next((t for t, s in session_store.items() if s["sid"] == target_id), None)
#                 cleanup_player(target_id, target_token)
#                 socketio.emit("numpad-error", {"msg": "You were vote-kicked from the room."}, to=target_id)

#     @socketio.on("leave-room")
#     def handle_leave_room(data):
#         token = data.get("token")
#         cleanup_player(request.sid, token)

#     @socketio.on("send-chat")
#     def handle_chat(data):
#         code = user_rooms.get(request.sid)
#         if code in rooms:
#             msg = {"sender": data["name"], "text": data["text"], "is_global": False}
#             if "chat" not in rooms[code]: rooms[code]["chat"] = []
#             rooms[code]["chat"].append(msg)
#             emit("receive-chat", msg, to=code)
            
#     @socketio.on("send-global-chat")
#     def handle_global_chat(data):
#         msg = {"sender": data["name"], "text": data["text"], "is_global": True}
#         emit("receive-chat", msg, broadcast=True)



import time
import math
from flask_socketio import emit, join_room, leave_room
from flask import request
from room_manager import rooms, generate_numeric_code, get_public_rooms
from game_manager import init_game, handle_move, handle_forfeit, get_game_limits

user_rooms = {}        
online_users = {}      
session_store = {}     
pending_joins = {}     

def broadcast_stats(socketio):
    socketio.emit("update-stats", {"online": len(online_users)})

def register_events(socketio):

    def cleanup_player(sid, token=None):
        if sid in user_rooms:
            code = user_rooms.pop(sid)
            if code in rooms:
                room = rooms[code]
                
                if "votes" in room:
                    for target, voters in list(room["votes"].items()):
                        if sid in voters: voters.remove(sid)
                
                # Check active game forfeit
                was_in_game = False
                if room["state"] == "GAME" and room.get("game_state", {}).get("status") == "playing":
                    active_tokens = list(room["game_state"].get("players", {}).values())
                    if token in active_tokens:
                        was_in_game = True
                
                room["players"] = [p for p in room["players"] if p["id"] != sid]
                leave_room(code, sid=sid)
                
                if len(room["players"]) == 0:
                    del rooms[code]
                else:
                    if room.get("host") == sid:
                        online_players = [p for p in room["players"] if p.get("status") != "disconnected"]
                        room["host"] = online_players[0]["id"] if online_players else room["players"][0]["id"]
                    
                    if was_in_game:
                        handle_forfeit(room, token)
                        socketio.emit("game-state-updated", room["game_state"], to=code)

                    socketio.emit("room-updated", room, to=code)
                
                socketio.emit("update-room-list", get_public_rooms())
        
        if sid in pending_joins: del pending_joins[sid]
        if token and token in session_store:
            session_store[token]["room"] = None
            session_store[token]["status"] = "connected"
        
        broadcast_stats(socketio)

    def delayed_kick(token, old_sid):
        socketio.sleep(60)
        session = session_store.get(token)
        if session and session.get("status") == "disconnected":
            cleanup_player(old_sid, token)
            del session_store[token]

    @socketio.on("connect")
    def handle_connect(auth):
        token = auth.get("token") if auth else None
        if not token: return False 
            
        if token in session_store:
            session = session_store[token]
            room_code = session.get("room")
            if session.get("status") == "disconnected" and room_code and room_code in rooms:
                time_since_dc = time.time() - session.get("disconnect_time", time.time())
                if time_since_dc < 60:
                    emit("offer-rejoin", {
                        "code": room_code, "room_name": rooms[room_code]["name"], "time_left": 60 - time_since_dc
                    })
                else:
                    cleanup_player(session["sid"], token)
            else:
                session["sid"] = request.sid 
                session["status"] = "connected"
                online_users[request.sid] = {"name": session["name"], "ping": 0, "state": "Connected"}
                emit("update-room-list", get_public_rooms())
        else:
            session_store[token] = {"sid": request.sid, "room": None, "status": "connected", "name": "Unknown"}
            online_users[request.sid] = {"name": "Connecting...", "ping": 0, "state": "Connected"}
            emit("update-room-list", get_public_rooms())
        broadcast_stats(socketio)
        
    @socketio.on("update-profile")
    def update_profile(data):
        if request.sid in online_users:
            online_users[request.sid]["name"] = data["name"]
            code = user_rooms.get(request.sid)
            if code and code in rooms:
                for p in rooms[code]["players"]:
                    if p["id"] == request.sid:
                        p["name"] = data["name"]
                        break
                socketio.emit("room-updated", rooms[code], to=code)

    @socketio.on("confirm-rejoin")
    def confirm_rejoin(data):
        token = data.get("token")
        accept = data.get("accept")
        
        if token in session_store:
            session = session_store[token]
            room_code = session.get("room")
            old_sid = session.get("sid")
            
            session["sid"] = request.sid
            session["status"] = "connected"
            online_users[request.sid] = {"name": session["name"], "ping": 0, "state": "Connected"}
            
            if not accept:
                cleanup_player(old_sid, token)
            elif room_code and room_code in rooms:
                user_rooms[request.sid] = room_code
                if old_sid in user_rooms: del user_rooms[old_sid]
                
                join_room(room_code)
                room = rooms[room_code]
                
                for p in room["players"]:
                    if p["token"] == token:
                        p["id"] = request.sid
                        p["status"] = "connected" 
                        break
                
                if room.get("host") == old_sid: room["host"] = request.sid
                    
                if "votes" in room:
                    for t_id, voters in list(room["votes"].items()):
                        if old_sid in voters:
                            voters.remove(old_sid)
                            voters.add(request.sid)
                            
                # UNPAUSE GAME
                if room["state"] == "GAME" and room.get("game_state", {}).get("status") == "paused":
                    room["game_state"]["status"] = "playing"
                    socketio.emit("game-state-updated", room["game_state"], to=room_code)
                        
                emit("room-joined", {"code": room_code, "room": room})
                socketio.emit("room-updated", room, to=room_code)
                broadcast_stats(socketio)
            else:
                emit("numpad-error", {"msg": "Room no longer exists."})
                cleanup_player(old_sid, token)

    @socketio.on("disconnect")
    def handle_disconnect():
        if request.sid in online_users: del online_users[request.sid]
        broadcast_stats(socketio)

        token_to_disconnect = next((t for t, d in session_store.items() if d["sid"] == request.sid), None)
        if token_to_disconnect:
            session_store[token_to_disconnect]["status"] = "disconnected"
            session_store[token_to_disconnect]["disconnect_time"] = time.time()
            
            room_code = user_rooms.get(request.sid)
            if room_code and room_code in rooms:
                room = rooms[room_code]
                for p in room["players"]:
                    if p["id"] == request.sid: p["status"] = "disconnected"
                
                # PAUSE ACTIVE GAME
                if room["state"] == "GAME" and room.get("game_state", {}).get("status") == "playing":
                    active_tokens = list(room["game_state"].get("players", {}).values())
                    if token_to_disconnect in active_tokens:
                        room["game_state"]["status"] = "paused"
                        socketio.emit("game-state-updated", room["game_state"], to=room_code)
                        
                socketio.emit("room-updated", room, to=room_code)
            socketio.start_background_task(delayed_kick, token_to_disconnect, request.sid)

    @socketio.on("ping-server")
    def handle_ping(client_time):
        emit("pong-client", client_time)

    @socketio.on("numpad-action")
    def handle_numpad(data):
        code = data["code"]
        action = data["action"]
        name = data["name"]
        token = data["token"]
        limits = get_game_limits()
        
        if request.sid in user_rooms: return emit("numpad-error", {"msg": "You are already in a room."})

        online_users[request.sid]["name"] = name 
        if token in session_store: session_store[token]["name"] = name

        if action == "create":
            if code in rooms: return emit("numpad-error", {"msg": "Room already exists!"})
            
            default_game = list(limits.keys())[0]
            rooms[code] = {
                "name": f"{name}'s Room", "host": request.sid, "is_locked": False, 
                "is_public": True, "game": default_game, "state": "ROOM",
                "players": [{"id": request.sid, "token": token, "name": name, "ready": False, "status": "connected", "wins": 0, "losses": 0}],
                "votes": {}, "game_state": {}, "chat": []
            }
            user_rooms[request.sid] = code
            if token in session_store: session_store[token]["room"] = code
            
            join_room(code)
            emit("room-joined", {"code": code, "room": rooms[code]})
            
            for waiting_sid, info in list(pending_joins.items()):
                if info["code"] == code:
                    if len(rooms[code]["players"]) < limits[rooms[code]["game"]]["max"]:
                        rooms[code]["players"].append({"id": waiting_sid, "token": info["token"], "name": info["name"], "ready": False, "status": "connected", "wins": 0, "losses": 0})
                        user_rooms[waiting_sid] = code
                        if info["token"] in session_store: session_store[info["token"]]["room"] = code
                        join_room(code, sid=waiting_sid)
                        socketio.emit("room-joined", {"code": code, "room": rooms[code]}, to=waiting_sid)
                    del pending_joins[waiting_sid]
            
            socketio.emit("room-updated", rooms[code], to=code)
            socketio.emit("update-room-list", get_public_rooms())

        elif action == "join":
            if code not in rooms:
                pending_joins[request.sid] = {"code": code, "name": name, "token": token}
                emit("waiting-for-room")
                return
            
            room = rooms[code]
            if room.get("is_locked", False):
                return emit("numpad-error", {"msg": "Room is locked by host."})
                
            limit = limits.get(room["game"], {}).get("max", 2)
            if len(room["players"]) >= limit:
                return emit("numpad-error", {"msg": f"Room is full. Max {limit} players for {room['game']}."})

            join_room(code)
            user_rooms[request.sid] = code
            if token in session_store: session_store[token]["room"] = code
            
            room["players"].append({"id": request.sid, "token": token, "name": name, "ready": False, "status": "connected", "wins": 0, "losses": 0})
            emit("room-joined", {"code": code, "room": room})
            socketio.emit("room-updated", room, to=code)
            socketio.emit("update-room-list", get_public_rooms())

    @socketio.on("cancel-wait")
    def cancel_wait():
        if request.sid in pending_joins: del pending_joins[request.sid]

    @socketio.on("change-game")
    def change_game(data):
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            new_game = data["game"]
            limits = get_game_limits()
            limit = limits.get(new_game, {}).get("max", 2)
            
            if len(rooms[code]["players"]) > limit:
                return emit("numpad-error", {"msg": f"Too many players in room to switch (Max {limit})."})
            
            rooms[code]["game"] = new_game
            for p in rooms[code]["players"]: p["ready"] = False
            socketio.emit("room-updated", rooms[code], to=code)
            socketio.emit("update-room-list", get_public_rooms())

    @socketio.on("toggle-ready")
    def toggle_ready():
        code = user_rooms.get(request.sid)
        if code in rooms:
            for p in rooms[code]["players"]:
                if p["id"] == request.sid:
                    p["ready"] = not p["ready"]
                    break
            socketio.emit("room-updated", rooms[code], to=code)

    @socketio.on("toggle-lock")
    def toggle_lock():
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            rooms[code]["is_locked"] = not rooms[code].get("is_locked", False)
            socketio.emit("room-updated", rooms[code], to=code)
            socketio.emit("update-room-list", get_public_rooms()) 

    @socketio.on("start-game")
    def start_game():
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            room = rooms[code]
            limits = get_game_limits()
            if len(room["players"]) != limits[room["game"]]["max"]:
                return emit("numpad-error", {"msg": f"Need exactly {limits[room['game']]['max']} players to start."})
                
            room["state"] = "GAME"
            init_game(room)
            
            socketio.emit("game-started", room["game_state"], to=code)
            socketio.emit("room-updated", room, to=code)

    @socketio.on("make-move")
    def process_move(data):
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code]["state"] == "GAME":
            room = rooms[code]
            my_token = next((t for t, d in session_store.items() if d["sid"] == request.sid), None)
            
            # Delegates directly to the game plugin
            if handle_move(room, my_token, data):
                socketio.emit("game-state-updated", room["game_state"], to=code)
                if room["game_state"].get("status") == "finished":
                    socketio.emit("room-updated", room, to=code)

    @socketio.on("return-to-room")
    def return_to_room():
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            rooms[code]["state"] = "ROOM"
            for p in rooms[code]["players"]: p["ready"] = False
            socketio.emit("room-updated", rooms[code], to=code)

    @socketio.on("vote-kick")
    def vote_kick(data):
        target_id = data.get("target_id")
        voter_id = request.sid
        room_code = user_rooms.get(voter_id)

        if room_code and room_code in rooms:
            room = rooms[room_code]
            if room["host"] == voter_id:
                target_token = next((t for t, s in session_store.items() if s["sid"] == target_id), None)
                cleanup_player(target_id, target_token)
                socketio.emit("numpad-error", {"msg": "You were kicked by the host."}, to=target_id)
                return

            if "votes" not in room: room["votes"] = {}
            if target_id not in room["votes"]: room["votes"][target_id] = set()
            if target_id != voter_id:
                room["votes"][target_id].add(voter_id)
                socketio.emit("room-updated", room, to=room_code) 
            
            threshold = math.floor(len(room["players"]) / 2) + 1 
            if len(room["votes"][target_id]) >= threshold:
                target_token = next((t for t, s in session_store.items() if s["sid"] == target_id), None)
                cleanup_player(target_id, target_token)
                socketio.emit("numpad-error", {"msg": "You were vote-kicked from the room."}, to=target_id)

    @socketio.on("leave-room")
    def handle_leave_room(data):
        token = data.get("token")
        cleanup_player(request.sid, token)

    @socketio.on("send-chat")
    def handle_chat(data):
        code = user_rooms.get(request.sid)
        if code in rooms:
            msg = {"sender": data["name"], "text": data["text"], "is_global": False}
            if "chat" not in rooms[code]: rooms[code]["chat"] = []
            rooms[code]["chat"].append(msg)
            emit("receive-chat", msg, to=code)
            
    @socketio.on("send-global-chat")
    def handle_global_chat(data):
        msg = {"sender": data["name"], "text": data["text"], "is_global": True}
        emit("receive-chat", msg, broadcast=True)