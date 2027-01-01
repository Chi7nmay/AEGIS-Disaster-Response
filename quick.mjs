import QR from "qrcode";
import jsQR from "jsqr";
import { fresh, packet, receive, decide, options } from "./engine.mjs";

// Exercise actual QR encoding and pixel decoding without camera permissions.
async function handoff(from, to, role, reply = false) {
  const canvas = document.createElement("canvas");
  await QR.toCanvas(canvas, packet(from, from.items[0], reply), {
    width: 480,
    margin: 4,
    errorCorrectionLevel: "M",
  });
  const { width, height } = canvas;
  const pixels = canvas.getContext("2d").getImageData(0, 0, width, height);
  const scan = jsQR(pixels.data, width, height);
  if (!scan) throw Error("Could not read sample QR. Try again.");
  to.selected = receive(to, scan.data, role);
}

export async function quickDrill() {
  const shelter = fresh("QUICK");
  shelter.items = [{ ...shelter.items[0], role: "Shelter" }];
  const courier = fresh("QUICK", false);
  const desk = fresh("QUICK", false);
  await handoff(shelter, courier, "Courier");
  await handoff(courier, desk, "Desk");
  const task = desk.items[0];
  const unit = options(task, desk).find((u) => u.r);
  if (!unit) throw Error("No eligible route for the example.");
  decide(desk, task.id, unit.id);
  await handoff(desk, courier, "Courier", true);
  await handoff(courier, shelter, "Shelter", true);
  if (shelter.items[0].reply?.[2] !== unit.id) throw Error("Reply mismatch");
  desk.events.push({
    message: "Simulated QR · Shelter → Courier → Desk → Courier → Shelter",
  });
  return { desk, initial: unit.r.meters };
}
