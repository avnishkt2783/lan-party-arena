from games import tictactoe, bingo

# --- PLUG AND PLAY REGISTRY ---
GAME_REGISTRY = {
    "tictactoe": tictactoe,
    "bingo": bingo
}

def get_game_limits():
    """Generates the config sent to the frontend for UI building."""
    limits = {}
    for game_id, module in GAME_REGISTRY.items():
        limits[game_id] = {
            "max": module.MAX_PLAYERS,
            "name": module.NAME,
            "icon": getattr(module, 'ICON', '🎮'),
            "options": getattr(module, 'OPTIONS', [])
        }
    return limits

def init_game(room):
    """Routes initialization to the correct game module."""
    game_id = room.get("game")
    if game_id in GAME_REGISTRY:
        import inspect
        sig = inspect.signature(GAME_REGISTRY[game_id].init_game)
        if len(sig.parameters) > 1:
            room["game_state"] = GAME_REGISTRY[game_id].init_game(room["players"], room.get("game_options", {}))
        else:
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
        gs = room.get("game_state", {})
        if gs and gs.get("status") in ["playing", "prep"]:
            gs["status"] = "finished"
            gs["winner"] = "FORFEIT"
            for p in room["players"]:
                if p["token"] != disconnected_token:
                    p["wins"] += 1
                    gs["winner_token"] = p["token"]
                    break

