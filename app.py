# from flask import Flask, render_template, send_from_directory
# from flask_socketio import SocketIO
# from socket_events import register_events
# import socket

# app = Flask(__name__)
# app.config["SECRET_KEY"] = "lanparty"

# socketio = SocketIO(
#     app,
#     cors_allowed_origins="*",
#     async_mode="threading"
# )

# # Register all Socket.IO events
# register_events(socketio)

# def get_lan_ip():
#     try:
#         s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
#         s.connect(("8.8.8.8", 80))
#         ip = s.getsockname()[0]
#         s.close()
#         return ip
#     except Exception:
#         return "127.0.0.1"
    
# @app.route("/")
# def home():
#     hostname = socket.gethostname()
#     local_ip = get_lan_ip()
#     port = 5000
#     return render_template("index.html", hostname=hostname, local_ip=local_ip, port=port)

# # Serve PWA files
# @app.route('/manifest.json')
# def manifest():
#     return send_from_directory('static', 'manifest.json')

# @app.route('/sw.js')
# def service_worker():
#     return send_from_directory('static', 'sw.js')

# if __name__ == "__main__":
#     socketio.run(
#         app,
#         host="0.0.0.0",
#         port=5000,
#         debug=True
#     )

from flask import Flask, render_template, send_from_directory
from flask_socketio import SocketIO
from socket_events import register_events
from game_manager import get_game_limits
import socket

app = Flask(__name__)
app.config["SECRET_KEY"] = "lanparty"

socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="threading"
)

# Register all Socket.IO events
register_events(socketio)

def get_lan_ip():
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(("8.8.8.8", 80))
        ip = s.getsockname()[0]
        s.close()
        return ip
    except Exception:
        return "127.0.0.1"
    
@app.route("/")
def home():
    hostname = socket.gethostname()
    local_ip = get_lan_ip()
    port = 5000
    # Pass dynamic game config to frontend
    games_config = get_game_limits()
    return render_template("index.html", hostname=hostname, local_ip=local_ip, port=port, games_config=games_config)

# Serve PWA files
@app.route('/manifest.json')
def manifest():
    return send_from_directory('static', 'manifest.json')

@app.route('/sw.js')
def service_worker():
    return send_from_directory('static', 'sw.js')

if __name__ == "__main__":
    socketio.run(
        app,
        host="0.0.0.0",
        port=5000,
        debug=True
    )