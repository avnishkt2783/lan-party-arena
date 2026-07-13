# def check_win(board):
#     win_states = [(0,1,2), (3,4,5), (6,7,8), (0,3,6), (1,4,7), (2,5,8), (0,4,8), (2,4,6)]
#     for a, b, c in win_states:
#         if board[a] and board[a] == board[b] == board[c]:
#             return board[a]
#     if all(cell is not None for cell in board):
#         return "DRAW"
#     return None

# def init_game(room):
#     """Initializes the Tic-Tac-Toe specific game state."""
#     p1_token = room["players"][0]["token"]
#     p2_token = room["players"][1]["token"]
#     room["game_state"] = {
#         "board": [None] * 9,
#         "turn": "X",
#         "players": {"X": p1_token, "O": p2_token},
#         "status": "playing",
#         "winner": None,
#         "winner_token": None
#     }

# def handle_move(room, sid, data, session_store):
#     """Processes a move request. Returns True if the state changed, False otherwise."""
#     gs = room["game_state"]
#     if gs["status"] != "playing": 
#         return False

#     # Find which symbol this player is based on their secure token
#     my_token = next((t for t, d in session_store.items() if d["sid"] == sid), None)
#     my_symbol = None
#     for sym, token in gs["players"].items():
#         if token == my_token: 
#             my_symbol = sym
    
#     if my_symbol != gs["turn"]: 
#         return False # Not their turn
    
#     idx = int(data["index"])
#     if gs["board"][idx] is not None: 
#         return False # Cell already taken
    
#     # Apply the move
#     gs["board"][idx] = my_symbol
    
#     # Check Win/Draw
#     win_result = check_win(gs["board"])
#     if win_result:
#         gs["status"] = "finished"
#         gs["winner"] = win_result
#         if win_result in ["X", "O"]:
#             winner_token = gs["players"][win_result]
#             loser_token = gs["players"]["O" if win_result == "X" else "X"]
#             gs["winner_token"] = winner_token
#             # Update User Win/Loss Records
#             for p in room["players"]:
#                 if p["token"] == winner_token: p["wins"] += 1
#                 if p["token"] == loser_token: p["losses"] += 1
#     else:
#         # Switch turns
#         gs["turn"] = "O" if gs["turn"] == "X" else "X"
        
#     return True # State changed


NAME = "Tic Tac Toe"
MAX_PLAYERS = 2
ICON = "🎲"

def check_win(board):
    win_states = [(0,1,2), (3,4,5), (6,7,8), (0,3,6), (1,4,7), (2,5,8), (0,4,8), (2,4,6)]
    for a, b, c in win_states:
        if board[a] and board[a] == board[b] == board[c]:
            return board[a]
    if all(cell is not None for cell in board):
        return "DRAW"
    return None

def init_game(players):
    """Returns the initial state dictionary."""
    return {
        "board": [None] * 9,
        "turn": "X",
        "players": {"X": players[0]["token"], "O": players[1]["token"]},
        "status": "playing",
        "winner": None,
        "winner_token": None
    }

def handle_move(room, my_token, data):
    """Mutates game state. Returns True if move was valid and applied."""
    gs = room["game_state"]
    if gs["status"] != "playing": 
        return False

    # Identify player symbol
    my_symbol = None
    for sym, tk in gs["players"].items():
        if tk == my_token: 
            my_symbol = sym
    
    if my_symbol != gs["turn"]: 
        return False # Not their turn
    
    try:
        idx = int(data["index"])
    except (ValueError, KeyError):
        return False

    if gs["board"][idx] is not None: 
        return False # Cell taken
    
    # Apply move
    gs["board"][idx] = my_symbol
    
    # Check Win/Draw
    win_result = check_win(gs["board"])
    if win_result:
        gs["status"] = "finished"
        gs["winner"] = win_result
        if win_result in ["X", "O"]:
            winner_token = gs["players"][win_result]
            loser_token = gs["players"]["O" if win_result == "X" else "X"]
            gs["winner_token"] = winner_token
            # Update User Win/Loss Records
            for p in room["players"]:
                if p["token"] == winner_token: p["wins"] += 1
                if p["token"] == loser_token: p["losses"] += 1
    else:
        # Switch turn
        gs["turn"] = "O" if gs["turn"] == "X" else "X"
        
    return True