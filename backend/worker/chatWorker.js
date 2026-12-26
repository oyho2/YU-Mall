import { parentPort } from "worker_threads";

parentPort.on("message", (msg) => {
  const processed = msg.text; 
  parentPort.postMessage({ id: msg.id, text: processed });
});
