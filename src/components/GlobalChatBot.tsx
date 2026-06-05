import React, { useState, useRef, useEffect } from 'react';
import {
  Send, HelpCircle, MessageCircle, X, Bot, User,
  Search, Sparkles, Minimize2, ChevronUp,
} from 'lucide-react';

// ─────────────────────────────────────────────────────────────────
//  CONSTANTS
// ─────────────────────────────────────────────────────────────────
const SUPPORT_EMAIL = 'support@biosync.in';
const EMAIL_FOOTER = `\n\n📧 Still need help? Email us anytime at **${SUPPORT_EMAIL}** — describe your problem and we will reply within 24 hours.`;

// ─────────────────────────────────────────────────────────────────
//  FAQ DATABASE  (single self-contained, step-by-step answer per entry)
// ─────────────────────────────────────────────────────────────────
interface FAQ {
  id: string;
  category: string;
  question: string;
  answer: string;
  tags: string[];
}

const N = EMAIL_FOOTER; // alias to keep answer strings shorter

const FAQ_DATABASE: FAQ[] = [
  // ── AUDIO SCAN ──────────────────────────────────────────────
  {
    id: 'audio-calibrate',
    category: 'Audio Scan',
    question: 'How do I calibrate the throat microphone?',
    answer: `Here is how to calibrate your throat microphone, step by step:\n\n**Step 1 — Open Audio Scan.**\nTap "Audio Scan" from the left menu.\n\n**Step 2 — Press "Calibrate Mic".**\nYou will see a big button labeled "Calibrate Mic". Tap it.\n\n**Step 3 — Place the sensor correctly.**\nGently press the small sensor against the front of your throat, near where your Adam's apple is (the bump in the middle of your neck). Hold it still — do not press too hard.\n\n**Step 4 — Say "Aah" steadily.**\nWhen the screen asks, say a long, steady "Aaaaah" for about 3 seconds. Do not cough or swallow during this.\n\n**Step 5 — Check the gain indicator.**\nAfter you speak, you will see a number on screen. It should be between **65 and 80**. If it shows a yellow warning saying "Gain Out of Range", redo calibration in a quieter room.\n\n**Step 6 — Confirm calibration.**\nWhen the indicator turns green, press "Confirm". You are all set!\n\n**⚠️ If calibration keeps failing:**\n- Make sure the room is quiet (no TV, fan, or talking nearby).\n- Make sure your device microphone is not blocked or covered.\n- Restart the app and try again.\n- If the sensor blinks red for more than 10 seconds, the battery may be low — charge it fully and try again.` + N,
    tags: ['calibrate', 'mic', 'microphone', 'throat', 'gain', 'audio scan', 'calibration'],
  },
  {
    id: 'audio-tremor',
    category: 'Audio Scan',
    question: 'Why is my Audio Scan showing inconsistent tremor readings?',
    answer: `Do not worry — this is a common issue and easy to fix. Follow these steps one by one:\n\n**Step 1 — Check the sensor position.**\nMake sure the mic sensor is pressed firmly against your throat. If it is loose or tilted, readings will jump around. Re-attach and hold it steady.\n\n**Step 2 — Reduce background noise.**\nTurn off the TV, fan, or AC. Move away from windows. Even a refrigerator hum can affect the reading.\n\n**Step 3 — Do not swallow or speak during the test.**\nSwallowing during recording is one of the most common causes. Wait for the recording timer to finish, then swallow.\n\n**Step 4 — Check device battery.**\nIf your wearable battery is below 20%, readings become unreliable. Charge it to at least 50% and redo the test.\n\n**Step 5 — Record 3 samples and compare.**\nTap "Record Again" to take 3 separate readings. If they all differ by more than 15, there may be a sensor issue.\n\n**Step 6 — Restart the Audio Scan.**\nClose the Audio Scan page, go back to the Dashboard, and open it again. This clears any temporary errors.\n\n**⚠️ Readings show 0 or a very high number (over 50 Hz):**\nThis usually means the sensor lost contact. Detach and re-attach it. If the problem continues, the sensor hardware may be faulty.` + N,
    tags: ['tremor', 'inconsistent', 'wrong reading', 'audio', 'shaking', 'noise', 'unreliable'],
  },
  {
    id: 'audio-dysphonia',
    category: 'Audio Scan',
    question: 'What does the Dysphonia Score mean?',
    answer: `The **Dysphonia Score** tells you about the health of your voice and throat. Here is what the numbers mean:\n\n**Score 0 to 25 — Normal (Green).**\nYour voice sounds healthy. No action needed. Keep doing your regular scans.\n\n**Score 25 to 50 — Mild (Yellow).**\nThere is a small amount of hoarseness or voice tiredness. This can happen if you talked a lot, have a mild cold, or just woke up. Drink warm water, rest your voice for 30 minutes, and scan again.\n\n**Score 50 to 75 — Moderate (Orange).**\nThis suggests your voice needs attention. Show this result to your doctor. Tap "Export Result" and share it with your clinician.\n\n**Score above 75 — High Risk (Red).**\nBioSync will automatically alert your assigned clinician. Please do not ignore this. Avoid speaking loudly or singing until your doctor advises.\n\n**⚠️ Score suddenly jumps from Green to Red with no symptoms?**\nThis can happen if the sensor slipped during recording or there was loud background noise. Repeat the scan 2 more times. If it still shows Red without any voice problems, contact BioSync — it may be a sensor or software issue.` + N,
    tags: ['dysphonia', 'score', 'voice', 'hoarse', 'jitter', 'shimmer', 'HNR', 'high risk', 'red'],
  },
  {
    id: 'audio-recording-cutoff',
    category: 'Audio Scan',
    question: 'The audio recording keeps stopping before it finishes. What do I do?',
    answer: `If the recording stops early, follow these steps:\n\n**Step 1 — Allow microphone permission.**\nYour browser needs permission to use the microphone. Look at the top of your browser window — if you see a microphone icon with a red "X", click it and select "Allow". Then refresh the page.\n\n**Step 2 — Close other apps using the microphone.**\nIf another app (like a video call or voice recorder) is using the microphone at the same time, BioSync cannot record. Close all other apps and try again.\n\n**Step 3 — Keep the browser tab open and active.**\nDo not switch to another tab or minimize the window during recording. The browser pauses microphone access when the tab goes to the background.\n\n**Step 4 — Try a different browser.**\nUse **Google Chrome** or **Microsoft Edge** for the best results. Some older browsers do not support continuous microphone recording well.\n\n**Step 5 — Restart your device.**\nSometimes a simple restart clears the issue. After restarting, open BioSync again and try the recording.\n\n**⚠️ Recording stops at exactly 1 second every time:**\nThis is almost always a browser permission issue. Go to your browser Settings → Privacy → Site Permissions → Microphone → find biosync.in → select "Allow".` + N,
    tags: ['recording', 'stops', 'cutoff', 'audio', 'microphone', 'permission', 'browser', 'tab'],
  },
  {
    id: 'audio-crash',
    category: 'Audio Scan',
    question: 'The Audio Scan page crashed or froze. What should I do?',
    answer: `Do not panic — here is exactly what to do, step by step:\n\n**Step 1 — Wait 30 seconds.**\nSometimes the page is still loading. Give it half a minute before doing anything else.\n\n**Step 2 — Refresh the page.**\nPress the refresh button (the circular arrow at the top of your browser), or press **F5** on your keyboard. Your previous scan data is saved automatically.\n\n**Step 3 — Close and reopen the browser.**\nClose the entire browser window. Open it again and go back to BioSync. Log in if needed.\n\n**Step 4 — Restart the app or device.**\nOn phone: swipe away the app completely and reopen it. On computer: close all browser windows and restart the browser.\n\n**Step 5 — Clear the browser cache.**\nOn Chrome: press **Ctrl + Shift + Delete** → select "Cached images and files" → press "Clear data". Then reload BioSync.\n\n**Step 6 — Check if your device has enough memory.**\nClose all other open apps and tabs. BioSync needs at least 2 GB of free RAM to run Audio Scan smoothly.\n\n**⚠️ App crashes every time you open Audio Scan specifically:**\nThis may be a compatibility issue. Try using BioSync on a different device temporarily. Note down any error message shown on screen.` + N,
    tags: ['crash', 'freeze', 'frozen', 'audio scan', 'not loading', 'stuck', 'restart', 'audio crash'],
  },

  // ── OCULOSCAN / EYE ──────────────────────────────────────────
  {
    id: 'eye-drift',
    category: 'OculoScan (Eye)',
    question: 'What is OculoScan drift and what are the safe limits?',
    answer: `**OculoScan Drift** measures how much your eyes move when you are trying to hold them still. A little wobble is normal, but too much is a sign to check with a doctor.\n\n**0 to 8 px/s — Normal (Green).**\nYour eyes are steady. No action needed.\n\n**8 to 15 px/s — Mild (Yellow).**\nYour eyes are a little restless. This often happens when you are tired or have dry eyes. Rest for 10 minutes, blink several times, drink water, and take the test again.\n\n**15 to 25 px/s — Moderate (Orange).**\nThis is above normal. Show the result to your doctor at your next visit. Tap "Export" to save the report.\n\n**Above 25 px/s — High Alert (Red).**\nBioSync sends an automatic alert to your assigned clinician. Please schedule a medical appointment soon. Do not drive until you speak with your doctor.\n\n**⚠️ Drift shows "999" or a very strange number?**\nThis is an error — not a real reading. It means the camera lost track of your eyes during the test. Redo the calibration and scan again.` + N,
    tags: ['drift', 'oculoscan', 'eye movement', 'nystagmus', 'fixation', 'eye drift', 'limit'],
  },
  {
    id: 'eye-calibration',
    category: 'OculoScan (Eye)',
    question: 'How do I do the eye calibration correctly?',
    answer: `Follow these steps carefully for accurate eye calibration:\n\n**Step 1 — Set up your position.**\nSit in a chair. Your face should be **50 to 60 cm** from the screen (about the length of your arm). Sit upright — do not lean forward or tilt your head.\n\n**Step 2 — Light the room properly.**\nMake sure the room is well-lit. Do not sit with a bright window behind you (that creates glare on the camera). A lamp in front of you works best.\n\n**Step 3 — Remove glasses if possible.**\nIf you wear glasses, try removing them if you can still see the screen. If you wear contact lenses, keep them in. Glasses can reflect light and confuse the camera.\n\n**Step 4 — Follow the dot with your eyes only.**\nYou will see a small dot moving to 9 different positions on the screen. **Move only your eyes — not your head.** Look at each dot until it turns green (about 1.5 seconds each).\n\n**Step 5 — Confirm calibration.**\nAfter all 9 dots are done, press "Confirm Calibration".\n\n**⚠️ Calibration fails every single time:**\n- Clean your webcam lens with a soft cloth.\n- Try in a darker room (better pupil contrast).\n- Make sure no bright light is directly behind your head.\n- Try a different browser (Chrome works best).\n- If all else fails, the camera may not be good enough — try on a different device.` + N,
    tags: ['calibration', 'eye', '9 point', 'camera', 'pupil', 'dot', 'follow dot'],
  },
  {
    id: 'eye-pupil-not-detected',
    category: 'OculoScan (Eye)',
    question: 'OculoScan says "Pupil Not Detected". How do I fix this?',
    answer: `"Pupil Not Detected" means the camera cannot find your eyes in the image. Here is how to fix it:\n\n**Step 1 — Improve the lighting.**\nMake sure your face is well-lit from the front. Turn on a lamp or face a window (but not with the sun directly behind you). The camera needs to clearly see your pupils.\n\n**Step 2 — Remove hair or glasses from view.**\nMake sure your eyes are fully visible. Push back any hair covering your forehead or eyes. If your glasses frame is thick, try removing glasses temporarily.\n\n**Step 3 — Move closer to the camera.**\nYour face should fill about one-third of the camera view. If you are too far, the camera cannot see your pupils well.\n\n**Step 4 — Check camera permission.**\nMake sure BioSync has permission to use your camera. On Chrome: click the camera icon in the address bar → select "Allow". Refresh the page after.\n\n**Step 5 — Clean the camera lens.**\nUse a soft cloth to gently wipe the webcam or phone front camera. Even a fingerprint can cause errors.\n\n**Step 6 — Restart the scan.**\nClose the OculoScan page, go back to Dashboard, and open it again.\n\n**⚠️ Still not detected after all steps:**\nTry the scan on a different device. Note the device model you are using and the time of the error.` + N,
    tags: ['pupil not detected', 'camera', 'eye', 'lighting', 'glasses', 'oculoscan', 'not found'],
  },
  {
    id: 'eye-crash',
    category: 'OculoScan (Eye)',
    question: 'OculoScan crashed or froze. What are my troubleshooting steps?',
    answer: `If OculoScan crashes or freezes, follow these steps in order:\n\n**Step 1 — Wait 30 seconds first.**\nDo not press anything. Sometimes the page is processing a large camera feed and needs a moment.\n\n**Step 2 — Refresh the page.**\nPress **F5** on your keyboard or tap the refresh button. Your last completed scan data is always saved automatically.\n\n**Step 3 — Check your internet connection.**\nOculoScan needs a stable internet connection to send scan results. Check that your Wi-Fi is working by opening another website.\n\n**Step 4 — Free up device memory.**\nClose all other browser tabs. Close other apps running in the background. OculoScan uses the camera and a lot of processing power.\n\n**Step 5 — Clear browser cache.**\nPress **Ctrl + Shift + Delete** (on Windows) → tick "Cached images and files" → press "Clear Data". Then reload BioSync.\n\n**Step 6 — Try a different browser.**\nClose your current browser and try opening BioSync in **Google Chrome** or **Microsoft Edge**.\n\n**Step 7 — Restart your device completely.**\nTurn off your phone or computer fully. Wait 30 seconds. Turn it back on. Open BioSync and try OculoScan again.\n\n**⚠️ OculoScan crashes immediately every time you open it:**\nThis may be a conflict with your device's camera driver or browser version. Write down: your device model, browser name and version, and any error message. Then email this information to our support team — we can provide a device-specific fix.` + N,
    tags: ['oculoscan crash', 'freeze', 'frozen', 'eye scan', 'not loading', 'stuck', 'eye crash', 'crash'],
  },
  {
    id: 'eye-saccade',
    category: 'OculoScan (Eye)',
    question: 'What does Saccade Velocity mean in my eye scan results?',
    answer: `**Saccade Velocity** measures how fast your eyes jump from one point to another. It is a useful health indicator.\n\n**Normal speed: 300 to 700 degrees per second.**\nThis means your eyes are moving quickly and normally.\n\n**Slow (below 200 degrees/s) — Flagged Yellow or Orange:**\nSlow eye movements can sometimes indicate conditions like early Parkinson's disease or the effects of certain medications. It can also simply mean you were tired during the scan. Try the scan again after a good night's sleep. If the result is still slow, show it to your doctor.\n\n**Fast (above 800 degrees/s) — Flagged:**\nVery fast eye movements can sometimes be linked to anxiety or ADHD. Always consult your doctor for proper evaluation.\n\n**Important:** BioSync combines Saccade Velocity with your Audio Scan and Kinematic Scan to give you a **BioSync Composite Index (BCI)** — a single overall score. One metric alone is never used to make a health decision.\n\n**⚠️ Saccade reading shows "N/A" or "Error":**\nThis means the calibration was not completed properly. Go to OculoScan → press "Recalibrate" → follow the 9-dot process again.` + N,
    tags: ['saccade', 'velocity', 'eye speed', 'parkinson', 'eye movement', 'fast eye', 'slow eye'],
  },

  // ── KINEMATIC SCAN ───────────────────────────────────────────
  {
    id: 'kine-setup',
    category: 'Kinematic Scan',
    question: 'How do I set up the wrist sensor for the Kinematic Scan?',
    answer: `Here is how to set up your wrist sensor, step by step:\n\n**Step 1 — Wear the sensor correctly.**\nPut the BioSync wrist sensor on your **dominant hand** (the hand you write with). The sensor pad (the flat part) should face **inward toward your wrist pulse**. Tighten the strap so it is snug — about 2 finger-widths tight. Not too loose, not too tight.\n\n**Step 2 — Charge the sensor first.**\nMake sure the sensor has at least **30% battery**. A blinking red light means it needs charging. Charge it for 20 minutes before scanning.\n\n**Step 3 — Turn on Bluetooth on your device.**\nOn phone: swipe down from the top → tap the Bluetooth icon to turn it on. On computer: go to Settings → Bluetooth → turn it on.\n\n**Step 4 — Open Kinematic Scan and press "Connect Sensor".**\nYou will see a list of available devices. Look for "BioSync-Wrist" and tap it. The pairing code is printed on the **back of the sensor** (usually 4 digits).\n\n**Step 5 — Start the scan.**\nOnce connected (sensor LED turns steady blue), press "Start Scan". Keep your arm relaxed on a flat surface during the recording.\n\n**⚠️ Sensor not showing in the list:**\n- Make sure the sensor is turned on (press the side button once — LED should flash).\n- Keep the sensor within 1 meter of your device.\n- Move away from other Bluetooth devices — they cause interference.\n- Restart Bluetooth on your phone/computer and try again.` + N,
    tags: ['wrist sensor', 'kinematic', 'bluetooth', 'connect', 'setup', 'pairing', 'strap'],
  },
  {
    id: 'kine-tfi',
    category: 'Kinematic Scan',
    question: 'What is the Tremor Frequency Index (TFI) and what do the results mean?',
    answer: `The **Tremor Frequency Index (TFI)** measures the speed (frequency) of any shaking or tremor in your hand. It is measured in Hz (hertz — the number of shakes per second).\n\n**3 to 6 Hz — Rest Tremor:**\nThis is the kind of tremor that happens when you are sitting still. At this frequency, it can sometimes be linked to conditions like Parkinson's disease. Please show this result to your doctor.\n\n**6 to 12 Hz — Essential Tremor:**\nThis type of tremor happens when you are holding your arm in position (like holding a cup). It is the most common type and is often inherited in families.\n\n**8 to 12 Hz — Normal / Physiological Tremor:**\nEverybody has a tiny tremor in this range. It gets stronger with anxiety, too much coffee/tea, or tiredness. Usually not a cause for concern.\n\n**Below 3 Hz or above 14 Hz — Alert:**\nThese unusual frequencies trigger a BioSync alert. Rest, scan again in an hour. If still outside the normal range, see your doctor.\n\n**⚠️ TFI shows 0.0 Hz or "No tremor detected":**\nThis does not necessarily mean your result is perfect — it may mean the sensor lost contact. Make sure the wrist band is snug and redo the scan.` + N,
    tags: ['TFI', 'tremor frequency', 'kinematic', 'shaking', 'parkinson', 'essential tremor', 'Hz'],
  },
  {
    id: 'kine-no-signal',
    category: 'Kinematic Scan',
    question: 'My Kinematic Scan says "No Signal Detected" even though the sensor is connected.',
    answer: `"No Signal Detected" after pairing means the sensor is connected via Bluetooth but not sending motion data. Here is what to do:\n\n**Step 1 — Check the sensor LED.**\nAfter pairing, the sensor LED should be **steady blue**. If it is flashing blue, it is still trying to connect. Wait 30 seconds.\n\n**Step 2 — Update the sensor firmware.**\nPress and hold the sensor side button for **5 seconds** until the LED flashes yellow. Release and wait — the firmware will update automatically (about 2 minutes). Do not disconnect the sensor during this.\n\n**Step 3 — Charge the sensor.**\nEven if the battery shows as "connected", a very low charge (below 5%) can stop data transmission. Charge for at least 15 minutes and try again.\n\n**Step 4 — Remove Bluetooth interference.**\nMove at least 2 meters away from your Wi-Fi router, other Bluetooth devices (headphones, speakers), and microwave ovens.\n\n**Step 5 — Restart the Kinematic Scan session.**\nGo back to the Dashboard. Open Kinematic Scan again. Press "Forget Sensor" and re-pair from scratch.\n\n**Step 6 — Try Camera Mode instead.**\nKinematic Scan → Settings → "Use Camera Mode". This uses your device's front camera. Results will be labeled "Estimated" and are about 80% as accurate as the sensor.\n\n**⚠️ Sensor always gives "No Signal" (extreme case):**\nThe sensor's motion chip may have failed. Note the sensor serial number (printed on the back) and contact us — we can check if your sensor is eligible for replacement.` + N,
    tags: ['no signal', 'kinematic', 'bluetooth', 'sensor', 'firmware', 'not working', 'no data'],
  },
  {
    id: 'kine-crash',
    category: 'Kinematic Scan',
    question: 'Kinematic Scan crashed or froze during my session. What do I do?',
    answer: `Here are the steps to take if Kinematic Scan crashes or freezes:\n\n**Step 1 — Do not panic. Your data is auto-saved.**\nBioSync saves your scan progress every 10 seconds. Even if the page crashes, any completed portion is saved.\n\n**Step 2 — Wait 30 seconds.**\nThe page may be loading a large data file. Give it time before refreshing.\n\n**Step 3 — Refresh the page (F5).**\nPress **F5** or the browser refresh button. Log back in if needed. Go to Kinematic Scan — your last session will show in "Recent Scans".\n\n**Step 4 — Disconnect and reconnect the sensor.**\nIf the crash happened during Bluetooth use, turn the wrist sensor off (hold button 3 seconds until LED turns off). Turn it back on. Re-pair in Kinematic Scan.\n\n**Step 5 — Free up memory on your device.**\nClose all other browser tabs and background apps. Kinematic Scan with camera or Bluetooth uses significant resources.\n\n**Step 6 — Restart everything.**\nTurn off your device. Wait 30 seconds. Turn it back on. Open BioSync. Try again.\n\n**⚠️ Kinematic Scan crashes repeatedly at the same step every time:**\nNote exactly where the crash happens (e.g., "always crashes when I press Start Scan") and any error message shown. Write this down and contact us — this is important for us to fix.` + N,
    tags: ['kinematic crash', 'kinematic freeze', 'kinematic froze', 'crash', 'freeze', 'kinematic not loading'],
  },
  {
    id: 'kine-camera-mode',
    category: 'Kinematic Scan',
    question: 'Can I do the Kinematic Scan without the wrist sensor?',
    answer: `Yes! BioSync has a built-in **Camera Mode** for Kinematic Scan. Here is how to use it:\n\n**Step 1 — Open Kinematic Scan.**\nTap "Kinematic Scan" from the left menu.\n\n**Step 2 — Go to Settings.**\nTap the gear (⚙️) icon in the top-right corner of the Kinematic Scan page.\n\n**Step 3 — Enable Camera Mode.**\nToggle the switch labeled **"Use Camera Mode"**. It will turn green when enabled.\n\n**Step 4 — Allow camera permission.**\nWhen asked, tap "Allow" so BioSync can use your front camera.\n\n**Step 5 — Position your hand.**\nHold your hand about **30 cm (one foot) in front of the camera**, fingers spread apart. Keep it still on a flat surface for the best reading.\n\n**Step 6 — Start the scan.**\nPress "Start Scan". Hold your hand in position for 30 seconds without moving it away from the camera.\n\n**Important:** Results in Camera Mode are labeled "**Estimated**". They are about 80% as accurate as the wrist sensor. Good for routine monitoring but not for final clinical diagnosis without sensor confirmation.` + N,
    tags: ['camera mode', 'kinematic', 'no sensor', 'without sensor', 'hand camera'],
  },

  // ── FAMILY LEDGER ────────────────────────────────────────────
  {
    id: 'ledger-add',
    category: 'Family Ledger',
    question: 'How do I add a new family member to the Family Ledger?',
    answer: `Adding a family member is simple. Follow these steps:\n\n**Step 1 — Open Family Ledger.**\nTap "Family Ledger" from the left menu.\n\n**Step 2 — Press the "+ Add Member" button.**\nYou will find this button in the top-right corner of the page.\n\n**Step 3 — Fill in their details.**\nYou will be asked for: their full name, their relation to you (e.g., Wife, Son, Mother), their date of birth, and a Member ID — press "Auto-generate" to let BioSync create one.\n\n**Step 4 — Set their risk profile.**\nChoose a risk level (Low, Moderate, High) based on any known conditions. If unsure, select "Low" — your doctor can update this later.\n\n**Step 5 — Set a scan schedule.**\nChoose how often you want to scan this member (Daily, Weekly, Monthly). BioSync will remind you.\n\n**Step 6 — Save.**\nPress "Save Member". Their profile card will now appear in the Family Ledger.\n\n**Plan limits:** Standard plan: up to 12 family members. Enterprise plan: unlimited.\n\n**⚠️ If the "Add Member" button is greyed out:**\nYou may have reached your plan limit. Go to Profile → Subscription to see your current plan and upgrade if needed.` + N,
    tags: ['add member', 'new member', 'family ledger', 'add family', 'add person'],
  },
  {
    id: 'ledger-sync',
    category: 'Family Ledger',
    question: 'How do I sync Family Ledger data across multiple devices?',
    answer: `Here is how to sync your Family Ledger across two or more devices:\n\n**On your PRIMARY device (the main one):**\n\n**Step 1 — Open Family Ledger.**\n\n**Step 2 — Tap "Sync" at the top right → "Enable Cloud Sync".**\n\n**Step 3 — Generate a Sync Key.**\nPress "Generate Sync Key". A code like "BIO-XXXX-XXXX-XXXX" will appear. Write this down on paper — you will need it.\n\n**On each ADDITIONAL device:**\n\n**Step 4 — Go to Settings → Sync & Backup.**\n\n**Step 5 — Enter your Sync Key.**\nType in the code you wrote down. Tap "Link Device".\n\n**Step 6 — Wait for sync to complete.**\nThe first sync may take up to 5 minutes. A green tick will appear when done.\n\nAutomatic sync happens **every 15 minutes**. For an immediate sync, tap "Force Sync".\n\n**⚠️ Sync is not updating / showing old data:**\n- Make sure both devices are connected to the internet.\n- Check that both are logged into the same BioSync account.\n- Try "Force Sync" on both devices.\n- If one device shows a conflict warning, choose "Keep Latest Version".` + N,
    tags: ['sync', 'ledger sync', 'multiple devices', 'cloud sync', 'sync key', 'family ledger sync'],
  },
  {
    id: 'ledger-export',
    category: 'Family Ledger',
    question: 'How do I export Family Ledger records for a doctor\'s visit?',
    answer: `Here is how to export a report to take to your doctor:\n\n**Step 1 — Open Family Ledger.**\nTap the member whose records you want to export.\n\n**Step 2 — Tap "Export Report".**\nYou will find this button on the member's profile page.\n\n**Step 3 — Choose the format.**\n- **PDF** — Best for printing and handing to your doctor. Includes all scores, graphs, and dates.\n- **CSV** — Spreadsheet format, for technical or research purposes.\n- **FHIR R4** — For hospitals that use electronic health records (EHR) systems.\n\n**Step 4 — Save or Share.**\nThe file will download to your device. You can:\n- Print it directly\n- Email it to your doctor using your phone's email app\n- Save it to a USB drive\n\n**⚠️ If the export button does nothing or the file is empty:**\n- Make sure the member has at least one completed scan before exporting.\n- Try a different format (if PDF fails, try CSV).\n- Check that your device has free storage space (at least 10 MB free).\n- Try exporting on a desktop computer rather than a phone.` + N,
    tags: ['export', 'report', 'doctor', 'family ledger', 'PDF', 'print', 'FHIR', 'clinical'],
  },
  {
    id: 'ledger-deleted',
    category: 'Family Ledger',
    question: 'I accidentally deleted a family member. Can I recover them?',
    answer: `Yes, deleted profiles can be recovered if you act quickly. Here is how:\n\n**Step 1 — Open Family Ledger.**\n\n**Step 2 — Go to Settings → Recycle Bin.**\nLook for a small trash can icon or the "Settings" option within Family Ledger.\n\n**Step 3 — Find the deleted member.**\nProfiles are kept in the Recycle Bin for **30 days** after deletion.\n\n**Step 4 — Press "Restore".**\nTap the member's name, then tap "Restore". Their profile and all scan history will come back immediately.\n\n**⚠️ It has been more than 30 days:**\nContact BioSync support immediately with: your account email address, the member's full name, and approximately when you deleted them. Under HIPAA regulations, medical data is retained in secure backups for 7 years. Our team can attempt a database-level recovery.\n\n**⚠️ You cannot find the Recycle Bin option:**\nTry: Family Ledger → three-dot menu (⋮) in the top corner → "Deleted Members". If this is also missing, contact us directly — the recovery option may be hidden due to a display bug on your device.` + N,
    tags: ['deleted', 'recover', 'restore', 'family ledger', 'accident', 'gone', 'recycle bin'],
  },

  // ── DASHBOARD ────────────────────────────────────────────────
  {
    id: 'dash-bci',
    category: 'Dashboard',
    question: 'What is the BioSync Composite Index (BCI) and how is it calculated?',
    answer: `The **BioSync Composite Index (BCI)** is your single overall health score — a number between 0 and 100 that combines all your diagnostic scans.\n\n**How is it calculated?**\n- **Audio Scan** contributes 30% of the score\n- **OculoScan (Eye Scan)** contributes 30%\n- **Kinematic Scan** contributes 30%\n- **Self-Report questionnaire** contributes 10%\n\n**What do the scores mean?**\n\n**75 to 100 — Green (Low Risk).**\nYou are doing well. Keep up with regular scans.\n\n**50 to 74 — Yellow (Monitor).**\nSome signals are slightly outside normal range. Increase scan frequency to weekly. Mention this at your next doctor's visit.\n\n**Below 50 — Red (High Risk).**\nBioSync will automatically notify your assigned clinician. Please book a medical appointment as soon as possible.\n\n**⚠️ BCI suddenly dropped very low but you feel fine:**\nA single bad scan session can temporarily lower the BCI. Complete all three scan modules again to get an updated score. If the low score persists across 3 sessions, please consult your doctor even if you feel well.` + N,
    tags: ['BCI', 'composite index', 'score', 'dashboard', 'calculate', 'what is BCI', 'overall score'],
  },
  {
    id: 'dash-insufficient',
    category: 'Dashboard',
    question: 'Why does my dashboard show "Insufficient Data" everywhere?',
    answer: `"Insufficient Data" appears when you have not yet completed enough scans. Here is how to fix it:\n\n**Step 1 — Complete at least 3 full scan sessions.**\nEach "session" means completing all three scans: Audio Scan + Eye Scan + Kinematic Scan. The dashboard trend charts need at least **3 complete sessions** to calculate meaningful results.\n\n**Step 2 — Check which scan is missing.**\nOn the Dashboard, look for any red or grey scan module icons. These are the ones you have not completed yet.\n\n**Step 3 — Complete the missing scan.**\nTap the missing scan module and complete a full recording session.\n\n**Step 4 — Wait for data to load.**\nAfter completing scans, give the dashboard up to 2 minutes to update the charts. Refresh the page if needed.\n\n**⚠️ I have done many scans but still see "Insufficient Data":**\n- Make sure all scans were completed fully (not interrupted halfway).\n- Check if you are logged into the correct account.\n- Check under Dashboard → Activity Log to confirm your past sessions were saved.` + N,
    tags: ['insufficient data', 'no data', 'dashboard', 'charts', 'trend', 'empty'],
  },
  {
    id: 'dash-reminders',
    category: 'Dashboard',
    question: 'How do I set up automatic scan reminders?',
    answer: `Setting up reminders ensures you never miss a scan. Here is how:\n\n**Step 1 — Go to Dashboard → Settings.**\nLook for the gear icon (⚙️) in the top-right of the Dashboard page.\n\n**Step 2 — Tap "Scan Schedule".**\n\n**Step 3 — Enable "Smart Reminders".**\nToggle the switch to ON (it will turn green).\n\n**Step 4 — Set how often you want to be reminded.**\nChoose: Daily, Weekly, or Custom (you pick specific days).\n\n**Step 5 — Set the time.**\nChoose what time of day you prefer for your reminder (e.g., 9:00 AM every morning).\n\n**Step 6 — Allow browser notifications.**\nWhen your browser asks "Allow notifications?", tap "Allow". Without this, reminders cannot reach you.\n\n**For family member reminders:**\nGo to Family Ledger → tap the member → "Edit Profile" → "Schedule" → set their individual reminder.\n\n**⚠️ Reminders not arriving:**\n- Check that your browser notification permission is set to "Allow" for BioSync.\n- Make sure your phone is not in "Do Not Disturb" mode during reminder time.\n- Check your spam folder for email reminders.` + N,
    tags: ['reminder', 'schedule', 'notification', 'scan reminder', 'automatic', 'alert', 'daily'],
  },

  // ── RECORDS ──────────────────────────────────────────────────
  {
    id: 'records-upload',
    category: 'Records',
    question: 'How do I upload my existing medical records to BioSync?',
    answer: `Here is how to upload your medical documents step by step:\n\n**Step 1 — Open Records.**\nTap "Records" from the left menu.\n\n**Step 2 — Press "Upload".**\nLook for the "Upload" button (with a cloud or arrow icon) in the top-right area.\n\n**Step 3 — Select your file.**\nBioSync accepts: PDF, JPEG/PNG (photos of paper documents), and DICOM (medical imaging files from hospitals). Maximum file size: **50 MB per file**.\n\n**Step 4 — Choose a category.**\nAssign the document to a category: Lab Reports, Imaging, Prescriptions, or Discharge Summaries.\n\n**Step 5 — Add a date and notes.**\nAdd the report date and a short description (e.g., "Blood test from Dr. Shah – May 2026").\n\n**Step 6 — Press "Upload".**\nWait for the green checkmark to appear — this means your document is encrypted and saved.\n\n**⚠️ Upload fails or shows an error:**\n- Check that your file is not larger than 50 MB.\n- Make sure your internet connection is stable.\n- Try converting a photo to PDF before uploading.\n- If you get an "Unsupported format" error, try saving the file in PDF format first.` + N,
    tags: ['upload', 'medical records', 'document', 'records', 'PDF', 'scan', 'import'],
  },
  {
    id: 'records-privacy',
    category: 'Records',
    question: 'Are my uploaded records shared with anyone? Is my data safe?',
    answer: `Your privacy is our top priority. Here is exactly what happens to your data:\n\n**Your records are NOT shared with anyone.**\n\n**1. Zero-Knowledge Architecture:**\nYour uploaded files are encrypted using your own personal key, which is derived from your login password. **Even BioSync's servers cannot read your records.** Only you can decrypt and view them.\n\n**2. AES-256-GCM Encryption:**\nThis is military-grade encryption — the same standard used by banks and government agencies.\n\n**3. HIPAA Compliant:**\nBioSync follows all HIPAA rules. Your data is never sold, shared with advertisers, or given to third parties without your explicit consent.\n\n**4. You control access:**\nIf you want to share records with a doctor, you must explicitly invite them. They can only see what you allow, for a time period you choose.\n\n**5. Secure transmission:**\nAll data between your device and our servers travels over TLS 1.3.\n\n**⚠️ I received an email from "BioSync" asking for my records or password:**\nBioSync will **NEVER** ask for your password or medical files by email. If you received such an email, it is a scam. Do not click any links. Forward the email to us immediately.` + N,
    tags: ['privacy', 'records', 'shared', 'safe', 'data', 'HIPAA', 'third party', 'secure', 'phishing'],
  },
  {
    id: 'records-missing',
    category: 'Records',
    question: 'I cannot find a record I uploaded. Where did it go?',
    answer: `Do not worry — uploaded records are very rarely lost. Here is how to find it:\n\n**Step 1 — Clear all filters.**\nOn the Records page, look for any active filters (like a category filter or date range). Clear them all. Records can sometimes be hidden behind a category filter.\n\n**Step 2 — Check the "All" tab.**\nMake sure you are viewing the "All" tab, not just "Lab Reports" or "Prescriptions". The missing record may be in a different category.\n\n**Step 3 — Use the Search bar.**\nType part of the document name or date into the search bar (e.g., "blood test" or "May 2026").\n\n**Step 4 — Check the Audit Trail.**\nGo to Settings → Storage → Audit Trail. This shows a log of every file you have uploaded. If the record appears here, it is still safely stored — just not displaying correctly.\n\n**Step 5 — Refresh the page.**\nSometimes the Records page needs a refresh to show newly uploaded files. Press F5 or the refresh button.\n\n**⚠️ Record is in the Audit Trail but not in the Records list:**\nThis is a display bug. Note the record name and upload date from the audit trail and contact us. We can restore the display link without any data being lost.` + N,
    tags: ['missing record', 'lost record', 'cannot find', 'records', 'disappeared', 'where'],
  },

  // ── ACCOUNT & SECURITY ───────────────────────────────────────
  {
    id: 'account-2fa',
    category: 'Account & Security',
    question: 'How do I set up Two-Factor Authentication (2FA) for extra security?',
    answer: `Two-Factor Authentication (2FA) adds an extra lock to your account. Here is how to set it up:\n\n**Step 1 — Go to Profile → Security.**\nTap your profile icon in the top-right corner → tap "Security".\n\n**Step 2 — Tap "Two-Factor Authentication" → "Enable".**\n\n**Step 3 — Download an authenticator app on your phone.**\nWe recommend **Google Authenticator** (free) or **Authy** (free). Download from your phone's app store.\n\n**Step 4 — Scan the QR code.**\nOpen the authenticator app → tap "+" or "Add Account" → point your phone camera at the QR code shown on BioSync's screen.\n\n**Step 5 — Enter the 6-digit code.**\nYour authenticator app will show a 6-digit number. Type this number into BioSync to confirm setup.\n\n**Step 6 — Save your backup codes.**\nBioSync will give you 10 backup codes. **Write these on paper and keep them safe.** If you ever lose your phone, these codes let you log back in.\n\n**⚠️ I lost my phone and cannot get a 2FA code:**\nUse one of your written backup codes to log in. After logging in, go to Security → Disable 2FA → re-enable it with your new phone.` + N,
    tags: ['2FA', 'two factor', 'authentication', 'security', 'TOTP', 'authenticator', 'extra security'],
  },
  {
    id: 'account-password',
    category: 'Account & Security',
    question: 'I forgot my password. How do I reset it?',
    answer: `Resetting your password is simple and safe. Follow these steps:\n\n**Step 1 — Go to the BioSync login page.**\n\n**Step 2 — Tap "Forgot Password".**\nThis is a small link below the login button.\n\n**Step 3 — Enter your registered email address.**\nType the email address you used to create your BioSync account. Press "Send Reset Link".\n\n**Step 4 — Check your email.**\nYou will receive an email with a password reset link. This link is valid for **15 minutes only**. Check your **Spam or Junk folder** if you do not see it in 5 minutes.\n\n**Step 5 — Click the link and set a new password.**\nYour new password must be at least 12 characters long and include: one uppercase letter, one lowercase letter, one number, and one special character (like !, @, #, $).\n\n**Step 6 — Log in with your new password.**\n\n**⚠️ I do not remember which email I used:**\nTry any email addresses you commonly use. If none work, contact BioSync support with your full name and approximate registration date — we can help look up your account without seeing your password.\n\n**⚠️ The reset link says "Expired":**\nThe link is only valid for 15 minutes. Go back to "Forgot Password" and request a new link.` + N,
    tags: ['forgot password', 'reset password', 'login', 'password', 'cannot login', 'locked out'],
  },
  {
    id: 'account-clinician',
    category: 'Account & Security',
    question: 'How do I give my doctor access to view my BioSync data?',
    answer: `Here is how to safely share your data with your doctor:\n\n**Step 1 — Go to Profile → Access Control.**\nTap your profile icon → "Access Control".\n\n**Step 2 — Tap "Invite Clinician".**\n\n**Step 3 — Enter your doctor's details.**\nType their BioSync Clinician ID (ask your doctor for this) or their registered email address.\n\n**Step 4 — Set permission level.**\n- **View Only (Recommended):** Your doctor can see your scans and reports but cannot edit anything.\n- **Full Access:** Your doctor can also add clinical notes to your profile.\n\n**Step 5 — Set an expiry date.**\nWe recommend **90 days**. After this, access automatically expires.\n\n**Step 6 — Press "Send Invite".**\nYour doctor will receive an email invitation and must accept within **48 hours**.\n\n**To revoke access at any time:**\nGo to Profile → Access Control → "Active Sessions" → find your doctor's name → tap "Revoke Access".\n\n**⚠️ My doctor says they did not receive the invite email:**\nAsk them to check their spam folder. If it is not there, go back to Access Control → find the pending invite → tap "Resend".` + N,
    tags: ['clinician', 'doctor', 'share', 'access', 'invite', 'give access', 'permission', 'clinician access'],
  },
  {
    id: 'account-delete',
    category: 'Account & Security',
    question: 'What happens to my data if I delete my BioSync account?',
    answer: `We are sorry to see you go. Here is exactly what happens when you delete your account:\n\n**Immediate (within minutes):**\nYour account is deactivated. No one can log in.\n\n**Within 72 hours:**\nAll personal information (name, email, contact details) is permanently deleted from active databases.\n\n**Within 30 days:**\nAll scan data and uploaded records are purged. Family Ledger profiles are deleted.\n\n**Exception — Clinical Records:**\nIf any family member has an active clinical referral, their health data is retained for **7 years** as required by HIPAA law.\n\n**You will receive a confirmation email** with a "Data Deletion Compliance Reference Number" — keep this for your records.\n\n**How to delete your account:**\nProfile → Account → "Delete Account" → enter your password to confirm → tick "I understand this cannot be undone" → press "Permanently Delete".\n\n**⚠️ Think twice — this cannot be undone.**\nConsider these alternatives first:\n- **Pause your account** (no data deletion): Profile → Account → "Pause Account"\n- **Export all your data first**: Profile → Account → "Download My Data"` + N,
    tags: ['delete account', 'data deletion', 'privacy', 'HIPAA', 'close account', 'remove data'],
  },

  // ── TROUBLESHOOTING ──────────────────────────────────────────
  {
    id: 'trouble-slow',
    category: 'Troubleshooting',
    question: 'The BioSync app is loading very slowly or keeps freezing.',
    answer: `Here is how to speed things up, step by step:\n\n**Step 1 — Clear your browser cache.**\nPress **Ctrl + Shift + Delete** (Windows) or **Cmd + Shift + Delete** (Mac). Tick "Cached images and files" and "Cookies". Press "Clear Data". Reload BioSync.\n\n**Step 2 — Close other browser tabs.**\nEach open tab uses memory. Close everything except BioSync. BioSync needs at least **2 GB of free RAM**.\n\n**Step 3 — Disable browser extensions.**\nSome extensions (like ad blockers) can slow down complex apps. Temporarily disable all extensions: Chrome menu → More Tools → Extensions → toggle off each one. Reload BioSync.\n\n**Step 4 — Check your internet speed.**\nBioSync needs at least **10 Mbps**. You can test your speed at speedtest.net. If your speed is very low, move closer to your Wi-Fi router.\n\n**Step 5 — Disable VPN temporarily.**\nIf you use a VPN, turn it off while using BioSync. Some VPNs block WebSocket connections.\n\n**Step 6 — Use a supported browser.**\nBioSync works best on **Google Chrome** (latest version) or **Microsoft Edge**.\n\n**Step 7 — Restart your device.**\nTurn off your phone or computer, wait 30 seconds, turn it back on.` + N,
    tags: ['slow', 'loading', 'freeze', 'frozen', 'lag', 'performance', 'stuck', 'not responding'],
  },
  {
    id: 'trouble-session-expired',
    category: 'Troubleshooting',
    question: 'I keep getting a "Session Expired" error. How do I fix it?',
    answer: `"Session Expired" is a security feature — it logs you out after 30 minutes of inactivity to protect your health data (HIPAA requirement).\n\n**The usual fix: Simply log back in.**\nYour data is safe. Just enter your email and password again.\n\n**If it expires immediately after login:**\n\n**Step 1 — Check your device's clock.**\nYour computer or phone clock must be accurate. Go to your device Settings → Date & Time → Enable "Set Automatically".\n\n**Step 2 — Allow cookies.**\nBioSync uses secure cookies to keep you logged in. Make sure your browser allows cookies for biosync.in: Chrome → Settings → Privacy → Cookies → add an exception for biosync.in.\n\n**Step 3 — Try Incognito Mode.**\nOpen a new Incognito (private) window in Chrome and log in there. If it works in Incognito, a browser extension or cached cookie is causing the problem.\n\n**Step 4 — Disable any ad blockers or firewall extensions.**\nThese can sometimes block authentication requests.\n\n**Step 5 — Check your network.**\nIf you are using a company or hospital Wi-Fi, their firewall may be blocking BioSync's authentication service. Try using your phone's mobile data instead.\n\n**⚠️ Session expires during a scan:**\nAfter re-logging in, go to Dashboard → Activity Log. Your partial scan results should be saved there.` + N,
    tags: ['session expired', 'logged out', 'timeout', 'keeps logging out', 'session', 'login expire'],
  },
  {
    id: 'trouble-not-saving',
    category: 'Troubleshooting',
    question: 'My scan results are not being saved. What should I do?',
    answer: `If your scan results are disappearing, follow these steps:\n\n**Step 1 — Check your internet connection.**\nScan results are saved to your encrypted cloud vault. If your Wi-Fi or mobile data disconnects mid-scan, the save will fail. Check that your internet is working.\n\n**Step 2 — Make sure you are not in Guest Mode.**\nGuest Mode lets you try scans without an account, but results are NOT saved. Look at the top-right corner — if it says "Guest", you need to create a free account first.\n\n**Step 3 — Check your storage quota.**\nStandard plan users have **5 GB** of storage. Go to Profile → Storage to see how much you have used. If it is full, delete old records or upgrade your plan.\n\n**Step 4 — Keep the tab active during the entire scan.**\nDo not switch to another tab or app while a scan is in progress. The browser may pause the session, preventing the save.\n\n**Step 5 — Look for a save confirmation.**\nAfter every scan, you should see a green toast message: "Scan saved successfully ✓". If you never see this, the scan is not completing.\n\n**⚠️ Results save sometimes but not always (intermittent issue):**\nThis suggests an unstable internet connection. Try scanning when connected to a stable Wi-Fi. Avoid scanning on mobile data in areas with weak signal.` + N,
    tags: ['not saving', 'results gone', 'scan not saved', 'results missing', 'guest mode', 'storage'],
  },
  {
    id: 'trouble-bug-report',
    category: 'Troubleshooting',
    question: 'How do I report a bug or an incorrect scan result?',
    answer: `We take every bug report very seriously. Here is how to report one properly:\n\n**For a general bug (something is broken):**\n\n**Step 1 — Note the details.**\nWrite down: what you were doing when the bug happened, what you expected to happen, what actually happened, and any error message (take a screenshot!).\n\n**Step 2 — Find your Session ID.**\nGo to Dashboard → Activity Log → tap on the last session. Copy the "Session ID" (a long string of letters and numbers).\n\n**Step 3 — Submit the Support Form on the Support page.**\nSelect subject "Diagnostic Equipment" if it is a scan issue. Paste your Session ID and describe the bug clearly.\n\n**For a scan false positive (the scan flagged something that seems wrong):**\n\n**Step 1 — Repeat the scan 2 more times.**\nOne incorrect reading is possible. Three similar incorrect readings are a real concern.\n\n**Step 2 — Export the results.**\nTap "Export" on the scan result page. Send the PDF to your doctor for clinical review.\n\n**Step 3 — Your doctor can file a Clinical Dispute.**\nClinicians have access to a "Clinical Dispute" form in their BioSync portal.\n\n**⚠️ Bug caused you to lose important data:**\nContact us immediately — do not log out, do not clear your cache, and do not restart. Our team has the best chance of recovering data if the system state is preserved.` + N,
    tags: ['bug', 'report bug', 'false positive', 'wrong result', 'error', 'incorrect', 'feedback'],
  },

  // ── PLANS & LICENSING ────────────────────────────────────────
  {
    id: 'plan-difference',
    category: 'Plans & Licensing',
    question: 'What is the difference between Standard and Enterprise plans?',
    answer: `Here is a simple comparison of the two plans:\n\n**Standard Plan (for individuals and families):**\n- ✅ 1 main account user\n- ✅ Up to 12 family members in the ledger\n- ✅ 5 GB secure storage\n- ✅ Up to 3 scan sessions per day\n- ✅ Email support (reply within 24 hours)\n- ✅ PDF export of reports\n- ❌ No API access\n- ❌ No dedicated support line\n\n**Enterprise Plan (for clinics, hospitals, PHC centers):**\n- ✅ Unlimited users and family members\n- ✅ 1 TB secure storage\n- ✅ Unlimited scan sessions\n- ✅ Full API access for EHR integration\n- ✅ FHIR R4 integration\n- ✅ Dedicated 24/7 clinical support line\n- ✅ Custom Business Associate Agreement (BAA) for HIPAA\n- ✅ On-premise deployment option\n- ✅ 99.9% uptime guarantee (SLA)\n\n**To enquire about Enterprise:**\nContact us at **enterprise@biosync.in** or use the "Enterprise PHC Licensing" option in the Support Form.` + N,
    tags: ['plan', 'standard', 'enterprise', 'license', 'difference', 'comparison', 'upgrade', 'PHC'],
  },
  {
    id: 'plan-upgrade',
    category: 'Plans & Licensing',
    question: 'How do I upgrade from Standard to Enterprise?',
    answer: `Upgrading is straightforward. Here is how:\n\n**Step 1 — Go to Profile → Subscription.**\nTap your profile icon → "Subscription".\n\n**Step 2 — Tap "Upgrade to Enterprise".**\n\n**Step 3 — Complete organization verification.**\nYou will need to provide: your organization name and address, a contact person's name and designation, and your organization's Tax ID.\n\n**Step 4 — Review and sign the BAA electronically.**\nYou will receive the agreement by email. Read it carefully and sign digitally.\n\n**Step 5 — Enterprise activation is complete.**\nThis typically takes **1 business day**. You will receive a confirmation email.\n\n**Your existing data is fully preserved:**\nAll scan history, family ledger data, and uploaded records transfer automatically to Enterprise. There is no downtime.\n\n**⚠️ I pressed "Upgrade" but nothing happened:**\nTry on a desktop computer browser. If the issue persists, email us at enterprise@biosync.in directly with your account email address — we can process the upgrade manually.` + N,
    tags: ['upgrade', 'enterprise', 'standard to enterprise', 'subscription', 'migrate', 'promote'],
  },
];

