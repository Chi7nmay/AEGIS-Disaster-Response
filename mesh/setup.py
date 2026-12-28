from pathlib import Path
import secrets
with Path('src/room.h').open('x') as f:
    f.write('#define ROOM_WIFI_PASSWORD "'+secrets.token_hex(16)+'"\n')
