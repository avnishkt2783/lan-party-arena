# from games import tictactoe

# def init_game(room):
#     """Routes initialization to the correct game module based on the room's selected game."""
#     if room["game"] == "tictactoe":
#         tictactoe.init_game(room)
#     # elif room["game"] == "chess":
#     #     chess.init_game(room)

# def handle_move(room, sid, data, session_store):
#     """Routes move logic to the correct game module."""
#     if room["game"] == "tictactoe":
#         return tictactoe.handle_move(room, sid, data, session_store)
    
#     return False


from games import tictactoe

# --- PLUG AND PLAY REGISTRY ---
GAME_REGISTRY = {
    "tictactoe": tictactoe,
    # "chess": chess_module,  <-- Add future games here
}

def get_game_limits():
    """Generates the config sent to the frontend for UI building."""
    limits = {}
    for game_id, module in GAME_REGISTRY.items():
        limits[game_id] = {
            "max": module.MAX_PLAYERS,
            "name": module.NAME,
            "icon": getattr(module, 'ICON', '🎮')
        }
    return limits

def init_game(room):
    """Routes initialization to the correct game module."""
    game_id = room.get("game")
    if game_id in GAME_REGISTRY:
        room["game_state"] = GAME_REGISTRY[game_id].init_game(room["players"])

def handle_move(room, token, data):
    """Routes move logic to the correct game module. Returns True if state changed."""
    game_id = room.get("game")
    if game_id in GAME_REGISTRY:
        return GAME_REGISTRY[game_id].handle_move(room, token, data)
    return False

def handle_forfeit(room, disconnected_token):
    """Generic forfeit handler if game module doesn't provide a custom one."""
    game_id = room.get("game")
    
    if game_id in GAME_REGISTRY and hasattr(GAME_REGISTRY[game_id], 'handle_forfeit'):
        GAME_REGISTRY[game_id].handle_forfeit(room, disconnected_token)
    else:
        # Default forfeit logic
        gs = room.get("game_state", {})
        if gs and gs.get("status") == "playing":
            gs["status"] = "finished"
            gs["winner"] = "FORFEIT"
            # Give remaining player the win
            for p in room["players"]:
                if p["token"] != disconnected_token:
                    p["wins"] += 1
                    gs["winner_token"] = p["token"]
                    break