// ─────────────────────────────────────────────────────────────────
//  SEARCH — returns the single best-matching FAQ
// ─────────────────────────────────────────────────────────────────
function findBestFAQ(query: string): FAQ | null {
  const q = query.toLowerCase().trim();
  if (!q) return null;
  const words = q.split(/\s+/).filter(w => w.length > 2);
  const scored = FAQ_DATABASE.map(faq => {
    let score = 0;
    const haystack = `${faq.question} ${faq.answer} ${faq.tags.join(' ')} ${faq.category}`.toLowerCase();
    if (faq.question.toLowerCase().includes(q)) score += 20;
    faq.tags.forEach(tag => { if (q.includes(tag.toLowerCase()) || tag.toLowerCase().includes(q)) score += 6; });
    words.forEach(word => {
      if (faq.question.toLowerCase().includes(word)) score += 4;
      if (faq.tags.some(t => t.toLowerCase().includes(word))) score += 3;
      if (haystack.includes(word)) score += 1;
    });
    return { faq, score };
  });
  const best = scored.sort((a, b) => b.score - a.score)[0];
  return best && best.score > 0 ? best.faq : null;
}

const CATEGORIES = [...new Set(FAQ_DATABASE.map(f => f.category))];

// ─────────────────────────────────────────────────────────────────
//  RENDER ANSWER — converts **bold** markdown to JSX
// ─────────────────────────────────────────────────────────────────
function renderAnswer(text: string) {
  return text.split('\n').map((line, li) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/).map((part, pi) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={pi} className="text-emerald-700 font-bold">{part.slice(2, -2)}</strong>;
      }
      return <span key={pi}>{part}</span>;
    });
    return <span key={li} className="block leading-relaxed">{parts}</span>;
  });
}

