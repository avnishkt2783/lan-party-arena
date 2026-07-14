import random
from game_manager import get_game_limits

rooms = {}

def generate_numeric_code():
    while True:
        code = str(random.randint(10, 99))
        if len(rooms) >= 90: code = str(random.randint(100, 999))
        if code not in rooms: return code

def get_public_rooms():
    limits = get_game_limits()
    public_rooms = []
    for code, data in rooms.items():
        if data.get("is_public"):
            public_rooms.append({
                "code": code, 
                "name": data["name"], 
                "game": data["game"], 
                "player_count": len(data["players"]),
                "max_players": limits.get(data["game"], {}).get("max", 2),
                "is_locked": data.get("is_locked", False)
            })
    return sorted(public_rooms, key=lambda x: x["player_count"], reverse=True)