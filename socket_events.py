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
                
                was_in_game = False
                if room["state"] == "GAME" and room.get("game_state", {}).get("status") in ["playing", "prep"]:
                    active_tokens = list(room["game_state"].get("players", {}).values()) if "players" in room.get("game_state", {}) else []
                    if not active_tokens and "players_state" in room.get("game_state", {}):
                        active_tokens = list(room["game_state"]["players_state"].keys())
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
                    emit("offer-rejoin", {"code": room_code, "room_name": rooms[room_code]["name"], "time_left": 60 - time_since_dc})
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
                
                if room["state"] == "GAME" and room.get("game_state", {}).get("status") == "playing":
                    active_tokens = list(room["game_state"].get("players", {}).values()) if "players" in room.get("game_state", {}) else list(room["game_state"].get("players_state", {}).keys())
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
                "votes": {}, "game_state": {}, "game_options": {}, "chat": []
            }
            user_rooms[request.sid] = code
            if token in session_store: session_store[token]["room"] = code
            
            join_room(code)
            emit("room-joined", {"code": code, "room": rooms[code]})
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
            rooms[code]["game_options"] = {} 
            for p in rooms[code]["players"]: p["ready"] = False
            socketio.emit("room-updated", rooms[code], to=code)
            socketio.emit("update-room-list", get_public_rooms())

    @socketio.on("change-game-options")
    def change_game_options(data):
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            opt_id = data.get("id")
            opt_val = data.get("val")
            if "game_options" not in rooms[code]: rooms[code]["game_options"] = {}
            rooms[code]["game_options"][opt_id] = opt_val
            socketio.emit("room-updated", rooms[code], to=code)

    @socketio.on("toggle-ready")
    def toggle_ready(data):
        code = user_rooms.get(request.sid)
        if code in rooms:
            for p in rooms[code]["players"]:
                if p["id"] == request.sid:
                    p["ready"] = data.get("state", not p["ready"])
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
            
            if handle_move(room, my_token, data):
                socketio.emit("game-state-updated", room["game_state"], to=code)
                if room["game_state"].get("status") == "finished":
                    socketio.emit("room-updated", room, to=code)

    @socketio.on("return-to-room")
    def return_to_room():
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code].get("host") == request.sid:
            rooms[code]["state"] = "ROOM"
            rooms[code]["game_state"] = {}
            for p in rooms[code]["players"]: p["ready"] = False
            socketio.emit("room-updated", rooms[code], to=code)

    @socketio.on("forfeit-match")
    def forfeit_match():
        code = user_rooms.get(request.sid)
        if code and code in rooms and rooms[code]["state"] == "GAME":
            token = next((t for t, s in session_store.items() if s["sid"] == request.sid), None)
            room = rooms[code]
            handle_forfeit(room, token)
            socketio.emit("game-state-updated", room["game_state"], to=code)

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


