import { roomKey, openRoom, seal, unseal } from "./transport.mjs";
let port,
  reader,
  key,
  connected = false,
  peers = "waiting",
  pending = [],
  seen = new Map();
const $ = (id) => document.getElementById(id);
function report() {
  if ($("linkStatus"))
    $("linkStatus").textContent = connected
      ? "USB connected · peers " + peers + " · " + pending.length + " pending"
      : "Disconnected · " + pending.length + " pending";
  if ($("inbox")) $("inbox").disabled = !pending.length;
}
async function read(p, room, say) {
  let buf = "",
    decoder = new TextDecoder();
  try {
    reader = p.readable.getReader();
    while (connected) {
      const { value, done } = await reader.read();
      if (done) break;
      buf += decoder.decode(value, { stream: true });
      const lines = buf.split("\n");
      buf = lines.pop();
      if (buf.length > 2800) buf = "";
      for (let s of lines) {
        s = s.trim();
        if (/^PEERS \d+$/.test(s)) peers = s.slice(6);
        if (s.startsWith("DRILL1.") && pending.length < 32) {
          try {
            const message = await unseal(room, s, seen);
            if (connected) {
              pending.push(message);
              say("Encrypted drill packet received · open Relay");
            }
          } catch {
            say("Packet rejected · check key, clock or duplicate");
          }
        }
        report();
      }
    }
  } catch {
    say("Radio connection lost.");
  } finally {
    reader?.releaseLock();
    reader = null;
    await p.close().catch(() => {});
    port = null;
    connected = false;
    key = null;
    report();
    if ($("connectRadio")) $("connectRadio").textContent = "Connect USB";
  }
}
export const controls = `<details><summary>Encrypted ESP32 mesh</summary>
<div class="stack"><small>Connect an AEGIS Wi-Fi mesh board via USB in desktop Chrome. Share one temporary key in person. Use fictional reports only. All key holders can send and read messages. Keep clocks within five minutes.</small>
<label>Room key<input type="password" autocomplete="off" id="room" maxlength="44"></label>
<div class="pair"><button class="outline" id="generateRoom">Generate key</button><button class="outline" id="showRoom">Reveal</button></div>
<small id="linkStatus" role="status"></small><div class="pair"><button id="connectRadio" class="orange">Connect USB</button><button id="inbox" class="outline">Import next</button></div>
<small id="radioError"></small></div></details>`;
export function bind(receive, say) {
  report();
  const room = $("room"),
    connect = $("connectRadio");
  if (connected) connect.textContent = "Disconnect";
  room.disabled = $("generateRoom").disabled = connected;
  $("generateRoom").onclick = () => {
    room.value = roomKey();
  };
  $("showRoom").onclick = (e) => {
    room.type = room.type === "password" ? "text" : "password";
    e.target.textContent = room.type === "text" ? "Hide" : "Reveal";
  };
  $("inbox").onclick = () => {
    if (pending.length) receive(pending.shift());
    report();
  };
  connect.onclick = async () => {
    if (connected) {
      connected = false;
      pending = [];
      await reader.cancel();
      room.disabled = $("generateRoom").disabled = false;
      return;
    }
    const error = $("radioError");
    if (!navigator.serial) {
      error.textContent = "Web Serial unavailable. Use a QR instead.";
      return;
    }
    connect.disabled = true;
    try {
      const ready = openRoom(room.value);
      const newKey = await ready;
      const p = await navigator.serial.requestPort();
      await p.open({ baudRate: 115200 });
      key = newKey;
      port = p;
      peers = "waiting";
      connected = true;
      pending = [];
      room.value = "";
      room.disabled = true;
      connect.textContent = "Disconnect";
      error.textContent = "";
      if ($("generateRoom")) $("generateRoom").disabled = true;
      report();
      read(p, key, say);
    } catch {
      error.textContent = "Check the room key and select an available board.";
    } finally {
      connect.disabled = false;
    }
  };
}
export function offer(code, say) {
  const b = $("meshSend");
  b.hidden = !connected;
  b.onclick = async () => {
    try {
      const bytes = new TextEncoder().encode((await seal(key, code)) + "\n");
      const writer = port.writable.getWriter();
      try {
        await writer.write(bytes);
      } finally {
        writer.releaseLock();
      }
      b.textContent = "Sent to board · delivery unconfirmed";
    } catch {
      say("Could not write to board. Use QR.");
    }
  };
}
