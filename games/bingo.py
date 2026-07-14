import random

NAME = "Bingo Arena"
MAX_PLAYERS = 2
ICON = "🔢"
OPTIONS = [
    {"id": "size", "label": "Grid Size", "type": "select", "choices": [["5", "5x5 Classic"], ["7", "7x7 Large"], ["9", "9x9 Extra Large"]]},
    {"id": "mode", "label": "Bingo Mode", "type": "select", "choices": [["original", "Original"], ["swap", "Board Swap"], ["danger", "Danger"], ["freeze", "Freeze"], ["didie", "Di-Die"]]}
]

def init_game(players, options):
    size = int(options.get("size", 5))
    mode = options.get("mode", "original")
    
    state = {
        "status": "prep", 
        "size": size,
        "mode": mode,
        "target_lines": size, 
        "turn": None, 
        "winner": None,
        "winner_token": None,
        "players_state": {} 
    }
    
    # Di-Die mode assigns a unique called list to EACH player.
    if mode == "didie":
        state["called_numbers"] = {p["token"]: [] for p in players}
    else:
        state["called_numbers"] = []
    
    for p in players:
        danger = 0
        if mode == "danger": danger = 3 if size == 5 else (5 if size == 7 else 7)
        state["players_state"][p["token"]] = {
            "board": [None] * (size * size),
            "ready": False,
            "lines": 0,
            "danger_moves": danger
        }
        
    return state

def count_lines(board, called, size):
    lines = 0
    grid = []
    for i in range(size):
        row = []
        for j in range(size):
            idx = i * size + j
            row.append(board[idx] in called)
        grid.append(row)
        
    for r in grid: 
        if all(r): lines += 1
    for c in range(size):
        if all(grid[r][c] for r in range(size)): lines += 1
    if all(grid[i][i] for i in range(size)): lines += 1
    if all(grid[i][size - 1 - i] for i in range(size)): lines += 1
    return lines

def check_bingo_wins(gs, players, caller_token):
    size = gs["size"]
    
    winners = []
    for tk, st in gs["players_state"].items():
        called = gs["called_numbers"][tk] if gs["mode"] == "didie" else gs["called_numbers"]
        st["lines"] = count_lines(st["board"], called, size)
        if st["lines"] >= gs["target_lines"]:
            winners.append(tk)
            
    if winners:
        gs["status"] = "finished"
        if len(winners) == 1:
            winner_tk = winners[0]
        else:
            # Tie breaker: Opponent of caller wins
            tokens = list(gs["players_state"].keys())
            winner_tk = tokens[0] if tokens[1] == caller_token else tokens[1]
            
        gs["winner_token"] = winner_tk
        for p in players:
            if p["token"] == winner_tk:
                gs["winner"] = p["name"]
                p["wins"] += 1
            else:
                p["losses"] += 1

def handle_move(room, my_token, data):
    gs = room["game_state"]
    action = data.get("action")
    p_state = gs["players_state"].get(my_token)
    
    if not p_state: return False
    
    if gs["status"] == "prep":
        if action == "update_board":
            p_state["board"] = data["board"]
            return True
            
        elif action == "ready":
            p_state["ready"] = True
            
            if all(s["ready"] for s in gs["players_state"].values()):
                gs["status"] = "playing"
                tokens = list(gs["players_state"].keys())
                gs["turn"] = random.choice(tokens)
                
                if gs["mode"] == "swap":
                    b1 = gs["players_state"][tokens[0]]["board"]
                    b2 = gs["players_state"][tokens[1]]["board"]
                    gs["players_state"][tokens[0]]["board"] = b2
                    gs["players_state"][tokens[1]]["board"] = b1
                    
                if gs["mode"] == "freeze":
                    nums = random.sample(range(1, gs["size"]*gs["size"] + 1), 2)
                    gs["frozen_nums"] = {tokens[0]: nums[0], tokens[1]: nums[1]}
            return True
            
    elif gs["status"] == "playing":
        if action == "call" and gs["turn"] == my_token and gs["mode"] != "didie":
            num = data["num"]
            if num in gs["called_numbers"]: return False
            
            # Opponent's frozen number cannot be clicked by me
            if gs["mode"] == "freeze":
                tokens = list(gs["players_state"].keys())
                opponent = tokens[0] if tokens[1] == my_token else tokens[1]
                if num == gs["frozen_nums"].get(opponent):
                    return False 
                    
            gs["called_numbers"].append(num)
            
            check_bingo_wins(gs, room["players"], my_token)
            if gs["status"] == "playing":
                tokens = list(gs["players_state"].keys())
                gs["turn"] = tokens[0] if tokens[1] == my_token else tokens[1]
            return True
            
        elif action == "danger_swap" and gs["mode"] == "danger":
            if p_state["danger_moves"] > 0:
                old_num = data["old_num"]
                new_num = data["new_num"]
                if old_num in gs["called_numbers"] and new_num not in gs["called_numbers"]:
                    gs["called_numbers"].remove(old_num)
                    gs["called_numbers"].append(new_num)
                    p_state["danger_moves"] -= 1
                    
                    check_bingo_wins(gs, room["players"], my_token)
                    return True
                
        elif action == "roll" and gs["mode"] == "didie" and gs["turn"] == my_token:
            tokens = list(gs["players_state"].keys())
            opponent = tokens[0] if tokens[1] == my_token else tokens[1]
            max_num = gs["size"] * gs["size"]
            
            avail_me = [i for i in range(1, max_num + 1) if i not in gs["called_numbers"][my_token]]
            avail_opp = [i for i in range(1, max_num + 1) if i not in gs["called_numbers"][opponent]]
            
            roll_me = random.choice(avail_me) if avail_me else None
            roll_opp = random.choice(avail_opp) if avail_opp else None
            
            if roll_me: gs["called_numbers"][my_token].append(roll_me)
            if roll_opp: gs["called_numbers"][opponent].append(roll_opp)
            
            gs["last_roll"] = {my_token: roll_me, opponent: roll_opp}
                
            check_bingo_wins(gs, room["players"], my_token)
            if gs["status"] == "playing":
                gs["turn"] = opponent
            return True

    return False