// ─────────────────────────────────────────────────────────────────
//  CHAT MESSAGE TYPE
// ─────────────────────────────────────────────────────────────────
interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  text: string;
  faqCategory?: string;
  faqQuestion?: string;
  timestamp: Date;
}

// ─────────────────────────────────────────────────────────────────
//  GLOBAL CHATBOT — exported, mounted once in App.tsx
// ─────────────────────────────────────────────────────────────────
export default function GlobalChatBot() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [showQuickQ, setShowQuickQ] = useState(true);
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'welcome',
    role: 'bot',
    text: `Hello! 👋 I am the **BioSync Assistant** — your offline support guide.\n\nI can help you with step-by-step answers for:\n- Audio Scan problems\n- OculoScan / Eye Scan issues\n- Kinematic Scan setup\n- Family Ledger questions\n- Records, account, and security\n\nJust type your question below, or pick a topic from the category buttons.\n\n📧 For anything I cannot answer, email us at **${SUPPORT_EMAIL}**`,
    timestamp: new Date(),
  }]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isTyping]);
  useEffect(() => { if (isOpen && !isMinimized) setTimeout(() => inputRef.current?.focus(), 100); }, [isOpen, isMinimized]);

  const addBotMsg = (text: string, faq?: FAQ) => {
    setIsTyping(false);
    setMessages(prev => [...prev, {
      id: Date.now().toString() + Math.random(),
      role: 'bot', text,
      faqCategory: faq?.category,
      faqQuestion: faq?.question,
      timestamp: new Date(),
    }]);
  };

  const sendMessage = (text: string) => {
    if (!text.trim()) return;
    setInput('');
    setShowQuickQ(false);
    setActiveCat(null);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text, timestamp: new Date() }]);
    setIsTyping(true);
    setTimeout(() => {
      const faq = findBestFAQ(text);
      if (faq) addBotMsg(faq.answer, faq);
      else addBotMsg(`I could not find a specific answer for that question. Here is what you can do:\n\n**Step 1 — Try rephrasing your question.**\nFor example: "How do I calibrate the mic?" or "OculoScan not working".\n\n**Step 2 — Browse a topic category.**\nUse the topic buttons above to browse all questions for a specific area.\n\n**Step 3 — Email our support team.**\nIf you have an urgent problem, please email us:\n\n📧 **${SUPPORT_EMAIL}**\n\nPlease include:\n- Your account email\n- Which part of BioSync has the problem\n- What you were trying to do\n- Any error message you see\n\nWe reply within **24 hours** on business days.`);
    }, 700);
  };

  const browseCat = (cat: string) => {
    setActiveCat(cat);
    setShowQuickQ(false);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: `Show questions for: ${cat}`, timestamp: new Date() }]);
    setIsTyping(true);
    setTimeout(() => {
      addBotMsg(`Here are all the **${cat}** questions I can help you with. Tap any question to get a step-by-step answer:`);
      setMessages(prev => [...prev, { id: 'catlist-' + cat + Date.now(), role: 'bot', text: '__catlist__:' + cat, faqCategory: cat, timestamp: new Date() }]);
    }, 500);
  };

  return (
    <>
      {/* Floating Launch Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open BioSync Assistant"
          className="fixed bottom-6 right-6 z-[9999] flex items-center gap-2.5 bg-gradient-to-br from-emerald-500 to-emerald-700 text-white px-4 py-3 rounded-2xl shadow-2xl hover:shadow-emerald-400/40 transition-all duration-300 hover:scale-105 active:scale-95"
        >
          <Bot className="w-5 h-5" />
          <span className="text-sm font-bold tracking-tight">BioSync Assistant</span>
          <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-green-400 rounded-full border-2 border-white animate-pulse" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 z-[9999] flex flex-col bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden transition-all duration-200 ${isMinimized ? 'w-72 h-14' : 'w-[400px]'}`}
          style={isMinimized ? {} : { height: 'min(600px, calc(100vh - 3rem))' }}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white flex-shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div>
                <p className="text-sm font-bold leading-none">BioSync Assistant</p>
                <p className="text-[10px] text-emerald-200 font-mono mt-0.5">● Offline · HIPAA Safe · Always Here</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button onClick={() => setIsMinimized(v => !v)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors" aria-label="Minimize">
                {isMinimized ? <ChevronUp className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button onClick={() => setIsOpen(false)} className="w-7 h-7 flex items-center justify-center rounded-lg hover:bg-white/20 transition-colors" aria-label="Close chat">
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Category chips */}
              <div className="flex gap-1.5 px-3 py-2 overflow-x-auto flex-shrink-0 bg-slate-50 border-b border-slate-100" style={{ scrollbarWidth: 'none' }}>
                {CATEGORIES.map(cat => (
                  <button key={cat} onClick={() => browseCat(cat)}
                    className={`whitespace-nowrap text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all flex-shrink-0 ${activeCat === cat ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-400 hover:text-emerald-700'}`}>
                    {cat}
                  </button>
                ))}
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-slate-50">
                {messages.map(msg => {
                  if (msg.text.startsWith('__catlist__:')) {
                    const cat = msg.text.replace('__catlist__:', '');
                    return (
                      <div key={msg.id} className="ml-8 space-y-1.5">
                        {FAQ_DATABASE.filter(f => f.category === cat).map(faq => (
                          <button key={faq.id} onClick={() => sendMessage(faq.question)}
                            className="w-full text-left text-xs text-slate-700 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 rounded-xl px-3 py-2.5 transition-all leading-snug flex items-start gap-2">
                            <HelpCircle className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0 mt-0.5" />
                            <span>{faq.question}</span>
                          </button>
                        ))}
                      </div>
                    );
                  }
                  return (
                    <div key={msg.id} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      {msg.role === 'bot' && (
                        <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5">
                          <Bot className="w-3.5 h-3.5 text-emerald-600" />
                        </div>
                      )}
                      <div className={`max-w-[87%] rounded-2xl px-3.5 py-3 text-[12px] leading-relaxed ${msg.role === 'user' ? 'bg-emerald-600 text-white rounded-br-sm' : 'bg-white text-slate-700 border border-slate-200 shadow-sm rounded-bl-sm'}`}>
                        {msg.faqCategory && msg.faqQuestion && (
                          <div className="mb-2 pb-2 border-b border-slate-100">
                            <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">{msg.faqCategory}</span>
                            <p className="text-[11px] font-bold text-slate-800 mt-0.5">{msg.faqQuestion}</p>
                          </div>
                        )}
                        <div className="space-y-0.5">{renderAnswer(msg.text)}</div>
                        <p className={`text-[9px] mt-2 ${msg.role === 'user' ? 'text-emerald-200 text-right' : 'text-slate-400'}`}>
                          {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                      {msg.role === 'user' && (
                        <div className="w-6 h-6 bg-slate-200 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5">
                          <User className="w-3.5 h-3.5 text-slate-600" />
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* Typing indicator */}
                {isTyping && (
                  <div className="flex items-end gap-2">
                    <div className="w-6 h-6 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                      <Bot className="w-3.5 h-3.5 text-emerald-600" />
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm flex items-center gap-1.5">
                      <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                )}

                {/* Quick suggestions */}
                {showQuickQ && messages.length <= 2 && (
                  <div className="ml-8 space-y-1.5 mt-2">
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Common Questions</p>
                    {[
                      'How do I calibrate the throat microphone?',
                      'OculoScan crashed. What do I do?',
                      'My kinematic scan shows no signal',
                      'How do I sync Family Ledger data?',
                      'What does the BCI score mean?',
                      'I forgot my password',
                    ].map(q => (
                      <button key={q} onClick={() => sendMessage(q)}
                        className="w-full text-left text-[12px] text-slate-700 bg-white border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50 rounded-xl px-3 py-2.5 transition-all flex items-center gap-2">
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                        {q}
                      </button>
                    ))}
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Input row */}
              <div className="flex items-center gap-2 px-3 py-3 border-t border-slate-200 bg-white flex-shrink-0">
                <div className="flex-1 flex items-center bg-slate-100 rounded-xl px-3 py-2 gap-2 border border-slate-200 focus-within:border-emerald-400 transition-colors">
                  <Search className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                  <input ref={inputRef} type="text" value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendMessage(input)}
                    placeholder="Type your question here..."
                    className="flex-1 bg-transparent text-[12px] text-slate-800 placeholder-slate-400 focus:outline-none"
                    aria-label="Chat input" />
                </div>
                <button onClick={() => sendMessage(input)} disabled={!input.trim() || isTyping}
                  className="w-9 h-9 flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-400 rounded-xl transition-all flex-shrink-0"
                  aria-label="Send">
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-center text-[9px] text-slate-400 pb-2 font-mono bg-white">
                100% Offline · No data sent · HIPAA Compliant
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}
