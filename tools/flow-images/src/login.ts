import { login } from "./chrome.js";
import { Stop } from "./files.js";

try {
  await login();
  console.log("Sign in manually with your secondary account in the dedicated Chrome window, then open your Flow project.");
} catch (error) {
  console.error(error instanceof Stop ? error.message : "Could not open the dedicated Chrome window. Inspect Chrome on the VM desktop.");
  process.exitCode = 1;
}
